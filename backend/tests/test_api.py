import os

os.environ["DATABASE_URL"] = "sqlite:///./test_stridex.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
from app.database import Base, engine, get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.path.exists("test_stridex.db"):
        os.remove("test_stridex.db")


def test_health_endpoint(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "stridex-api"


def test_ready_endpoint(client: TestClient):
    res = client.get("/ready")
    assert res.status_code == 200
    assert res.json() == {"status": "ready"}


def test_metrics_endpoint(client: TestClient):
    res = client.get("/metrics")
    assert res.status_code == 200
    assert "stridex_catalog_products_total" in res.text


def test_list_categories(client: TestClient):
    res = client.get("/api/categories")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 6
    slugs = {c["slug"] for c in data}
    assert {"sneakers", "running", "boots", "formal", "basketball", "sandals"} == slugs


def test_list_products_unique_images_and_filters(client: TestClient):
    res = client.get("/api/products")
    assert res.status_code == 200
    all_products = res.json()
    assert len(all_products) == 18

    # Every product must have its own unique image URL
    image_urls = [p["image_url"] for p in all_products]
    assert len(image_urls) == len(set(image_urls)), "Duplicate product images detected!"

    # Gender filters (men/women include unisex)
    men = client.get("/api/products?gender=men")
    assert men.status_code == 200
    assert len(men.json()) > 0
    assert all(p["gender"] in ("men", "unisex") for p in men.json())

    women = client.get("/api/products?gender=women")
    assert women.status_code == 200
    assert len(women.json()) > 0
    assert all(p["gender"] in ("women", "unisex") for p in women.json())

    by_cat = client.get("/api/products?category=running")
    assert by_cat.status_code == 200
    assert len(by_cat.json()) == 4
    assert all(p["category"]["slug"] == "running" for p in by_cat.json())

    by_search = client.get("/api/products?search=Chelsea")
    assert by_search.status_code == 200
    assert len(by_search.json()) == 1

    sorted_asc = client.get("/api/products?sort=price_asc")
    prices = [p["price"] for p in sorted_asc.json()]
    assert prices == sorted(prices)

    sorted_desc = client.get("/api/products?sort=price_desc")
    prices_desc = [p["price"] for p in sorted_desc.json()]
    assert prices_desc == sorted(prices_desc, reverse=True)

    sorted_rating = client.get("/api/products?sort=rating")
    ratings = [p["rating"] for p in sorted_rating.json()]
    assert ratings == sorted(ratings, reverse=True)


def test_get_product_detail_and_404(client: TestClient):
    res = client.get("/api/products/1")
    assert res.status_code == 200
    assert res.json()["id"] == 1

    missing = client.get("/api/products/9999")
    assert missing.status_code == 404


def test_create_and_list_orders_with_phone(client: TestClient, monkeypatch):
    product_before = client.get("/api/products/1").json()
    initial_stock = product_before["stock"]

    payload = {
        "customer_name": "Salma Idrissi",
        "customer_email": "salma@example.com",
        "customer_phone": "+212 6 12 34 56 78",
        "shipping_address": "45 Rue Zerktouni, Casablanca",
        "items": [{"product_id": 1, "size": "40", "quantity": 2}],
    }
    res = client.post("/api/orders", json=payload)
    assert res.status_code == 201
    order = res.json()
    assert order["status"] == "pending_call"
    assert order["customer_phone"] == "+212 6 12 34 56 78"
    assert "appelé" in order["message"].lower()
    assert order["total_amount"] == round(product_before["price"] * 2, 2)

    product_after = client.get("/api/products/1").json()
    assert product_after["stock"] == initial_stock - 2

    # Personal data must not be readable without the admin token
    assert client.get("/api/orders").status_code == 401
    monkeypatch.setattr(settings, "admin_token", "test-admin")
    assert client.get("/api/orders").status_code == 401
    orders_res = client.get("/api/orders", headers={"X-Admin-Token": "test-admin"})
    assert orders_res.status_code == 200
    assert len(orders_res.json()) >= 1


def test_order_validation_errors(client: TestClient):
    missing_product = client.post(
        "/api/orders",
        json={
            "customer_name": "Test User",
            "customer_email": "test@example.com",
            "customer_phone": "0612345678",
            "shipping_address": "123 Test Street",
            "items": [{"product_id": 9999, "size": "42", "quantity": 1}],
        },
    )
    assert missing_product.status_code == 404

    too_many = client.post(
        "/api/orders",
        json={
            "customer_name": "Test User",
            "customer_email": "test@example.com",
            "customer_phone": "0612345678",
            "shipping_address": "123 Test Street",
            "items": [{"product_id": 9, "size": "42", "quantity": 20}],
        },
    )
    assert too_many.status_code == 409

    bad_phone = client.post(
        "/api/orders",
        json={
            "customer_name": "Test User",
            "customer_email": "test@example.com",
            "customer_phone": "12",
            "shipping_address": "123 Test Street",
            "items": [{"product_id": 1, "size": "42", "quantity": 1}],
        },
    )
    assert bad_phone.status_code == 422


def test_unhandled_errors_are_counted_as_500(client: TestClient):
    def broken_db():
        raise RuntimeError("database exploded")

    app.dependency_overrides[get_db] = broken_db
    try:
        quiet = TestClient(app, raise_server_exceptions=False)
        assert quiet.get("/api/categories").status_code == 500
    finally:
        app.dependency_overrides.clear()

    metrics = client.get("/metrics").text
    assert 'http_requests_total{endpoint="/api/categories",method="GET",status="500"}' in metrics


def test_metrics_use_route_template(client: TestClient):
    client.get("/api/products/1")
    metrics = client.get("/metrics").text
    assert 'endpoint="/api/products/{product_id}"' in metrics
    assert 'endpoint="/api/products/1"' not in metrics
