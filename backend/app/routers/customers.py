"""Customer CRUD and udhaar ledger."""
from fastapi import APIRouter, Depends, HTTPException
from psycopg import errors

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import CustomerIn, CustomerOut, LedgerEntryOut

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("", response_model=list[CustomerOut])
def list_customers(shop: CurrentShop = Depends(get_current_shop)) -> list[CustomerOut]:
    with get_pool().connection() as conn:
        rows = conn.execute(
            "select c.id, c.name, c.phone, c.created_at, "
            "coalesce(sum(case when u.kind = 'given' then u.amount else -u.amount end), 0) as balance, "
            "max(case when u.kind = 'received' then u.created_at end) as last_payment_at "
            "from customers c left join udhaar_entries u on u.customer_id = c.id "
            "where c.shop_id = %s group by c.id order by balance desc",
            (shop.shop_id,),
        ).fetchall()
    return [
        CustomerOut(
            id=str(r[0]), name=r[1], phone=r[2], created_at=r[3],
            balance=max(float(r[4]), 0.0), last_payment_at=r[5],
        )
        for r in rows
    ]


@router.post("", response_model=CustomerOut, status_code=201)
def create_customer(body: CustomerIn, shop: CurrentShop = Depends(get_current_shop)) -> CustomerOut:
    with get_pool().connection() as conn:
        try:
            row = conn.execute(
                "insert into customers (shop_id, name, phone) values (%s, %s, %s) "
                "returning id, name, phone, created_at",
                (shop.shop_id, body.name, body.phone),
            ).fetchone()
        except errors.UniqueViolation:
            raise HTTPException(
                status_code=409,
                detail={"error": "customer_exists", "message": "A customer with this name already exists."},
            )
    return CustomerOut(id=str(row[0]), name=row[1], phone=row[2], created_at=row[3], balance=0.0)


@router.get("/{customer_id}/ledger", response_model=list[LedgerEntryOut])
def customer_ledger(customer_id: str, shop: CurrentShop = Depends(get_current_shop)) -> list[LedgerEntryOut]:
    with get_pool().connection() as conn:
        rows = conn.execute(
            "select id, kind, amount, note, created_at from udhaar_entries "
            "where customer_id = %s and shop_id = %s order by created_at asc",
            (customer_id, shop.shop_id),
        ).fetchall()
    out: list[LedgerEntryOut] = []
    running = 0.0
    for r in rows:
        amount = float(r[2])
        running += amount if r[1] == "given" else -amount
        out.append(
            LedgerEntryOut(
                id=str(r[0]), kind=r[1], amount=amount, note=r[3], created_at=r[4], running_balance=running
            )
        )
    return out
