"""Health check endpoint."""
from fastapi import APIRouter

from app.config import settings
from app.db import get_pool
from app.nlp import intent as intent_module

router = APIRouter()


@router.get("/health")
def health() -> dict:
    db_ok = True
    try:
        with get_pool().connection() as conn:
            conn.execute("select 1")
    except Exception:  # noqa: BLE001
        db_ok = False
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "up" if db_ok else "down",
        "model_loaded": intent_module.is_loaded(),
        "demo_mode": settings.demo_mode,
        "version": "1.0.0",
    }
