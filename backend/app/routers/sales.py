"""Sales listing, creation and deletion."""
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import SaleIn, SaleOut
from app.services.calculations import day_bounds
from app.services.executor import (
    customer_belongs_to_shop,
    delete_sale,
    find_product,
    insert_sale,
    resolve_or_create_customer,
)

router = APIRouter(prefix="/api/sales", tags=["sales"])


def _row_to_out(row) -> SaleOut:
    return SaleOut(
        id=str(row[0]),
        product_id=str(row[1]) if row[1] else None,
        item_name=row[2],
        qty=float(row[3]),
        unit=row[4],
        unit_price=float(row[5]) if row[5] is not None else None,
        total=float(row[6]),
        payment_mode=row[7],
        customer_id=str(row[8]) if row[8] else None,
        source=row[9],
        created_at=row[10],
    )


@router.get("", response_model=list[SaleOut])
def list_sales(
    from_: Optional[date] = Query(default=None, alias="from"),
    to: Optional[date] = Query(default=None),
    limit: int = Query(default=50, le=500),
    shop: CurrentShop = Depends(get_current_shop),
) -> list[SaleOut]:
    clauses = ["shop_id = %s"]
    params: list = [shop.shop_id]
    if from_:
        start, _ = day_bounds(from_)
        clauses.append("created_at >= %s")
        params.append(start)
    if to:
        _, end = day_bounds(to)
        clauses.append("created_at < %s")
        params.append(end)
    params.append(limit)
    with get_pool().connection() as conn:
        rows = conn.execute(
            "select id, product_id, item_name, qty, unit, unit_price, total, payment_mode, "
            "customer_id, source, created_at from sales where " + " and ".join(clauses) +
            " order by created_at desc limit %s",
            params,
        ).fetchall()
    return [_row_to_out(r) for r in rows]


@router.post("", response_model=SaleOut, status_code=201)
def create_sale(body: SaleIn, shop: CurrentShop = Depends(get_current_shop)) -> SaleOut:
    with get_pool().connection() as conn:
        customer_id = body.customer_id
        if customer_id and not customer_belongs_to_shop(conn, shop.shop_id, customer_id):
            raise HTTPException(
                status_code=404,
                detail={"error": "customer_not_found", "message": "Customer not found."},
            )
        if not customer_id and body.customer_name:
            customer_id = resolve_or_create_customer(conn, shop.shop_id, body.customer_name)
        if body.payment_mode == "udhaar" and not customer_id:
            raise HTTPException(
                status_code=422,
                detail={"error": "customer_required", "message": "A sale on udhaar needs a customer."},
            )
        product_id = body.product_id
        unit = body.unit
        if not product_id:
            product = find_product(conn, shop.shop_id, body.item_name)
            if product:
                product_id = product["id"]
                unit = unit or product["unit"]
        result = insert_sale(
            conn, shop.shop_id, body.item_name, body.qty, unit, body.unit_price, body.total,
            body.payment_mode, customer_id, product_id, "manual",
        )
        row = conn.execute(
            "select id, product_id, item_name, qty, unit, unit_price, total, payment_mode, "
            "customer_id, source, created_at from sales where id = %s",
            (result["id"],),
        ).fetchone()
    return _row_to_out(row)


@router.delete("/{sale_id}", status_code=204)
def remove_sale(sale_id: str, shop: CurrentShop = Depends(get_current_shop)) -> None:
    with get_pool().connection() as conn:
        ok = delete_sale(conn, shop.shop_id, sale_id)
    if not ok:
        raise HTTPException(status_code=404, detail={"error": "not_found", "message": "Sale not found."})
