"""Daily sales/expense/profit report."""
from datetime import date as date_type
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import DailyReportRow
from app.services.calculations import daily_report, today_ist

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/daily", response_model=list[DailyReportRow])
def daily(
    from_: Optional[date_type] = Query(default=None, alias="from"),
    to: Optional[date_type] = Query(default=None),
    shop: CurrentShop = Depends(get_current_shop),
) -> list[DailyReportRow]:
    today = today_ist()
    from_day = from_ or today
    to_day = to or today
    with get_pool().connection() as conn:
        rows = daily_report(conn, shop.shop_id, from_day, to_day)
    return [DailyReportRow(**r) for r in rows]
