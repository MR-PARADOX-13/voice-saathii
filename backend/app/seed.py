"""Seeds demo shop, user, products, customers, sales and expenses on first start."""
import random
from datetime import timedelta, datetime, timezone

from psycopg_pool import ConnectionPool

from app.security import hash_pin

PRODUCTS = [
    ("cheeni", "kg", 40.0, 45.0, 30, 5),
    ("aata", "kg", 32.0, 38.0, 25, 5),
    ("chawal", "kg", 45.0, 55.0, 40, 8),
    ("doodh", "packet", 22.0, 26.0, 20, 6),
    ("maggi", "packet", 12.0, 14.0, 4, 10),
    ("chai patti", "packet", 90.0, 110.0, 15, 4),
    ("anda", "pcs", 6.0, 8.0, 3, 12),
    ("tel", "litre", 130.0, 150.0, 10, 3),
]

CUSTOMERS = ["Ramesh", "Suresh", "Priya"]


def run_seed(pool: ConnectionPool) -> None:
    """Populate demo data for shop 'Sharma Kirana Store'. Idempotent via existence check."""
    with pool.connection() as conn:
        existing = conn.execute("select count(*) from shops").fetchone()[0]
        if existing:
            return

        shop_id = conn.execute(
            "insert into shops (name, language) values (%s, %s) returning id",
            ("Sharma Kirana Store", "hinglish"),
        ).fetchone()[0]

        conn.execute(
            "insert into users (shop_id, phone, pin_hash) values (%s, %s, %s)",
            (shop_id, "9999999999", hash_pin("1234")),
        )

        populate_demo_data(conn, shop_id)


def wipe_shop_data(conn, shop_id: str) -> None:
    """Deletes every row the demo seed owns for a shop, leaving the shop/user rows intact."""
    for table in ("voice_logs", "udhaar_entries", "sales", "expenses", "products", "customers"):
        conn.execute(f"delete from {table} where shop_id = %s", (shop_id,))


def populate_demo_data(conn, shop_id: str) -> None:
    """Inserts the demo catalogue, customers, sales, udhaar and expenses for an existing shop."""
    product_ids: dict[str, str] = {}
    for name, cost, sell, stock, low_at in [(p[0], p[2], p[3], p[4], p[5]) for p in PRODUCTS]:
        unit = next(p[1] for p in PRODUCTS if p[0] == name)
        pid = conn.execute(
            "insert into products (shop_id, name, unit, stock_qty, cost_price, sell_price, low_stock_at) "
            "values (%s, %s, %s, %s, %s, %s, %s) returning id",
            (shop_id, name, unit, stock, cost, sell, low_at),
        ).fetchone()[0]
        product_ids[name] = pid

    customer_ids: dict[str, str] = {}
    for name in CUSTOMERS:
        cid = conn.execute(
            "insert into customers (shop_id, name) values (%s, %s) returning id",
            (shop_id, name),
        ).fetchone()[0]
        customer_ids[name] = cid

    now = datetime.now(timezone.utc)
    rng = random.Random(42)
    product_names = list(product_ids.keys())
    for i in range(15):
        days_ago = rng.randint(1, 6)
        created_at = now - timedelta(days=days_ago, hours=rng.randint(0, 20))
        pname = rng.choice(product_names)
        pid = product_ids[pname]
        unit = next(p[1] for p in PRODUCTS if p[0] == pname)
        sell_price = next(p[3] for p in PRODUCTS if p[0] == pname)
        qty = rng.choice([1, 2, 3, 5])
        total = round(qty * sell_price, 2)
        mode = rng.choice(["cash", "cash", "upi", "udhaar"])
        customer_id = None
        if mode == "udhaar":
            customer_id = customer_ids[rng.choice(CUSTOMERS)]
        sale_id = conn.execute(
            "insert into sales (shop_id, product_id, item_name, qty, unit, unit_price, total, "
            "payment_mode, customer_id, source, created_at) "
            "values (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'seed', %s) returning id",
            (shop_id, pid, pname, qty, unit, sell_price, total, mode, customer_id, created_at),
        ).fetchone()[0]
        if mode == "udhaar":
            conn.execute(
                "insert into udhaar_entries (shop_id, customer_id, kind, amount, sale_id, source, created_at) "
                "values (%s, %s, 'given', %s, %s, 'seed', %s)",
                (shop_id, customer_id, total, sale_id, created_at),
            )

    # A couple of standalone udhaar entries so balances look realistic.
    conn.execute(
        "insert into udhaar_entries (shop_id, customer_id, kind, amount, source, created_at) "
        "values (%s, %s, 'given', 300, 'seed', %s)",
        (shop_id, customer_ids["Ramesh"], now - timedelta(days=3)),
    )
    conn.execute(
        "insert into udhaar_entries (shop_id, customer_id, kind, amount, source, created_at) "
        "values (%s, %s, 'received', 100, 'seed', %s)",
        (shop_id, customer_ids["Ramesh"], now - timedelta(days=1)),
    )

    # Fixed-day expenses so today only carries a small food expense, keeping
    # today's profit clearly positive (see TODAY_SALES below).
    expenses_fixed = [
        ("rent", 5000.0, 6),
        ("salary", 3000.0, 5),
        ("electricity", 1200.0, 3),
        ("transport", 250.0, 2),
        ("food", 150.0, 0),
    ]
    for cat, amt, days_ago in expenses_fixed:
        conn.execute(
            "insert into expenses (shop_id, category, amount, source, created_at) "
            "values (%s, %s, %s, 'seed', %s)",
            (shop_id, cat, amt, now - timedelta(days=days_ago)),
        )

    # Today's sales: enough margin (sell - cost) across 5 items to clear
    # today's only expense (food, 150) with room to spare.
    catalog = {p[0]: {"unit": p[1], "cost": p[2], "sell": p[3]} for p in PRODUCTS}
    today_sales = [("anda", 30), ("chai patti", 6), ("cheeni", 10), ("maggi", 10), ("doodh", 6)]
    for pname, qty in today_sales:
        info = catalog[pname]
        total = round(qty * info["sell"], 2)
        conn.execute(
            "insert into sales (shop_id, product_id, item_name, qty, unit, unit_price, total, "
            "payment_mode, source, created_at) "
            "values (%s, %s, %s, %s, %s, %s, %s, 'cash', 'seed', %s)",
            (shop_id, product_ids[pname], pname, qty, info["unit"], info["sell"], total, now),
        )

    # Push cheeni and maggi below their low-stock threshold for the demo.
    conn.execute(
        "update products set stock_qty = 3 where shop_id = %s and name = 'cheeni'", (shop_id,)
    )
    conn.execute(
        "update products set stock_qty = 2 where shop_id = %s and name = 'maggi'", (shop_id,)
    )
