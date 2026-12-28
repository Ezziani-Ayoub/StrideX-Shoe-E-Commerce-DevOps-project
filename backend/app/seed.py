from sqlalchemy.orm import Session

from app.models import Category, OrderItem, Product

CATEGORIES = [
    {
        "slug": "sneakers",
        "name": "Sneakers",
        "description": "Classiques urbains et modèles lifestyle du quotidien.",
        "image_url": "/images/sneakers.jpg",
    },
    {
        "slug": "running",
        "name": "Running",
        "description": "Amorti léger conçu pour la distance et la vitesse.",
        "image_url": "/images/running.jpg",
    },
    {
        "slug": "boots",
        "name": "Bottes",
        "description": "Silhouettes en cuir et Chelsea adaptées à toutes saisons.",
        "image_url": "/images/boots.jpg",
    },
    {
        "slug": "formal",
        "name": "Classique",
        "description": "Richelieus homme et escarpins femme élégants.",
        "image_url": "/images/formal.jpg",
    },
    {
        "slug": "basketball",
        "name": "Basketball",
        "description": "Maintien de cheville et adhérence réactive sur le parquet.",
        "image_url": "/images/basketball.jpg",
    },
    {
        "slug": "sandals",
        "name": "Sandales",
        "description": "Claquettes en daim et sandales habillées.",
        "image_url": "/images/sandals.jpg",
    },
]

# 18 produits avec 18 photos 100 % UNIQUES (aucune image répétée)
PRODUCTS = [
    # --- SNEAKERS (4 photos uniques) ---
    {
        "slug": "aero-court-low",
        "name": "Aero Court Low",
        "brand": "StrideX",
        "category": "sneakers",
        "gender": "men",
        "description": "Sneaker basse en cuir blanc avec talon rouge carmin et semelle à mémoire de forme.",
        "price": 119.00,
        "color": "Blanc / Rouge",
        "sizes": "39,40,41,42,43,44,45",
        "stock": 24,
        "rating": 4.8,
        "image_url": "/images/sneakers.jpg",
    },
    {
        "slug": "cloud-bloom-platform",
        "name": "Cloud Bloom Platform",
        "brand": "VelvetStep",
        "category": "sneakers",
        "gender": "women",
        "description": "Sneaker femme moderne rose poudré et blanc à semelle épaisse ultra confortable.",
        "price": 129.00,
        "color": "Rose Poudré / Blanc",
        "sizes": "36,37,38,39,40,41",
        "stock": 21,
        "rating": 4.9,
        "image_url": "/images/sneakers-pink.jpg",
    },
    {
        "slug": "retro-rider-colorblock",
        "name": "Retro Rider Colorblock",
        "brand": "Puma",
        "category": "sneakers",
        "gender": "men",
        "description": "Sneaker rétro colorblock jaune, bleu et crème avec amorti léger.",
        "price": 109.00,
        "color": "Jaune / Bleu / Crème",
        "sizes": "39,40,41,42,43,44",
        "stock": 18,
        "rating": 4.7,
        "image_url": "/images/dj-puma-rider.webp",
    },
    {
        "slug": "street-arrow-low",
        "name": "Street Arrow Low",
        "brand": "UrbanStep",
        "category": "sneakers",
        "gender": "unisex",
        "description": "Sneaker urbaine blanc cassé et rouge au style graphique affirmé.",
        "price": 145.00,
        "color": "Blanc Cassé / Rouge",
        "sizes": "37,38,39,40,41,42,43,44",
        "stock": 16,
        "rating": 4.8,
        "image_url": "/images/dj-offwhite-red1.webp",
    },
    # --- RUNNING (4 photos uniques) ---
    {
        "slug": "velocity-pulse-pro",
        "name": "Velocity Pulse Pro",
        "brand": "AeroRun",
        "category": "running",
        "gender": "men",
        "description": "Mesh technique respirant avec mousse intermédiaire infusée à l'azote.",
        "price": 149.00,
        "color": "Marine / Corail",
        "sizes": "39,40,41,42,43,44,45",
        "stock": 30,
        "rating": 4.9,
        "image_url": "/images/running.jpg",
    },
    {
        "slug": "carbon-pace-marathon",
        "name": "Carbon Pace Marathon",
        "brand": "AeroRun",
        "category": "running",
        "gender": "men",
        "description": "Chaussure marathon noire et argent à plaque carbone pour des transitions rapides.",
        "price": 179.00,
        "color": "Noir / Argent",
        "sizes": "40,41,42,43,44,45",
        "stock": 22,
        "rating": 4.8,
        "image_url": "/images/running-black.jpg",
    },
    {
        "slug": "aurora-stride-lite",
        "name": "Aurora Stride Lite",
        "brand": "LuminaRun",
        "category": "running",
        "gender": "women",
        "description": "Running femme plume en maille lilas et blanche offrant un amorti souple.",
        "price": 139.00,
        "color": "Lilas / Blanc",
        "sizes": "36,37,38,39,40,41",
        "stock": 25,
        "rating": 4.9,
        "image_url": "/images/running-lilac.jpg",
    },
    {
        "slug": "sprint-cleat-green",
        "name": "Sprint Cleat Green",
        "brand": "ProField",
        "category": "running",
        "gender": "men",
        "description": "Chaussure de sport à crampons blanc et vert sapin pour un maintien explosif.",
        "price": 124.00,
        "color": "Blanc / Vert Sapin",
        "sizes": "40,41,42,43,44,45",
        "stock": 14,
        "rating": 4.6,
        "image_url": "/images/dj-baseball.webp",
    },
    # --- BOTTES (1 photo unique) ---
    {
        "slug": "atelier-chelsea-boot",
        "name": "Atelier Chelsea Boot",
        "brand": "NordicCraft",
        "category": "boots",
        "gender": "men",
        "description": "Cuir brun foncé patiné à la main avec élastiques latéraux et semelle cousue.",
        "price": 189.00,
        "color": "Brun Foncé",
        "sizes": "40,41,42,43,44,45",
        "stock": 14,
        "rating": 4.9,
        "image_url": "/images/boots.jpg",
    },
    # --- CLASSIQUE (5 photos uniques : homme & femme) ---
    {
        "slug": "sovereign-cap-oxford",
        "name": "Sovereign Cap Oxford",
        "brand": "MaisonVel",
        "category": "formal",
        "gender": "men",
        "description": "Richelieu en cuir de veau noir poli miroir idéal pour les grandes occasions.",
        "price": 215.00,
        "color": "Noir Brillant",
        "sizes": "40,41,42,43,44,45",
        "stock": 15,
        "rating": 4.9,
        "image_url": "/images/formal.jpg",
    },
    {
        "slug": "noir-velvet-pump",
        "name": "Noir Velvet Pump",
        "brand": "MaisonVel",
        "category": "formal",
        "gender": "women",
        "description": "Escarpin noir classique à bout pointu avec doublure intérieure en cuir cognac.",
        "price": 149.00,
        "color": "Noir / Cognac",
        "sizes": "36,37,38,39,40,41",
        "stock": 20,
        "rating": 4.8,
        "image_url": "/images/dj-slipper.webp",
    },
    {
        "slug": "aura-golden-heel",
        "name": "Aura Golden Heel",
        "brand": "AtelierRose",
        "category": "formal",
        "gender": "women",
        "description": "Escarpin femme doré métallisé élégant pour soirées et cérémonies.",
        "price": 165.00,
        "color": "Or Métallisé",
        "sizes": "36,37,38,39,40,41",
        "stock": 13,
        "rating": 4.9,
        "image_url": "/images/dj-golden-woman.webp",
    },
    {
        "slug": "parisian-patent-heel",
        "name": "Parisian Patent Heel",
        "brand": "AtelierRose",
        "category": "formal",
        "gender": "women",
        "description": "Escarpin intemporel en cuir noir verni avec semelle intérieure confort beige.",
        "price": 139.00,
        "color": "Noir Verni",
        "sizes": "36,37,38,39,40,41",
        "stock": 18,
        "rating": 4.7,
        "image_url": "/images/dj-pampi.webp",
    },
    {
        "slug": "scarlet-gala-heel",
        "name": "Scarlet Gala Heel",
        "brand": "VelvetStep",
        "category": "formal",
        "gender": "women",
        "description": "Escarpin femme rouge laqué au design raffiné pour sublimer chaque tenue.",
        "price": 154.00,
        "color": "Rouge Laqué",
        "sizes": "36,37,38,39,40",
        "stock": 17,
        "rating": 4.8,
        "image_url": "/images/dj-red-woman.webp",
    },
    # --- BASKETBALL (2 photos uniques) ---
    {
        "slug": "apex-dunk-high",
        "name": "Apex Dunk High",
        "brand": "CourtForce",
        "category": "basketball",
        "gender": "men",
        "description": "Col montant de maintien associé à une traction multidirectionnelle haute précision.",
        "price": 159.00,
        "color": "Noir / Carmin",
        "sizes": "40,41,42,43,44,45,46",
        "stock": 20,
        "rating": 4.8,
        "image_url": "/images/basketball.jpg",
    },
    {
        "slug": "court-legacy-high",
        "name": "Court Legacy High",
        "brand": "Jordan",
        "category": "basketball",
        "gender": "unisex",
        "description": "Sneaker montante iconique rouge, blanc et noir au maintien de cheville supérieur.",
        "price": 175.00,
        "color": "Rouge / Blanc / Noir",
        "sizes": "38,39,40,41,42,43,44,45",
        "stock": 15,
        "rating": 4.9,
        "image_url": "/images/dj-jordan-red.webp",
    },
    # --- SANDALES (2 photos uniques : homme & femme) ---
    {
        "slug": "dune-suede-slide",
        "name": "Dune Suede Slide",
        "brand": "SolTerra",
        "category": "sandals",
        "gender": "men",
        "description": "Bride large en daim sable sur semelle ergonomique en liège et EVA.",
        "price": 69.00,
        "color": "Sable",
        "sizes": "39,40,41,42,43,44,45",
        "stock": 35,
        "rating": 4.6,
        "image_url": "/images/sandals.jpg",
    },
    {
        "slug": "elan-strappy-sandal",
        "name": "Élan Strappy Sandal",
        "brand": "AtelierRose",
        "category": "sandals",
        "gender": "women",
        "description": "Sandale femme à talon en cuir noir verni à double bride minimaliste.",
        "price": 129.00,
        "color": "Noir Verni",
        "sizes": "36,37,38,39,40,41",
        "stock": 22,
        "rating": 4.8,
        "image_url": "/images/dj-ck-heel.webp",
    },
]


def seed_database(db: Session) -> None:
    """Populate/update categories and shoe products idempotently, removing stale slugs."""
    category_map: dict[str, Category] = {}
    for item in CATEGORIES:
        existing = db.query(Category).filter(Category.slug == item["slug"]).first()
        if existing is None:
            existing = Category(**item)
            db.add(existing)
            db.flush()
        else:
            existing.name = item["name"]
            existing.description = item["description"]
            existing.image_url = item["image_url"]
        category_map[item["slug"]] = existing

    valid_slugs = {item["slug"] for item in PRODUCTS}
    stale_products = db.query(Product).filter(~Product.slug.in_(valid_slugs)).all()
    for stale in stale_products:
        has_orders = db.query(OrderItem).filter(OrderItem.product_id == stale.id).first()
        if not has_orders:
            db.delete(stale)
    db.flush()

    for item in PRODUCTS:
        data = {k: v for k, v in item.items() if k != "category"}
        data["category_id"] = category_map[item["category"]].id
        existing = db.query(Product).filter(Product.slug == item["slug"]).first()
        if existing is None:
            db.add(Product(**data))
        else:
            for key, value in data.items():
                setattr(existing, key, value)

    db.commit()
