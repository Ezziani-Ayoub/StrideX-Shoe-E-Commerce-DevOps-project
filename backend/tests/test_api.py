import os

os.environ["DATABASE_URL"] = "sqlite:///./test_stridex.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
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


def test_list_products_and_filters(client: TestClient):
    res = client.get("/api/products")
    assert res.status_code == 200
    all_products = res.json()
    assert len(all_products) == 12

    by_cat = client.get("/api/products?category=running")
    assert by_cat.status_code == 200
    assert len(by_cat.json()) == 2
    assert all(p["category"]["slug"] == "running" for p in by_cat.json())

    by_search = client.get("/api/products?search=Chelsea")
    assert by_search.status_code == 200
    assert len(by_search.json()) == 2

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


def test_create_and_list_orders(client: TestClient):
    product_before = client.get("/api/products/1").json()
    initial_stock = product_before["stock"]

    payload = {
        "customer_name": "Salma Idrissi",
        "customer_email": "salma@example.com",
        "shipping_address": "45 Rue Zerktouni, Casablanca",
        "items": [{"product_id": 1, "size": "40", "quantity": 2}],
    }
    res = client.post("/api/orders", json=payload)
    assert res.status_code == 201
    order = res.json()
    assert order["status"] == "confirmed"
    assert order["total_amount"] == round(product_before["price"] * 2, 2)

    product_after = client.get("/api/products/1").json()
    assert product_after["stock"] == initial_stock - 2

    orders_res = client.get("/api/orders")
    assert orders_res.status_code == 200
    assert len(orders_res.json()) >= 1


def test_order_validation_errors(client: TestClient):
    missing_product = client.post(
        "/api/orders",
        json={
            "customer_name": "Test User",
            "customer_email": "test@example.com",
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
            "shipping_address": "123 Test Street",
            "items": [{"product_id": 5, "size": "42", "quantity": 20}],
        },
    )
    assert too_many.status_code == 409
