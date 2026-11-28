"""Shared FastAPI dependencies: resolving the current shop from a bearer token."""
import jwt
from fastapi import Header, HTTPException

from app.config import settings
from app.db import get_pool
from app.security import decode_token


class CurrentShop:
    def __init__(self, shop_id: str, user_id: str):
        self.shop_id = shop_id
        self.user_id = user_id


def _get_jwt_secret() -> str:
    with get_pool().connection() as conn:
        row = conn.execute("select value from app_settings where key = 'jwt_secret'").fetchone()
        if not row:
            raise HTTPException(status_code=500, detail="server not initialized")
        return row[0]


def _demo_shop() -> CurrentShop:
    with get_pool().connection() as conn:
        row = conn.execute(
            "select u.id, u.shop_id from users u join shops s on s.id = u.shop_id "
            "where u.phone = '9999999999' order by u.created_at limit 1"
        ).fetchone()
        if not row:
            raise HTTPException(status_code=401, detail="no demo shop available")
        return CurrentShop(shop_id=str(row[1]), user_id=str(row[0]))


def get_current_shop(authorization: str | None = Header(default=None)) -> CurrentShop:
    if not authorization or not authorization.lower().startswith("bearer "):
        if settings.demo_mode:
            return _demo_shop()
        raise HTTPException(
            status_code=401,
            detail={"error": "unauthorized", "message": "missing bearer token"},
        )
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = decode_token(token, _get_jwt_secret())
    except jwt.PyJWTError:
        if settings.demo_mode:
            return _demo_shop()
        raise HTTPException(
            status_code=401,
            detail={"error": "unauthorized", "message": "invalid or expired token"},
        )
    return CurrentShop(shop_id=payload["shop_id"], user_id=payload["sub"])
