import logging
import time
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from sqlalchemy import inspect, or_, text
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import Base, SessionLocal, engine, get_db
from app.logging_config import configure_logging
from app.metrics import CATALOG_PRODUCTS, ORDERS_CREATED, REQUEST_COUNT, REQUEST_LATENCY
from app.models import Category, Order, OrderItem, Product
from app.schemas import CategoryOut, OrderCreate, OrderOut, ProductOut
from app.seed import seed_database

configure_logging(settings.log_level)
logger = logging.getLogger("stridex.api")


def _ensure_schema_columns() -> None:
    """Apply lightweight idempotent column additions for existing databases."""
    inspector = inspect(engine)
    product_cols = {col["name"] for col in inspector.get_columns("products")}
    order_cols = {col["name"] for col in inspector.get_columns("orders")}
    with engine.begin() as conn:
        if "gender" not in product_cols:
            conn.execute(
                text("ALTER TABLE products ADD COLUMN gender VARCHAR(20) NOT NULL DEFAULT 'unisex'")
            )
        if "customer_phone" not in order_cols:
            conn.execute(
                text(
                    "ALTER TABLE orders ADD COLUMN customer_phone VARCHAR(40) NOT NULL DEFAULT ''"
                )
            )


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_schema_columns()
    db = SessionLocal()
    try:
        seed_database(db)
        CATALOG_PRODUCTS.set(db.query(Product).count())
    finally:
        db.close()
    logger.info("StrideX API started (env=%s, version=%s)", settings.app_env, settings.app_version)
    yield


app = FastAPI(
    title="StrideX Shoe Store API",
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def observe_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration = time.perf_counter() - start
    endpoint = request.url.path
    if endpoint not in ("/metrics", "/health", "/ready"):
        REQUEST_COUNT.labels(
            method=request.method,
            endpoint=endpoint,
            status=str(response.status_code),
        ).inc()
        REQUEST_LATENCY.labels(method=request.method, endpoint=endpoint).observe(duration)
        logger.info(
            "http_request",
            extra={
                "method": request.method,
                "path": endpoint,
                "status_code": response.status_code,
                "duration_ms": round(duration * 1000, 2),
                "client_ip": request.client.host if request.client else "unknown",
            },
        )
    return response


@app.get("/health", tags=["observability"])
def health() -> dict[str, str]:
    """Liveness probe endpoint."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "env": settings.app_env,
        "version": settings.app_version,
    }


@app.get("/ready", tags=["observability"])
def ready(db: Session = Depends(get_db)) -> dict[str, str]:
    """Readiness probe verifying database connectivity."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        logger.exception("readiness_check_failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        ) from exc
    return {"status": "ready"}


@app.get("/metrics", tags=["observability"])
def metrics() -> Response:
    """Prometheus scrape endpoint."""
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.get("/api/categories", response_model=list[CategoryOut], tags=["catalog"])
def list_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.name.asc()).all()


@app.get("/api/products", response_model=list[ProductOut], tags=["catalog"])
def list_products(
    category: str | None = Query(default=None),
    gender: str | None = Query(default=None),
    search: str | None = Query(default=None),
    sort: str = Query(default="featured"),
    db: Session = Depends(get_db),
):
    query = db.query(Product).options(joinedload(Product.category)).join(Category)

    if category and category != "all":
        query = query.filter(Category.slug == category)

    if gender and gender in ("men", "women"):
        query = query.filter(or_(Product.gender == gender, Product.gender == "unisex"))

    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(pattern),
                Product.brand.ilike(pattern),
                Product.description.ilike(pattern),
            )
        )

    if sort == "price_asc":
        query = query.order_by(Product.price.asc())
    elif sort == "price_desc":
        query = query.order_by(Product.price.desc())
    elif sort == "rating":
        query = query.order_by(Product.rating.desc())
    else:
        query = query.order_by(Product.id.asc())

    return query.all()


@app.get("/api/products/{product_id}", response_model=ProductOut, tags=["catalog"])
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(joinedload(Product.category))
        .filter(Product.id == product_id)
        .first()
    )
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED, tags=["orders"])
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    total = 0.0
    order_items: list[OrderItem] = []

    for item in payload.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Produit {item.product_id} introuvable",
            )
        if product.stock < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Stock insuffisant pour {product.name}",
            )
        product.stock -= item.quantity
        total += product.price * item.quantity
        order_items.append(
            OrderItem(
                product_id=product.id,
                size=item.size,
                quantity=item.quantity,
                unit_price=product.price,
            )
        )

    order = Order(
        customer_name=payload.customer_name,
        customer_email=str(payload.customer_email),
        customer_phone=payload.customer_phone.strip(),
        shipping_address=payload.shipping_address,
        total_amount=round(total, 2),
        status="pending_call",
        items=order_items,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    ORDERS_CREATED.inc()
    return order


@app.get("/api/orders", response_model=list[OrderOut], tags=["orders"])
def list_orders(db: Session = Depends(get_db)):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc())
        .limit(25)
        .all()
    )
