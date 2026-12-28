from prometheus_client import Counter, Gauge, Histogram

REQUEST_COUNT = Counter(
    "http_requests_total",
    "Total HTTP requests handled by StrideX API",
    ["method", "endpoint", "status"],
)

REQUEST_LATENCY = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "endpoint"],
    buckets=(0.01, 0.025, 0.05, 0.1, 0.25, 0.3, 0.5, 1.0, 2.5, 5.0),
)

ORDERS_CREATED = Counter(
    "stridex_orders_created_total",
    "Total orders created successfully",
)

CATALOG_PRODUCTS = Gauge(
    "stridex_catalog_products_total",
    "Total number of products in the shoe catalog",
)
