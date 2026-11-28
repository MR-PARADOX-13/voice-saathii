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


def test_last_7_days_matches_single_day_totals(client):
    """last_7_days() now uses 2 grouped queries instead of 14 per-day ones; results must still agree."""
    import psycopg

    from app.services.calculations import expenses_total, last_7_days, today_ist
    from tests.conftest import DATABASE_URL

    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        shop_id = conn.execute("select id from shops limit 1").fetchone()[0]
        days = last_7_days(conn, shop_id)
        assert len(days) == 7
        today = today_ist()
        today_entry = next(d for d in days if d["date"] == today.isoformat())
        assert today_entry["sales"] == sales_total(conn, shop_id, today)
        assert today_entry["expenses"] == expenses_total(conn, shop_id, today)


def test_daily_report_matches_single_day_totals(client):
    """daily_report() now uses 2 grouped queries instead of 2*N per-day ones; results must still agree."""
    import psycopg

    from app.services.calculations import daily_report, expenses_total, today_ist
    from tests.conftest import DATABASE_URL

    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        shop_id = conn.execute("select id from shops limit 1").fetchone()[0]
        today = today_ist()
        rows = daily_report(conn, shop_id, today - timedelta(days=2), today)
        assert len(rows) == 3
        today_row = rows[-1]
        assert today_row["sales"] == sales_total(conn, shop_id, today)
        assert today_row["expenses"] == expenses_total(conn, shop_id, today)
        assert today_row["profit"] == today_row["sales"] - today_row["expenses"]
