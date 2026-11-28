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
