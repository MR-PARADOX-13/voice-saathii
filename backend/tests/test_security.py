"""Security fixes: SPA path traversal and cross-tenant customer_id trust."""
import app.main as main_module


def test_resolve_static_file_blocks_traversal(tmp_path, monkeypatch):
    static_dir = tmp_path / "static"
    static_dir.mkdir()
    (static_dir / "index.html").write_text("app shell")
    (tmp_path / "secret.txt").write_text("top secret")

    monkeypatch.setattr(main_module, "STATIC_DIR", static_dir)
    monkeypatch.setattr(main_module, "STATIC_ROOT", static_dir.resolve())

    # Starlette hands the route a decoded string; a %2f-encoded request
    # arrives here exactly like this, with no filesystem normalization yet.
    assert main_module.resolve_static_file("../secret.txt") is None
    assert main_module.resolve_static_file("../../secret.txt") is None


def test_resolve_static_file_allows_files_inside_static_root(tmp_path, monkeypatch):
    static_dir = tmp_path / "static"
    (static_dir / "assets").mkdir(parents=True)
    (static_dir / "index.html").write_text("app shell")
    (static_dir / "assets" / "app.js").write_text("console.log(1)")

    monkeypatch.setattr(main_module, "STATIC_DIR", static_dir)
    monkeypatch.setattr(main_module, "STATIC_ROOT", static_dir.resolve())

    assert main_module.resolve_static_file("index.html") == (static_dir / "index.html").resolve()
    assert main_module.resolve_static_file("assets/app.js") == (static_dir / "assets" / "app.js").resolve()
    assert main_module.resolve_static_file("does-not-exist.html") is None
    assert main_module.resolve_static_file("") is None


def test_udhaar_rejects_other_shops_customer_id(client, auth_headers):
    reg = client.post(
        "/api/auth/register", json={"phone": "9000000001", "pin": "1111", "shop_name": "Other Shop A"}
    )
    other_headers = {"Authorization": f"Bearer {reg.json()['token']}"}
    other_customer = client.post("/api/customers", json={"name": "ForeignCustA"}, headers=other_headers).json()

    resp = client.post(
        "/api/udhaar",
        json={"customer_id": other_customer["id"], "kind": "given", "amount": 50},
        headers=auth_headers,
    )
    assert resp.status_code == 404


def test_sale_rejects_other_shops_customer_id(client, auth_headers):
    reg = client.post(
        "/api/auth/register", json={"phone": "9000000002", "pin": "2222", "shop_name": "Other Shop B"}
    )
    other_headers = {"Authorization": f"Bearer {reg.json()['token']}"}
    other_customer = client.post("/api/customers", json={"name": "ForeignCustB"}, headers=other_headers).json()

    resp = client.post(
        "/api/sales",
        json={
            "item_name": "test-item", "qty": 1, "total": 10, "payment_mode": "cash",
            "customer_id": other_customer["id"],
        },
        headers=auth_headers,
    )
    assert resp.status_code == 404
