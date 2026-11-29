"""Business aggregates for the dashboard and reports, computed with SQL."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


def today_ist() -> date:
    return datetime.now(IST).date()


def day_bounds(day: date) -> tuple[datetime, datetime]:
    """[start, end) for a calendar day in Asia/Kolkata, as tz-aware UTC-comparable instants.

    Casting created_at::date in SQL uses the Postgres session timezone (UTC by
    default), not IST, which silently shifts "today" by up to ~5.5 hours. Using
    explicit tz-aware bounds instead makes the comparison timezone-independent.
    """
    start = datetime(day.year, day.month, day.day, tzinfo=IST)
    return start, start + timedelta(days=1)


def sales_total(conn, shop_id: str, day: date) -> float:
    start, end = day_bounds(day)
    row = conn.execute(
        "select coalesce(sum(total), 0) from sales where shop_id = %s and created_at >= %s and created_at < %s",
        (shop_id, start, end),
    ).fetchone()
    return float(row[0])


def expenses_total(conn, shop_id: str, day: date) -> float:
    start, end = day_bounds(day)
    row = conn.execute(
        "select coalesce(sum(amount), 0) from expenses where shop_id = %s and created_at >= %s and created_at < %s",
        (shop_id, start, end),
    ).fetchone()
    return float(row[0])


def cogs(conn, shop_id: str, day: date) -> tuple[float, bool]:
    start, end = day_bounds(day)
    row = conn.execute(
        "select coalesce(sum(s.qty * coalesce(p.cost_price, 0)), 0), "
        "count(*) filter (where p.cost_price is null) "
        "from sales s left join products p on p.id = s.product_id "
        "where s.shop_id = %s and s.created_at >= %s and s.created_at < %s",
        (shop_id, start, end),
    ).fetchone()
    cost = float(row[0] or 0)
    has_unknown = (row[1] or 0) > 0
    return cost, has_unknown


def udhaar_outstanding(conn, shop_id: str) -> float:
    row = conn.execute(
        "select coalesce(sum(greatest(given - received, 0)), 0) from ( "
        "select customer_id, "
        "sum(case when kind = 'given' then amount else 0 end) as given, "
        "sum(case when kind = 'received' then amount else 0 end) as received "
        "from udhaar_entries where shop_id = %s group by customer_id) t",
        (shop_id,),
    ).fetchone()
    return float(row[0])


def top_debtors(conn, shop_id: str, limit: int = 5) -> list[dict]:
    rows = conn.execute(
        "select c.name, greatest(sum(case when u.kind = 'given' then u.amount else -u.amount end), 0) as balance "
        "from customers c join udhaar_entries u on u.customer_id = c.id "
        "where c.shop_id = %s group by c.id, c.name having "
        "sum(case when u.kind = 'given' then u.amount else -u.amount end) > 0 "
        "order by balance desc limit %s",
        (shop_id, limit),
    ).fetchall()
    return [{"name": r[0], "balance": float(r[1])} for r in rows]


def low_stock(conn, shop_id: str) -> list[dict]:
    rows = conn.execute(
        "select name, stock_qty, unit, low_stock_at from products "
        "where shop_id = %s and stock_qty <= low_stock_at order by stock_qty asc",
        (shop_id,),
    ).fetchall()
    return [{"name": r[0], "stock_qty": float(r[1]), "unit": r[2], "low_stock_at": float(r[3])} for r in rows]


def top_items(conn, shop_id: str, days: int = 7, limit: int = 5) -> list[dict]:
    rows = conn.execute(
        "select item_name, sum(total) as total from sales "
        "where shop_id = %s and created_at >= now() - (interval '1 day' * %s) "
        "group by item_name order by total desc limit %s",
        (shop_id, days, limit),
    ).fetchall()
    return [{"item_name": r[0], "total": float(r[1])} for r in rows]


def sales_by_payment_mode(conn, shop_id: str, day: date) -> dict[str, float]:
    start, end = day_bounds(day)
    rows = conn.execute(
        "select payment_mode, coalesce(sum(total), 0) from sales "
        "where shop_id = %s and created_at >= %s and created_at < %s group by payment_mode",
        (shop_id, start, end),
    ).fetchall()
    result = {"cash": 0.0, "upi": 0.0, "udhaar": 0.0}
    for mode, total in rows:
        result[mode] = float(total)
    return result


def _daily_totals(conn, shop_id: str, start: datetime, end: datetime) -> tuple[dict, dict]:
    """One grouped query each for sales/expenses over [start, end), bucketed by IST day."""
    sales_rows = conn.execute(
        "select (created_at at time zone 'Asia/Kolkata')::date as day, sum(total) from sales "
        "where shop_id = %s and created_at >= %s and created_at < %s group by day",
        (shop_id, start, end),
    ).fetchall()
    expense_rows = conn.execute(
        "select (created_at at time zone 'Asia/Kolkata')::date as day, sum(amount) from expenses "
        "where shop_id = %s and created_at >= %s and created_at < %s group by day",
        (shop_id, start, end),
    ).fetchall()
    sales_by_day = {r[0]: float(r[1]) for r in sales_rows}
    expenses_by_day = {r[0]: float(r[1]) for r in expense_rows}
    return sales_by_day, expenses_by_day


def _daily_udhaar_totals(conn, shop_id: str, start: datetime, end: datetime) -> tuple[dict, dict]:
    """One grouped query for credit given/received over [start, end), bucketed by IST day."""
    rows = conn.execute(
        "select (created_at at time zone 'Asia/Kolkata')::date as day, kind, sum(amount) "
        "from udhaar_entries where shop_id = %s and created_at >= %s and created_at < %s "
        "group by day, kind",
        (shop_id, start, end),
    ).fetchall()
    given_by_day: dict = {}
    received_by_day: dict = {}
    for day, kind, total in rows:
        if kind == "given":
            given_by_day[day] = float(total)
        else:
            received_by_day[day] = float(total)
    return given_by_day, received_by_day


def last_7_days(conn, shop_id: str) -> list[dict]:
    today = today_ist()
    start, _ = day_bounds(today - timedelta(days=6))
    _, end = day_bounds(today)
    sales_by_day, expenses_by_day = _daily_totals(conn, shop_id, start, end)
    out = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        out.append({
            "date": day.isoformat(),
            "sales": sales_by_day.get(day, 0.0),
            "expenses": expenses_by_day.get(day, 0.0),
        })
    return out


def dashboard_summary(conn, shop_id: str, day: date) -> dict:
    sales = sales_total(conn, shop_id, day)
    expenses = expenses_total(conn, shop_id, day)
    cost, is_estimate_unknown = cogs(conn, shop_id, day)
    profit = sales - cost - expenses
    return {
        "date": day.isoformat(),
        "sales_total": sales,
        "expenses_total": expenses,
        "cogs": cost,
        "profit": profit,
        "profit_is_estimate": is_estimate_unknown,
        "udhaar_outstanding": udhaar_outstanding(conn, shop_id),
        "top_debtors": top_debtors(conn, shop_id),
        "low_stock": low_stock(conn, shop_id),
        "top_items": top_items(conn, shop_id),
        "sales_by_payment_mode": sales_by_payment_mode(conn, shop_id, day),
        "last_7_days": last_7_days(conn, shop_id),
    }


def daily_report(conn, shop_id: str, from_day: date, to_day: date) -> list[dict]:
    start, _ = day_bounds(from_day)
    _, end = day_bounds(to_day)
    sales_by_day, expenses_by_day = _daily_totals(conn, shop_id, start, end)
    given_by_day, received_by_day = _daily_udhaar_totals(conn, shop_id, start, end)
    out = []
    day = from_day
    while day <= to_day:
        sales = sales_by_day.get(day, 0.0)
        expenses = expenses_by_day.get(day, 0.0)
        out.append({
            "date": day.isoformat(),
            "sales": sales,
            "expenses": expenses,
            "profit": sales - expenses,
            "credit_given": given_by_day.get(day, 0.0),
            "credit_received": received_by_day.get(day, 0.0),
        })
        day += timedelta(days=1)
    return out
