"""day_bounds() must use Asia/Kolkata, not the Postgres session timezone (UTC)."""
from datetime import date, datetime, timedelta, timezone

from app.services.calculations import IST, day_bounds, sales_total


def test_day_bounds_is_ist_midnight_to_midnight():
    start, end = day_bounds(date(2026, 11, 28))
    assert start == datetime(2026, 11, 28, 0, 0, tzinfo=IST)
    assert end == datetime(2026, 11, 29, 0, 0, tzinfo=IST)
    assert end - start == timedelta(days=1)


def test_sale_near_midnight_ist_counts_on_the_ist_day_not_the_utc_day(client):
    """20:00 UTC is 01:30 IST the next calendar day: the classic boundary bug."""
    import psycopg

    from tests.conftest import DATABASE_URL

    tricky_utc = datetime(2026, 6, 15, 20, 0, 0, tzinfo=timezone.utc)
    utc_day = tricky_utc.date()
    ist_day = tricky_utc.astimezone(IST).date()
    assert ist_day == utc_day + timedelta(days=1)  # confirms this instant straddles the boundary

    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        shop_id = conn.execute("select id from shops limit 1").fetchone()[0]
        conn.execute(
            "insert into sales (shop_id, item_name, qty, total, payment_mode, source, created_at) "
            "values (%s, 'boundary-test', 1, 999, 'cash', 'test', %s) returning id",
            (shop_id, tricky_utc),
        )
        try:
            assert sales_total(conn, shop_id, ist_day) >= 999
            assert sales_total(conn, shop_id, utc_day) < 999
        finally:
            conn.execute("delete from sales where item_name = 'boundary-test' and shop_id = %s", (shop_id,))
