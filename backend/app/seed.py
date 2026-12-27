from sqlalchemy.orm import Session

from app.models import Category, Product

CATEGORIES = [
    {
        "slug": "sneakers",
        "name": "Sneakers",
        "description": "Everyday low-top and lifestyle classics.",
        "image_url": "/images/sneakers.jpg",
    },
    {
        "slug": "running",
        "name": "Running",
        "description": "Lightweight cushioning built for distance and speed.",
        "image_url": "/images/running.jpg",
    },
    {
        "slug": "boots",
        "name": "Boots",
        "description": "Weather-ready leather and Chelsea silhouettes.",
        "image_url": "/images/boots.jpg",
    },
    {
        "slug": "formal",
        "name": "Formal",
        "description": "Refined Oxfords and dress shoes for sharp occasions.",
        "image_url": "/images/formal.jpg",
    },
    {
        "slug": "basketball",
        "name": "Basketball",
        "description": "High-top ankle support and responsive court grip.",
        "image_url": "/images/basketball.jpg",
    },
    {
        "slug": "sandals",
        "name": "Sandals",
        "description": "Minimalist slides and warm-weather comfort.",
        "image_url": "/images/sandals.jpg",
    },
]

PRODUCTS = [
    {
        "slug": "aero-court-low",
        "name": "Aero Court Low",
        "brand": "StrideX",
        "category": "sneakers",
        "description": "Crisp white leather sneaker with crimson heel accent and memory insole.",
        "price": 119.00,
        "color": "White / Red",
        "sizes": "38,39,40,41,42,43,44,45",
        "stock": 24,
        "rating": 4.8,
        "image_url": "/images/sneakers.jpg",
    },
    {
        "slug": "metro-heritage-88",
        "name": "Metro Heritage 88",
        "brand": "UrbanStep",
        "category": "sneakers",
        "description": "Retro court profile built with full-grain leather and stitched cupsole.",
        "price": 135.00,
        "color": "Cloud White / Scarlet",
        "sizes": "39,40,41,42,43,44",
        "stock": 18,
        "rating": 4.7,
        "image_url": "/images/sneakers.jpg",
    },
    {
        "slug": "velocity-pulse-pro",
        "name": "Velocity Pulse Pro",
        "brand": "AeroRun",
        "category": "running",
        "description": "Breathable engineered mesh with nitrogen-infused midsole foam.",
        "price": 149.00,
        "color": "Navy / Coral",
        "sizes": "38,39,40,41,42,43,44,45",
        "stock": 30,
        "rating": 4.9,
        "image_url": "/images/running.jpg",
    },
    {
        "slug": "tempo-glide-3",
        "name": "Tempo Glide 3",
        "brand": "AeroRun",
        "category": "running",
        "description": "Daily trainer tuned for effortless transitions and marathon mileage.",
        "price": 129.00,
        "color": "Deep Navy / Flame",
        "sizes": "37,38,39,40,41,42,43,44",
        "stock": 22,
        "rating": 4.6,
        "image_url": "/images/running.jpg",
    },
    {
        "slug": "atelier-chelsea-boot",
        "name": "Atelier Chelsea Boot",
        "brand": "NordicCraft",
        "category": "boots",
        "description": "Hand-burnished dark brown leather with elastic gussets and welt sole.",
        "price": 189.00,
        "color": "Dark Brown",
        "sizes": "40,41,42,43,44,45",
        "stock": 14,
        "rating": 4.9,
        "image_url": "/images/boots.jpg",
    },
    {
        "slug": "highland-ridge-chelsea",
        "name": "Highland Ridge Chelsea",
        "brand": "NordicCraft",
        "category": "boots",
        "description": "All-weather waxed leather boot with durable commando tread.",
        "price": 199.00,
        "color": "Espresso",
        "sizes": "39,40,41,42,43,44",
        "stock": 12,
        "rating": 4.8,
        "image_url": "/images/boots.jpg",
    },
    {
        "slug": "sovereign-cap-oxford",
        "name": "Sovereign Cap Oxford",
        "brand": "MaisonVel",
        "category": "formal",
        "description": "Mirror-polished black calfskin Oxford tailored for business and gala wear.",
        "price": 215.00,
        "color": "Jet Black",
        "sizes": "40,41,42,43,44,45",
        "stock": 15,
        "rating": 4.9,
        "image_url": "/images/formal.jpg",
    },
    {
        "slug": "monarch-classic-dress",
        "name": "Monarch Classic Dress",
        "brand": "MaisonVel",
        "category": "formal",
        "description": "Timeless closed-lacing dress shoe with cushioned leather footbed.",
        "price": 179.00,
        "color": "Obsidian Black",
        "sizes": "39,40,41,42,43,44",
        "stock": 16,
        "rating": 4.7,
        "image_url": "/images/formal.jpg",
    },
    {
        "slug": "apex-dunk-high",
        "name": "Apex Dunk High",
        "brand": "CourtForce",
        "category": "basketball",
        "description": "Locked-in high-top ankle collar paired with multi-directional traction.",
        "price": 159.00,
        "color": "Black / Crimson",
        "sizes": "40,41,42,43,44,45,46",
        "stock": 20,
        "rating": 4.8,
        "image_url": "/images/basketball.jpg",
    },
    {
        "slug": "clutch-elite-mid",
        "name": "Clutch Elite Mid",
        "brand": "CourtForce",
        "category": "basketball",
        "description": "Explosive forefoot responsiveness built for quick cuts and rebounds.",
        "price": 144.00,
        "color": "Bred / White",
        "sizes": "39,40,41,42,43,44,45",
        "stock": 17,
        "rating": 4.7,
        "image_url": "/images/basketball.jpg",
    },
    {
        "slug": "dune-suede-slide",
        "name": "Dune Suede Slide",
        "brand": "SolTerra",
        "category": "sandals",
        "description": "Soft tan suede strap over a contoured cork-and-EVA comfort footbed.",
        "price": 69.00,
        "color": "Warm Tan",
        "sizes": "37,38,39,40,41,42,43,44",
        "stock": 35,
        "rating": 4.6,
        "image_url": "/images/sandals.jpg",
    },
    {
        "slug": "riviera-coast-sandal",
        "name": "Riviera Coast Sandal",
        "brand": "SolTerra",
        "category": "sandals",
        "description": "Minimalist weekend slide crafted for breathability and all-day ease.",
        "price": 79.00,
        "color": "Sand Suede",
        "sizes": "38,39,40,41,42,43,44",
        "stock": 28,
        "rating": 4.8,
        "image_url": "/images/sandals.jpg",
    },
]


def seed_database(db: Session) -> None:
    """Populate categories and shoe products idempotently."""
    category_map: dict[str, Category] = {}
    for item in CATEGORIES:
        existing = db.query(Category).filter(Category.slug == item["slug"]).first()
        if existing is None:
            existing = Category(**item)
            db.add(existing)
            db.flush()
        category_map[item["slug"]] = existing

    for item in PRODUCTS:
        exists = db.query(Product).filter(Product.slug == item["slug"]).first()
        if exists is None:
            data = {k: v for k, v in item.items() if k != "category"}
            data["category_id"] = category_map[item["category"]].id
            db.add(Product(**data))

    db.commit()
