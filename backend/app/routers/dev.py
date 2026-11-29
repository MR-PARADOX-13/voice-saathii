"""Demo-only utilities: resetting the shop's data back to the seed state."""
from fastapi import APIRouter, Depends, HTTPException

from app.config import settings
from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.seed import populate_demo_data, wipe_shop_data

router = APIRouter(prefix="/api/dev", tags=["dev"])


@router.post("/reset-demo", status_code=204)
def reset_demo(shop: CurrentShop = Depends(get_current_shop)) -> None:
    if not settings.demo_mode:
        raise HTTPException(status_code=403, detail={"error": "not_demo_mode", "message": "Demo reset is only available in demo mode."})
    with get_pool().connection() as conn:
        with conn.transaction():
            wipe_shop_data(conn, shop.shop_id)
            populate_demo_data(conn, shop.shop_id)
