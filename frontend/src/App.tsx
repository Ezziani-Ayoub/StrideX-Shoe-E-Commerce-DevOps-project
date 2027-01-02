import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { fetchCategories, fetchProducts, submitOrder } from './api';
import type { CartItem, Category, GenderFilter, OrderResponse, Product } from './types';

function genderLabel(gender: string): string {
  if (gender === 'men') return 'Homme';
  if (gender === 'women') return 'Femme';
  return 'Unisexe';
}

function genderBadgeClass(gender: string): string {
  if (gender === 'women') return 'bg-rose-50 text-rose-700';
  if (gender === 'men') return 'bg-sky-50 text-sky-700';
  return 'bg-gray-100 text-gray-700';
}

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<GenderFilter>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('41');

  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<OrderResponse | null>(null);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => setError('Impossible de charger les catégories.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      fetchProducts({
        category: selectedCategory,
        gender: selectedGender,
        search,
        sort,
      })
        .then(setProducts)
        .catch(() => setError('Impossible de charger les produits.'))
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedGender, search, sort]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart],
  );

  function openProduct(product: Product) {
    const sizes = product.sizes.split(',').map((s) => s.trim());
    setSelectedSize(sizes[0] ?? '41');
    setActiveProduct(product);
  }

  function addToCart(product: Product, size: string) {
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.size === size,
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.size === size
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) }
            : item,
        );
      }
      return [...prev, { product, size, quantity: 1 }];
    });
    setActiveProduct(null);
    setCartOpen(true);
    setOrderConfirmation(null);
  }

  function updateQty(productId: number, size: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function removeItem(productId: number, size: string) {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.size === size)),
    );
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitOrder({
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        shipping_address: shippingAddress,
        items: cart.map((item) => ({
          product_id: item.product.id,
          size: item.size,
          quantity: item.quantity,
        })),
      });
      setOrderConfirmation(result);
      setCart([]);
      setCheckoutOpen(false);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setShippingAddress('');
      fetchProducts({
        category: selectedCategory,
        gender: selectedGender,
        search,
        sort,
      })
        .then(setProducts)
        .catch(() => setError('Impossible de charger les produits.'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de la commande.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FA] text-[#111827]">
      {/* Barre de navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedGender('all');
                setSearch('');
              }}
              className="display flex items-center gap-2 text-xl text-[#0F172A] cursor-pointer"
            >
              <span className="inline-block w-4 h-3 -skew-x-[24deg] bg-[#DC2626]" />
              StrideX
            </button>

            <nav className="hidden md:flex items-center gap-1">
              {([
                { key: 'all', label: 'Tous' },
                { key: 'men', label: 'Homme' },
                { key: 'women', label: 'Femme' },
              ] as { key: GenderFilter; label: string }[]).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setSelectedGender(tab.key);
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition cursor-pointer ${
                    selectedGender === tab.key
                      ? 'bg-[#0F172A] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1 max-w-md relative hidden sm:block">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher sneakers, bottes, escarpins..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Panier</span>
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-bold rounded-full bg-[#DC2626] text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Section Héro */}
        <section className="relative overflow-hidden bg-[#0F172A] text-white">
          <div className="hero-slab absolute inset-y-0 right-0 hidden w-[54%] bg-[#E9E9EC] lg:block">
            <img
              src="/images/sneakers.jpg"
              alt="Sneaker StrideX vedette"
              className="absolute inset-0 m-auto w-[78%] translate-x-6 animate-float object-contain photo photo-fade"
            />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:flex lg:min-h-[560px] lg:items-center lg:py-20">
            <div className="animate-rise lg:max-w-[46%]">
              <h1 className="display text-5xl sm:text-6xl xl:text-7xl">
                Avancez avec style, <span className="text-[#F87171]">sur chaque terrain.</span>
              </h1>
              <p className="mt-6 max-w-md text-base text-gray-300 sm:text-lg">
                18 modèles pour homme et femme : sneakers, running, bottes,
                classiques, basketball et sandales.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGender('men');
                    setSelectedCategory('all');
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-7 py-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] active:scale-95 text-white font-semibold text-sm transition cursor-pointer"
                >
                  Collection Homme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGender('women');
                    setSelectedCategory('all');
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-7 py-3.5 rounded-full bg-white text-[#0F172A] hover:bg-gray-200 active:scale-95 font-semibold text-sm transition cursor-pointer"
                >
                  Collection Femme
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Catégories */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="display text-2xl text-[#0F172A]">Acheter par catégorie</h2>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-sm font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                Effacer le filtre
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'all' : cat.slug)}
                  className={`group rounded-2xl bg-white p-3 text-left border transition cursor-pointer ${
                    active
                      ? 'border-[#DC2626] ring-2 ring-[#DC2626]/20'
                      : 'border-gray-200 hover:border-gray-400'
                  }`}
                >
                  <div className="aspect-square rounded-xl bg-[#F5F5F7] flex items-center justify-center overflow-hidden">
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="w-full h-full object-contain p-2 photo transition duration-500 group-hover:-rotate-12 group-hover:scale-115"
                    />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-[#0F172A] text-center">
                    {cat.name}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Catalogue */}
        <section
          id="catalog"
          className="scroll-mt-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="display text-3xl text-[#0F172A]">
                {selectedCategory === 'all'
                  ? 'Toutes les chaussures'
                  : categories.find((c) => c.slug === selectedCategory)?.name ??
                    'Chaussures'}
                {selectedGender === 'men' && ' — Homme'}
                {selectedGender === 'women' && ' — Femme'}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                {products.length}{' '}
                {products.length <= 1 ? 'modèle disponible' : 'modèles disponibles'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Sélecteur Homme / Femme / Tous */}
              <div className="inline-flex bg-white border border-gray-200 rounded-full p-1">
                {([
                  { key: 'all', label: 'Tous' },
                  { key: 'men', label: 'Homme' },
                  { key: 'women', label: 'Femme' },
                ] as { key: GenderFilter; label: string }[]).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedGender(opt.key)}
                    className={`px-4 py-1.5 text-sm font-semibold rounded-full transition cursor-pointer ${
                      selectedGender === opt.key
                        ? 'bg-[#DC2626] text-white'
                        : 'text-gray-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative sm:hidden flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-full"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-4 py-2 text-sm bg-white border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
              >
                <option value="featured">Trier : Vedettes</option>
                <option value="price_asc">Prix : Croissant</option>
                <option value="price_desc">Prix : Décroissant</option>
                <option value="rating">Mieux notés</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl bg-gray-200 animate-pulse"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
              <p className="text-gray-500">
                Aucune chaussure ne correspond à vos filtres.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <article
                  key={product.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openProduct(product)}
                  onKeyDown={(e) => e.key === 'Enter' && openProduct(product)}
                  style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                  className="group animate-rise bg-white rounded-2xl border border-gray-200 overflow-hidden hover:border-[#0F172A] hover:shadow-xl transition duration-300 cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F5F5F7] relative overflow-hidden">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-contain p-4 photo transition duration-500 group-hover:-rotate-8 group-hover:scale-112"
                    />
                    <span className="absolute top-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full bg-white/95 text-[#0F172A] shadow-sm">
                      {product.category.name}
                    </span>
                    <span
                      className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${genderBadgeClass(product.gender)}`}
                    >
                      {genderLabel(product.gender)}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>{product.brand}</span>
                      <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {product.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[#0F172A]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">{product.color}</p>
                    <div className="mt-auto pt-4 flex items-center justify-between">
                      <span className="display text-xl text-[#0F172A]">
                        {product.price.toFixed(2)} €
                      </span>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        {product.stock > 0 ? `${product.stock} en stock` : 'Rupture'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Pied de page */}
      <footer className="bg-[#0F172A] text-gray-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-white font-semibold">StrideX Chaussures</p>
          <p>Projet DevOps EMSI · CI/CD · IaC · Kubernetes · Monitoring</p>
        </div>
      </footer>

      {/* Fenêtre Produit */}
      {activeProduct && (
        <div className="fixed inset-0 z-40 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-rise bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl grid md:grid-cols-2">
            <div className="bg-[#F5F5F7] p-6 flex items-center justify-center">
              <img
                src={activeProduct.image_url}
                alt={activeProduct.name}
                className="w-full h-64 object-contain photo"
              />
            </div>
            <div className="p-6 flex flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                    {activeProduct.category.name} · {genderLabel(activeProduct.gender)} · {activeProduct.brand}
                  </p>
                  <h3 className="display text-2xl text-[#0F172A] mt-2">
                    {activeProduct.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  className="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-3">
                {activeProduct.price.toFixed(2)} €
              </p>
              <p className="text-sm text-gray-600 mt-3 leading-relaxed">
                {activeProduct.description}
              </p>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase text-gray-500 mb-2">
                  Choisir la pointure (EU)
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeProduct.sizes.split(',').map((raw) => {
                    const size = raw.trim();
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`w-11 h-10 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-[#0F172A]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={activeProduct.stock === 0}
                onClick={() => addToCart(activeProduct, selectedSize)}
                className="mt-auto pt-6"
              >
                <span className="w-full inline-flex justify-center items-center py-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] disabled:bg-gray-300 text-white font-semibold text-sm transition cursor-pointer">
                  {activeProduct.stock > 0 ? 'Ajouter au panier' : 'Rupture de stock'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tiroir Panier & Commande */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-sm flex justify-end">
          <div className="animate-drawer w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="display text-xl text-[#0F172A]">
                Panier ({cartCount})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(false);
                }}
                className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {orderConfirmation ? (
                <div className="text-center py-10 space-y-4">
                  <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
                  <h4 className="text-xl font-bold text-[#0F172A]">
                    Commande enregistrée !
                  </h4>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-sm text-emerald-900 space-y-2">
                    <p className="font-semibold flex items-center justify-center gap-2">
                      <Phone className="w-4 h-4" />
                      Vous serez appelé pour confirmer votre commande.
                    </p>
                    <p className="text-emerald-700">
                      Numéro de contact :{' '}
                      <span className="font-bold">
                        {orderConfirmation.customer_phone}
                      </span>
                    </p>
                  </div>
                  <p className="text-sm text-gray-600">
                    Merci, {orderConfirmation.customer_name}. Commande{' '}
                    <span className="font-semibold">#{orderConfirmation.id}</span>{' '}
                    d&apos;un montant de{' '}
                    <span className="font-semibold">
                      {orderConfirmation.total_amount.toFixed(2)} €
                    </span>
                    .
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-12">
                  Votre panier est vide. Choisissez une paire pour commencer !
                </p>
              ) : checkoutOpen ? (
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
                  <div>
                    <label htmlFor="customer-name" className="block text-xs font-semibold text-gray-600 mb-1">
                      Nom complet
                    </label>
                    <input
                      required
                      id="customer-name"
                      minLength={2}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nom et prénom"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="customer-phone" className="block text-xs font-semibold text-gray-600 mb-1">
                      Numéro de téléphone *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        id="customer-phone"
                        type="tel"
                        minLength={8}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+212 6 12 34 56 78"
                        className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Notre équipe vous appellera à ce numéro pour confirmer votre commande.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="customer-email" className="block text-xs font-semibold text-gray-600 mb-1">
                      Adresse e-mail
                    </label>
                    <input
                      required
                      id="customer-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="client@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="shipping-address" className="block text-xs font-semibold text-gray-600 mb-1">
                      Adresse de livraison
                    </label>
                    <textarea
                      required
                      id="shipping-address"
                      minLength={5}
                      rows={3}
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="123 Boulevard Hassan II, Casablanca"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                    />
                  </div>
                </form>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.product.id}-${item.size}`}
                    className="flex gap-4 border-b border-gray-100 pb-4"
                  >
                    <div className="w-20 h-20 bg-[#F5F5F7] rounded-xl p-2 shrink-0">
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="w-full h-full object-contain photo"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-[#0F172A] truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {genderLabel(item.product.gender)} · EU {item.size}
                      </p>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        {(item.product.price * item.quantity).toFixed(2)} €
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, item.size, -1)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-medium w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, item.size, 1)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.product.id, item.size)}
                          className="ml-auto text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && !orderConfirmation && (
              <div className="p-6 border-t border-gray-200 space-y-3">
                <div className="flex items-center justify-between text-base font-bold">
                  <span>Total</span>
                  <span>{cartTotal.toFixed(2)} €</span>
                </div>
                {checkoutOpen ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                      className="px-4 py-3 rounded-full border border-gray-300 text-sm font-semibold cursor-pointer"
                    >
                      Retour
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting}
                      className="flex-1 py-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition cursor-pointer disabled:bg-gray-400"
                    >
                      {submitting ? 'Envoi en cours...' : 'Commander'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full py-3 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Passer la commande
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
