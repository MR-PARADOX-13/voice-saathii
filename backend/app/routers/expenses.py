"""Expense listing, creation and deletion."""
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import ExpenseIn, ExpenseOut
from app.services.calculations import day_bounds
from app.services.executor import delete_expense, insert_expense

router = APIRouter(prefix="/api/expenses", tags=["expenses"])


def _row_to_out(row) -> ExpenseOut:
    return ExpenseOut(
        id=str(row[0]), category=row[1], amount=float(row[2]), note=row[3], source=row[4], created_at=row[5]
    )


@router.get("", response_model=list[ExpenseOut])
def list_expenses(
    from_: Optional[date] = Query(default=None, alias="from"),
    to: Optional[date] = Query(default=None),
    limit: int = Query(default=50, le=500),
    shop: CurrentShop = Depends(get_current_shop),
) -> list[ExpenseOut]:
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
            "select id, category, amount, note, source, created_at from expenses where " +
            " and ".join(clauses) + " order by created_at desc limit %s",
            params,
        ).fetchall()
    return [_row_to_out(r) for r in rows]


@router.post("", response_model=ExpenseOut, status_code=201)
def create_expense(body: ExpenseIn, shop: CurrentShop = Depends(get_current_shop)) -> ExpenseOut:
    with get_pool().connection() as conn:
        expense_id = insert_expense(conn, shop.shop_id, body.category, body.amount, body.note, "manual")
        row = conn.execute(
            "select id, category, amount, note, source, created_at from expenses where id = %s",
            (expense_id,),
        ).fetchone()
    return _row_to_out(row)


@router.delete("/{expense_id}", status_code=204)
def remove_expense(expense_id: str, shop: CurrentShop = Depends(get_current_shop)) -> None:
    with get_pool().connection() as conn:
        ok = delete_expense(conn, shop.shop_id, expense_id)
    if not ok:
        raise HTTPException(status_code=404, detail={"error": "not_found", "message": "Expense not found."})
