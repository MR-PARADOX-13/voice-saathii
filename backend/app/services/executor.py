"""Database mutations shared by the REST routers and the voice command pipeline.

Each `insert_*` / `delete_*` helper runs inside the caller's transaction and
returns enough information for the caller (a router, or the voice dispatcher)
to build its response. The `run_intent` entry point maps a ParsedCommand's
intent to one of these helpers, for use by the voice pipeline.
"""
from typing import Any, Optional

from app.models import ParsedCommand


def customer_belongs_to_shop(conn, shop_id: str, customer_id: str) -> bool:
    row = conn.execute(
        "select 1 from customers where id = %s and shop_id = %s", (customer_id, shop_id)
    ).fetchone()
    return row is not None


def resolve_or_create_customer(conn, shop_id: str, name: str) -> str:
    row = conn.execute(
        "select id from customers where shop_id = %s and lower(name) = lower(%s)",
        (shop_id, name),
    ).fetchone()
    if row:
        return str(row[0])
    row = conn.execute(
        "insert into customers (shop_id, name) values (%s, %s) returning id",
        (shop_id, name.title()),
    ).fetchone()
    return str(row[0])


def find_product(conn, shop_id: str, name: str) -> Optional[dict]:
    row = conn.execute(
        "select id, unit, cost_price, sell_price, stock_qty from products "
        "where shop_id = %s and lower(name) = lower(%s)",
        (shop_id, name),
    ).fetchone()
    if not row:
        return None
    return {
        "id": str(row[0]),
        "unit": row[1],
        "cost_price": float(row[2]) if row[2] is not None else None,
        "sell_price": float(row[3]) if row[3] is not None else None,
        "stock_qty": float(row[4]),
    }


def insert_sale(
    conn,
    shop_id: str,
    item_name: str,
    qty: float,
    unit: Optional[str],
    unit_price: Optional[float],
    total: float,
    payment_mode: str,
    customer_id: Optional[str],
    product_id: Optional[str],
    source: str,
) -> dict[str, Any]:
    warning = None
    if product_id:
        row = conn.execute(
            "update products set stock_qty = stock_qty - %s where id = %s returning stock_qty",
            (qty, product_id),
        ).fetchone()
        if row and float(row[0]) < 0:
            warning = "stock_negative"

    sale_id = conn.execute(
        "insert into sales (shop_id, product_id, item_name, qty, unit, unit_price, total, "
        "payment_mode, customer_id, source) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
        "returning id",
        (shop_id, product_id, item_name, qty, unit, unit_price, total, payment_mode, customer_id, source),
    ).fetchone()[0]

    if payment_mode == "udhaar":
        conn.execute(
            "insert into udhaar_entries (shop_id, customer_id, kind, amount, sale_id, source) "
            "values (%s, %s, 'given', %s, %s, %s)",
            (shop_id, customer_id, total, sale_id, source),
        )

    return {"id": str(sale_id), "warning": warning}


def delete_sale(conn, shop_id: str, sale_id: str) -> bool:
    row = conn.execute(
        "select product_id, qty from sales where id = %s and shop_id = %s", (sale_id, shop_id)
    ).fetchone()
    if not row:
        return False
    product_id, qty = row
    if product_id:
        conn.execute("update products set stock_qty = stock_qty + %s where id = %s", (qty, product_id))
    conn.execute("delete from sales where id = %s and shop_id = %s", (sale_id, shop_id))
    return True


def insert_expense(conn, shop_id: str, category: str, amount: float, note: Optional[str], source: str) -> str:
    row = conn.execute(
        "insert into expenses (shop_id, category, amount, note, source) values (%s, %s, %s, %s, %s) "
        "returning id",
        (shop_id, category, amount, note, source),
    ).fetchone()
    return str(row[0])


def delete_expense(conn, shop_id: str, expense_id: str) -> bool:
    cur = conn.execute("delete from expenses where id = %s and shop_id = %s", (expense_id, shop_id))
    return cur.rowcount > 0


def insert_udhaar(
    conn, shop_id: str, customer_id: str, kind: str, amount: float, note: Optional[str], source: str
) -> str:
    row = conn.execute(
        "insert into udhaar_entries (shop_id, customer_id, kind, amount, note, source) "
        "values (%s, %s, %s, %s, %s, %s) returning id",
        (shop_id, customer_id, kind, amount, note, source),
    ).fetchone()
    return str(row[0])


def create_product(
    conn, shop_id: str, name: str, unit: str, cost_price: Optional[float], stock_qty: float
) -> str:
    row = conn.execute(
        "insert into products (shop_id, name, unit, stock_qty, cost_price) "
        "values (%s, %s, %s, %s, %s) returning id",
        (shop_id, name.title(), unit, stock_qty, cost_price),
    ).fetchone()
    return str(row[0])


def run_intent(conn, shop_id: str, parsed: ParsedCommand) -> dict[str, Any]:
    """Apply a confident, non-query ParsedCommand. Returns created_ref info."""
    if parsed.intent == "add_sale":
        product = find_product(conn, shop_id, parsed.item) if parsed.item else None
        qty = parsed.qty or 1
        unit = parsed.unit or (product["unit"] if product else None)
        total = parsed.amount
        if total is None and product and product.get("sell_price") is not None:
            total = round(qty * product["sell_price"], 2)
        unit_price = parsed.unit_price
        if unit_price is None and total is not None and qty:
            unit_price = round(total / qty, 2)
        customer_id = None
        if parsed.customer:
            customer_id = resolve_or_create_customer(conn, shop_id, parsed.customer)
        result = insert_sale(
            conn, shop_id, parsed.item, qty, unit, unit_price, total,
            parsed.payment_mode or "cash", customer_id, product["id"] if product else None, "voice",
        )
        return {"table": "sales", "ids": [result["id"]], "warning": result["warning"]}

    if parsed.intent == "add_expense":
        expense_id = insert_expense(conn, shop_id, parsed.category or "other", parsed.amount, None, "voice")
        return {"table": "expenses", "ids": [expense_id]}

    if parsed.intent == "add_stock":
        product = find_product(conn, shop_id, parsed.item) if parsed.item else None
        qty = parsed.qty or 1
        if product:
            conn.execute(
                "update products set stock_qty = stock_qty + %s where id = %s", (qty, product["id"])
            )
            return {"table": "products", "ids": [product["id"]]}
        unit = parsed.unit or "pcs"
        cost_price = round(parsed.amount / qty, 2) if parsed.amount and qty else None
        pid = create_product(conn, shop_id, parsed.item, unit, cost_price, qty)
        return {"table": "products", "ids": [pid]}

    if parsed.intent in ("give_udhaar", "receive_udhaar"):
        kind = "given" if parsed.intent == "give_udhaar" else "received"
        customer_id = resolve_or_create_customer(conn, shop_id, parsed.customer)
        entry_id = insert_udhaar(conn, shop_id, customer_id, kind, parsed.amount, None, "voice")
        return {"table": "udhaar_entries", "ids": [entry_id]}

    raise ValueError(f"intent {parsed.intent!r} has no mutation")


def undo(conn, shop_id: str, created_ref: dict[str, Any]) -> None:
    table = created_ref["table"]
    ids = created_ref["ids"]
    if table == "sales":
        for sale_id in ids:
            delete_sale(conn, shop_id, sale_id)
    elif table == "expenses":
        for expense_id in ids:
            delete_expense(conn, shop_id, expense_id)
    elif table == "udhaar_entries":
        for entry_id in ids:
            conn.execute("delete from udhaar_entries where id = %s and shop_id = %s", (entry_id, shop_id))
    elif table == "products":
        # add_stock undo: we don't know the exact qty delta reliably once more
        # changes may have happened, so undo for stock is intentionally a no-op
        # beyond marking the log as undone (handled by the caller).
        pass
