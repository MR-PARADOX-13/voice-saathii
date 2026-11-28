"""Registration, login and demo login."""
from fastapi import APIRouter, HTTPException
from psycopg import errors

from app.config import settings
from app.db import get_pool
from app.deps import _demo_shop, _get_jwt_secret
from app.models import AuthResponse, LoginRequest, RegisterRequest, ShopOut
from app.security import create_token, hash_pin, verify_pin

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register(body: RegisterRequest) -> AuthResponse:
    pool = get_pool()
    secret = _get_jwt_secret()
    with pool.connection() as conn:
        shop_id = conn.execute(
            "insert into shops (name, language) values (%s, %s) returning id",
            (body.shop_name, settings.default_language),
        ).fetchone()[0]
        try:
            user_id = conn.execute(
                "insert into users (shop_id, phone, pin_hash) values (%s, %s, %s) returning id",
                (shop_id, body.phone, hash_pin(body.pin)),
            ).fetchone()[0]
        except errors.UniqueViolation:
            raise HTTPException(
                status_code=409,
                detail={"error": "phone_exists", "message": "A user with this phone already exists."},
            )
        row = conn.execute(
            "select name, language from shops where id = %s", (shop_id,)
        ).fetchone()
    token = create_token(str(user_id), str(shop_id), secret)
    return AuthResponse(
        token=token,
        shop=ShopOut(id=str(shop_id), name=row[0], language=row[1]),
    )


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest) -> AuthResponse:
    pool = get_pool()
    secret = _get_jwt_secret()
    with pool.connection() as conn:
        row = conn.execute(
            "select u.id, u.shop_id, u.pin_hash, s.name, s.language "
            "from users u join shops s on s.id = u.shop_id where u.phone = %s",
            (body.phone,),
        ).fetchone()
    if not row or not verify_pin(body.pin, row[2]):
        raise HTTPException(
            status_code=401,
            detail={"error": "invalid_credentials", "message": "Phone or PIN is incorrect."},
        )
    token = create_token(str(row[0]), str(row[1]), secret)
    return AuthResponse(
        token=token,
        shop=ShopOut(id=str(row[1]), name=row[3], language=row[4]),
    )


@router.post("/demo", response_model=AuthResponse)
def demo_login() -> AuthResponse:
    if not settings.demo_mode:
        raise HTTPException(
            status_code=403,
            detail={"error": "demo_disabled", "message": "Demo mode is disabled."},
        )
    secret = _get_jwt_secret()
    current = _demo_shop()
    pool = get_pool()
    with pool.connection() as conn:
        row = conn.execute(
            "select name, language from shops where id = %s", (current.shop_id,)
        ).fetchone()
    token = create_token(current.user_id, current.shop_id, secret)
    return AuthResponse(
        token=token,
        shop=ShopOut(id=current.shop_id, name=row[0], language=row[1]),
    )
