"""Connection pool management and schema bootstrap."""
import logging
import time
from pathlib import Path

import psycopg
from psycopg_pool import ConnectionPool

from app.config import settings

logger = logging.getLogger("voicesaathi.db")

pool: ConnectionPool | None = None


def open_pool() -> ConnectionPool:
    """Open the pool, retrying for up to 30s while Postgres finishes starting."""
    global pool
    deadline = time.monotonic() + 30
    last_error: Exception | None = None
    while time.monotonic() < deadline:
        try:
            candidate = ConnectionPool(settings.database_url, min_size=1, max_size=10, open=True)
            candidate.wait(timeout=5)
            pool = candidate
            return pool
        except Exception as exc:  # noqa: BLE001 - retry loop, log and retry
            last_error = exc
            logger.warning("database not ready yet (%s), retrying...", exc)
            time.sleep(1)
    raise RuntimeError(f"could not connect to database: {last_error}")


def close_pool() -> None:
    global pool
    if pool is not None:
        pool.close()
        pool = None


def run_schema() -> None:
    sql = Path(__file__).with_name("schema.sql").read_text(encoding="utf-8")
    assert pool is not None
    with pool.connection() as conn:
        conn.execute(sql)


def get_pool() -> ConnectionPool:
    assert pool is not None, "database pool is not open"
    return pool
