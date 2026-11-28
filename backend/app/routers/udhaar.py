"""Record a standalone udhaar given/received entry."""
from fastapi import APIRouter, Depends, HTTPException

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import UdhaarIn, UdhaarOut
from app.services.executor import customer_belongs_to_shop, insert_udhaar, resolve_or_create_customer

router = APIRouter(prefix="/api/udhaar", tags=["udhaar"])


@router.post("", response_model=UdhaarOut, status_code=201)
def create_udhaar(body: UdhaarIn, shop: CurrentShop = Depends(get_current_shop)) -> UdhaarOut:
    if not body.customer_id and not body.customer_name:
        raise HTTPException(
            status_code=422,
            detail={"error": "customer_required", "message": "Provide customer_name or customer_id."},
        )
    with get_pool().connection() as conn:
        if body.customer_id and not customer_belongs_to_shop(conn, shop.shop_id, body.customer_id):
            raise HTTPException(
                status_code=404,
                detail={"error": "customer_not_found", "message": "Customer not found."},
            )
        customer_id = body.customer_id or resolve_or_create_customer(conn, shop.shop_id, body.customer_name)
        entry_id = insert_udhaar(conn, shop.shop_id, customer_id, body.kind, body.amount, body.note, "manual")
        row = conn.execute(
            "select id, customer_id, kind, amount, note, created_at from udhaar_entries where id = %s",
            (entry_id,),
        ).fetchone()
    return UdhaarOut(
        id=str(row[0]), customer_id=str(row[1]), kind=row[2], amount=float(row[3]), note=row[4], created_at=row[5]
    )
