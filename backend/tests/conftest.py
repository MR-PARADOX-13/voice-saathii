"""Shared pytest fixtures: a live TestClient backed by a real Postgres."""
import os

import psycopg
import pytest
from fastapi.testclient import TestClient

DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql://voicesaathi:voicesaathi@localhost:5432/voicesaathi"
)
os.environ.setdefault("DATABASE_URL", DATABASE_URL)
os.environ.setdefault("DEMO_MODE", "true")

from app.main import app  # noqa: E402


def _db_reachable() -> bool:
    try:
        with psycopg.connect(DATABASE_URL, connect_timeout=3) as conn:
            conn.execute("select 1")
        return True
    except Exception:
        return False


@pytest.fixture(scope="session")
def client():
    if not _db_reachable():
        pytest.skip(f"Postgres not reachable at {DATABASE_URL}; skipping API tests.")
    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        conn.execute(
            "drop table if exists voice_logs, udhaar_entries, expenses, sales, customer_aliases, "
            "product_aliases, audit_logs, customers, products, users, shops, app_settings cascade"
        )
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def demo_token(client):
    resp = client.post("/api/auth/demo")
    assert resp.status_code == 200
    return resp.json()["token"]


@pytest.fixture
def auth_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}"}


@pytest.fixture
def db_conn():
    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        yield conn
