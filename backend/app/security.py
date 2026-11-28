"""Password hashing and JWT issuance/verification."""
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from psycopg_pool import ConnectionPool

JWT_ALGORITHM = "HS256"
JWT_TTL = timedelta(days=7)


def hash_pin(pin: str) -> str:
    return bcrypt.hashpw(pin.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_pin(pin: str, pin_hash: str) -> bool:
    return bcrypt.checkpw(pin.encode("utf-8"), pin_hash.encode("utf-8"))


def ensure_jwt_secret(pool: ConnectionPool) -> str:
    """Return the app's JWT secret, generating and persisting one on first start."""
    with pool.connection() as conn:
        row = conn.execute(
            "select value from app_settings where key = 'jwt_secret'"
        ).fetchone()
        if row:
            return row[0]
        secret = secrets.token_urlsafe(48)
        conn.execute(
            "insert into app_settings (key, value) values ('jwt_secret', %s) "
            "on conflict (key) do nothing",
            (secret,),
        )
        row = conn.execute(
            "select value from app_settings where key = 'jwt_secret'"
        ).fetchone()
        return row[0]


def create_token(user_id: str, shop_id: str, secret: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "shop_id": shop_id,
        "iat": now,
        "exp": now + JWT_TTL,
    }
    return jwt.encode(payload, secret, algorithm=JWT_ALGORITHM)


def decode_token(token: str, secret: str) -> dict:
    return jwt.decode(token, secret, algorithms=[JWT_ALGORITHM])
