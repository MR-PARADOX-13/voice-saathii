"""End-to-end API tests against a real Postgres (see conftest.py for the skip rule)."""
from app.config import Settings


def test_health(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["demo_mode"] is True


def test_demo_login(client):
    resp = client.post("/api/auth/demo")
    assert resp.status_code == 200
    body = resp.json()
    assert "token" in body
    assert body["shop"]["name"] == "Sharma Kirana Store"


def test_fresh_seed_dashboard_profit_positive(client, auth_headers):
    """Right after seeding, before any test mutates data, today's profit must be positive."""
    summary = client.get("/api/dashboard/summary", headers=auth_headers).json()
    assert summary["profit"] > 0


def test_voice_command_add_sale_saves_row(client, auth_headers):
    resp = client.post(
        "/api/voice/command",
        json={"text": "2 kilo cheeni 90 rupaye mein becha"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "saved"
    assert body["result"]["table"] == "sales"

    sales = client.get("/api/sales", headers=auth_headers).json()
    assert any(s["id"] == body["result"]["id"] for s in sales)


def test_voice_command_add_expense_saves_row(client, auth_headers):
    resp = client.post(
        "/api/voice/command",
        json={"text": "bijli ka bill 1200 rupaye bhara"},
        headers=auth_headers,
    )
    body = resp.json()
    assert body["status"] == "saved"
    expenses = client.get("/api/expenses", headers=auth_headers).json()
    assert any(e["id"] == body["result"]["id"] and e["category"] == "electricity" for e in expenses)


def test_sale_on_udhaar_raises_customer_balance(client, auth_headers):
    customers_before = {c["name"]: c["balance"] for c in client.get("/api/customers", headers=auth_headers).json()}
    before = customers_before.get("Suresh", 0)

    resp = client.post(
        "/api/voice/command",
        json={"text": "Suresh ko 3 kilo aata udhaar pe diya 120 rupaye"},
        headers=auth_headers,
    )
    assert resp.json()["status"] == "saved"

    customers_after = {c["name"]: c["balance"] for c in client.get("/api/customers", headers=auth_headers).json()}
    assert customers_after["Suresh"] == before + 120


def test_undo_reverts_sale_and_restores_stock(client, auth_headers):
    products_before = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    stock_before = products_before["cheeni"]

    resp = client.post(
        "/api/voice/command",
        json={"text": "1 kilo cheeni 45 rupaye mein becha"},
        headers=auth_headers,
    )
    assert resp.json()["status"] == "saved"
    sale_id = resp.json()["result"]["id"]

    products_mid = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    assert products_mid["cheeni"] == stock_before - 1

    undo_resp = client.post("/api/voice/undo", headers=auth_headers)
    assert undo_resp.status_code == 200

    sales_after = client.get("/api/sales", headers=auth_headers).json()
    assert all(s["id"] != sale_id for s in sales_after)

    products_after = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    assert products_after["cheeni"] == stock_before


def test_dashboard_totals_match_inserted_rows(client, auth_headers):
    sale_resp = client.post("/api/sales", json={
        "item_name": "test-item", "qty": 1, "total": 77, "payment_mode": "cash",
    }, headers=auth_headers)
    assert sale_resp.status_code == 201

    expense_resp = client.post("/api/expenses", json={
        "category": "other", "amount": 33,
    }, headers=auth_headers)
    assert expense_resp.status_code == 201

    summary = client.get("/api/dashboard/summary", headers=auth_headers).json()
    today_sales = {s["total"] for s in client.get("/api/sales?limit=500", headers=auth_headers).json()}
    assert 77 in today_sales
    assert summary["sales_total"] >= 77
    assert summary["expenses_total"] >= 33


def test_voice_confirm_rejects_when_overrides_leave_fields_missing(client, auth_headers):
    resp = client.post("/api/voice/command", json={"text": "Ramesh ko udhaar diya"}, headers=auth_headers)
    body = resp.json()
    assert body["status"] == "needs_confirmation"
    assert "amount" in body["parsed"]["missing"]

    confirm = client.post("/api/voice/confirm", json={"log_id": body["log_id"]}, headers=auth_headers)
    assert confirm.status_code == 200
    assert confirm.json()["status"] == "needs_confirmation"


def test_voice_confirm_saves_once_overrides_fill_missing_fields(client, auth_headers):
    resp = client.post("/api/voice/command", json={"text": "Ramesh ko udhaar diya"}, headers=auth_headers)
    log_id = resp.json()["log_id"]

    confirm = client.post(
        "/api/voice/confirm", json={"log_id": log_id, "overrides": {"amount": 250}}, headers=auth_headers
    )
    assert confirm.status_code == 200
    assert confirm.json()["status"] == "saved"


def test_patch_product_duplicate_name_returns_409(client, auth_headers):
    products = client.get("/api/products", headers=auth_headers).json()
    target_id = next(p["id"] for p in products if p["name"] == "chawal")

    resp = client.patch(f"/api/products/{target_id}", json={"name": "cheeni"}, headers=auth_headers)
    assert resp.status_code == 409


def test_missing_token_rejected_when_demo_mode_off(monkeypatch):
    import app.deps as deps_module

    off_settings = Settings(
        port=deps_module.settings.port,
        database_url=deps_module.settings.database_url,
        demo_mode=False,
        cors_origins=deps_module.settings.cors_origins,
        default_language=deps_module.settings.default_language,
    )
    monkeypatch.setattr(deps_module, "settings", off_settings)

    from fastapi import HTTPException
    import pytest

    with pytest.raises(HTTPException) as exc_info:
        deps_module.get_current_shop(authorization=None)
    assert exc_info.value.status_code == 401


def test_repeated_voice_command_saves_each_real_sale(client, auth_headers):
    """The same sale said twice (two customers, or "1 maggi aur 1 maggi") is two
    real sales - repeated text must never be merged into one."""
    text = "1 litre tel 150 rupaye mein becha"
    first = client.post("/api/voice/command", json={"text": text}, headers=auth_headers).json()
    second = client.post("/api/voice/command", json={"text": text}, headers=auth_headers).json()
    assert first["status"] == "saved" and second["status"] == "saved"
    assert second["result"]["id"] != first["result"]["id"]


def test_voice_sale_writes_an_audit_log_row(client, auth_headers, db_conn):
    resp = client.post(
        "/api/voice/command", json={"text": "3 packet maggi becha cash mein"}, headers=auth_headers,
    ).json()
    sale_id = resp["result"]["id"]
    row = db_conn.execute(
        "select action, table_name, source from audit_logs where record_id = %s", (sale_id,)
    ).fetchone()
    assert row == ("create", "sales", "voice")


def test_manual_product_create_writes_an_audit_log_row(client, auth_headers, db_conn):
    resp = client.post(
        "/api/products",
        json={"name": "Namkeen", "unit": "packet", "stock_qty": 10, "cost_price": 20, "sell_price": 30},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    product_id = resp.json()["id"]
    row = db_conn.execute(
        "select action, table_name, source from audit_logs where record_id = %s", (product_id,)
    ).fetchone()
    assert row == ("create", "products", "manual")


def test_voice_confirm_does_not_learn_alias_for_a_name_outside_the_suggestions(client, auth_headers, db_conn):
    """Typing some other customer is a one-off correction - it must not teach
    the app that "Rakesh" means them from now on."""
    first = client.post(
        "/api/voice/command", json={"text": "Rakesh ko 50 udhaar diya"}, headers=auth_headers,
    ).json()
    assert first["parsed"]["ambiguous"]["customer"]["candidates"] == ["Ramesh"]

    confirm = client.post(
        "/api/voice/confirm",
        json={"log_id": first["log_id"], "overrides": {"customer": "Suresh"}},
        headers=auth_headers,
    ).json()
    assert confirm["status"] == "saved"
    assert db_conn.execute("select 1 from customer_aliases where lower(alias) = 'rakesh'").fetchone() is None


def test_voice_confirm_learns_alias_for_next_time(client, auth_headers, db_conn):
    """"Rakesh" is a near-miss of the seeded customer "Ramesh". First time,
    the app must ask rather than guess; once a human confirms it, the same
    spelling should resolve straight through next time, no questions asked."""
    first = client.post(
        "/api/voice/command", json={"text": "Rakesh ko 200 udhaar diya"}, headers=auth_headers,
    ).json()
    assert first["status"] == "needs_confirmation"
    assert first["parsed"]["ambiguous"] == {"customer": {"raw": "Rakesh", "candidates": ["Ramesh"]}}

    confirm = client.post(
        "/api/voice/confirm",
        json={"log_id": first["log_id"], "overrides": {"customer": "Ramesh"}},
        headers=auth_headers,
    ).json()
    assert confirm["status"] == "saved"

    alias = db_conn.execute(
        "select c.name from customer_aliases a join customers c on c.id = a.customer_id "
        "where lower(a.alias) = 'rakesh'"
    ).fetchone()
    assert alias == ("Ramesh",)

    second = client.post(
        "/api/voice/command", json={"text": "Rakesh ko 350 udhaar diya"}, headers=auth_headers,
    ).json()
    assert second["status"] == "saved"
    assert second["parsed"]["customer"] == "Ramesh"
    assert second["parsed"]["ambiguous"] is None


def test_set_stock_target_computes_delta_from_current_stock_and_undoes_exactly(client, auth_headers, db_conn):
    before = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    previous = before["aata"]

    resp = client.post(
        "/api/voice/command", json={"text": "aata ka stock 123 kilo hona chahiye"}, headers=auth_headers,
    ).json()
    assert resp["status"] == "saved"
    assert resp["result"]["table"] == "products"

    after = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    assert after["aata"] == 123.0

    audit = db_conn.execute(
        "select action, source, payload from audit_logs where record_id = %s order by created_at desc limit 1",
        (resp["result"]["id"],),
    ).fetchone()
    assert audit[0] == "stock_set"
    assert audit[2]["previous"] == previous
    assert audit[2]["target"] == 123.0

    # A sale made after the set (not a voice command, so undo still targets the set)
    # must stay counted: undo reverses the change instead of restoring the old value.
    product_id = resp["result"]["id"]
    sale = client.post(
        "/api/sales",
        json={"item_name": "aata", "qty": 2, "unit": "kg", "total": 80, "payment_mode": "cash", "product_id": product_id},
        headers=auth_headers,
    )
    assert sale.status_code == 201

    client.post("/api/voice/undo", headers=auth_headers)
    restored = {p["name"]: p["stock_qty"] for p in client.get("/api/products", headers=auth_headers).json()}
    assert restored["aata"] == previous - 2
