"""Dashboard summary endpoint."""
from datetime import date as date_type
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import DashboardSummary
from app.services.calculations import dashboard_summary, today_ist

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def summary(
    date: Optional[date_type] = Query(default=None),
    shop: CurrentShop = Depends(get_current_shop),
) -> DashboardSummary:
    day = date or today_ist()
    with get_pool().connection() as conn:
        data = dashboard_summary(conn, shop.shop_id, day)
    return DashboardSummary(**data)
