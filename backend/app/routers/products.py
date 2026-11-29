"""Product CRUD and stock adjustment."""
from fastapi import APIRouter, Depends, HTTPException
from psycopg import errors

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import ProductIn, ProductOut, ProductPatch, StockChangeIn
from app.services.executor import log_audit

router = APIRouter(prefix="/api/products", tags=["products"])


def _row_to_out(row) -> ProductOut:
    stock_qty = float(row[3])
    low_stock_at = float(row[6])
    return ProductOut(
        id=str(row[0]),
        name=row[1],
        unit=row[2],
        stock_qty=stock_qty,
        cost_price=float(row[4]) if row[4] is not None else None,
        sell_price=float(row[5]) if row[5] is not None else None,
        low_stock_at=low_stock_at,
        is_low_stock=stock_qty <= low_stock_at,
        created_at=row[7],
    )


@router.get("", response_model=list[ProductOut])
def list_products(shop: CurrentShop = Depends(get_current_shop)) -> list[ProductOut]:
    with get_pool().connection() as conn:
        rows = conn.execute(
            "select id, name, unit, stock_qty, cost_price, sell_price, low_stock_at, created_at "
            "from products where shop_id = %s order by name",
            (shop.shop_id,),
        ).fetchall()
    return [_row_to_out(r) for r in rows]


@router.post("", response_model=ProductOut, status_code=201)
def create_product(body: ProductIn, shop: CurrentShop = Depends(get_current_shop)) -> ProductOut:
    with get_pool().connection() as conn:
        try:
            row = conn.execute(
                "insert into products (shop_id, name, unit, stock_qty, cost_price, sell_price, low_stock_at) "
                "values (%s, %s, %s, %s, %s, %s, %s) "
                "returning id, name, unit, stock_qty, cost_price, sell_price, low_stock_at, created_at",
                (shop.shop_id, body.name, body.unit, body.stock_qty, body.cost_price, body.sell_price, body.low_stock_at),
            ).fetchone()
        except errors.UniqueViolation:
            raise HTTPException(
                status_code=409,
                detail={"error": "product_exists", "message": "A product with this name already exists."},
            )
        log_audit(conn, shop.shop_id, "create", "products", str(row[0]), "manual", {"name": body.name})
    return _row_to_out(row)


@router.patch("/{product_id}", response_model=ProductOut)
def patch_product(product_id: str, body: ProductPatch, shop: CurrentShop = Depends(get_current_shop)) -> ProductOut:
    fields = body.model_dump(exclude_unset=True)
    if not fields:
        raise HTTPException(status_code=400, detail={"error": "no_fields", "message": "Nothing to update."})
    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [product_id, shop.shop_id]
    with get_pool().connection() as conn:
        try:
            row = conn.execute(
                f"update products set {set_clause} where id = %s and shop_id = %s "
                "returning id, name, unit, stock_qty, cost_price, sell_price, low_stock_at, created_at",
                values,
            ).fetchone()
        except errors.UniqueViolation:
            raise HTTPException(
                status_code=409,
                detail={"error": "product_exists", "message": "A product with this name already exists."},
            )
        if not row:
            raise HTTPException(status_code=404, detail={"error": "not_found", "message": "Product not found."})
        log_audit(conn, shop.shop_id, "update", "products", product_id, "manual", fields)
    return _row_to_out(row)


@router.post("/{product_id}/stock", response_model=ProductOut)
def adjust_stock(product_id: str, body: StockChangeIn, shop: CurrentShop = Depends(get_current_shop)) -> ProductOut:
    with get_pool().connection() as conn:
        row = conn.execute(
            "update products set stock_qty = stock_qty + %s where id = %s and shop_id = %s "
            "returning id, name, unit, stock_qty, cost_price, sell_price, low_stock_at, created_at",
            (body.qty_change, product_id, shop.shop_id),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"error": "not_found", "message": "Product not found."})
        log_audit(conn, shop.shop_id, "stock_add", "products", product_id, "manual", {"qty_change": body.qty_change})
    return _row_to_out(row)
