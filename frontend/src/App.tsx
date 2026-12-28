import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { fetchCategories, fetchProducts, submitOrder } from './api';
import type { CartItem, Category, OrderResponse, Product } from './types';

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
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
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<OrderResponse | null>(null);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => setError('Could not load categories.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      fetchProducts({ category: selectedCategory, search, sort })
        .then(setProducts)
        .catch(() => setError('Could not load products.'))
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedCategory, search, sort]);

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
      setShippingAddress('');
      fetchProducts({ category: selectedCategory, search, sort }).then(setProducts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FA] text-[#111827]">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearch('');
            }}
            className="flex items-center gap-2 font-black tracking-tight text-xl text-[#0F172A] cursor-pointer"
          >
            <span className="inline-block w-3 h-3 rounded-full bg-[#DC2626]" />
            StrideX
          </button>

          <div className="flex-1 max-w-md relative hidden sm:block">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sneakers, boots, brands..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-bold rounded-full bg-[#DC2626] text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-[#0F172A] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-3">
                New Season Collection
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Step Into Every Terrain.
              </h1>
              <p className="mt-4 text-gray-300 max-w-lg text-base sm:text-lg">
                Curated sneakers, runners, Chelsea boots, Oxfords, basketball
                high-tops, and everyday slides — built for comfort and motion.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#catalog"
                  className="px-6 py-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-sm transition"
                >
                  Shop All Shoes
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('running')}
                  className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition cursor-pointer"
                >
                  Explore Running
                </button>
              </div>
            </div>
            <div className="hidden lg:flex justify-center">
              <div className="bg-[#F5F5F7] rounded-3xl p-6 shadow-2xl max-w-md w-full">
                <img
                  src="/images/sneakers.jpg"
                  alt="Featured StrideX sneaker"
                  className="w-full h-64 object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-[#0F172A]">Shop by Category</h2>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-sm font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                Clear filter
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
                  onClick={() =>
                    setSelectedCategory(active ? 'all' : cat.slug)
                  }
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
                      className="w-full h-full object-contain p-2 group-hover:scale-105 transition"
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

        {/* Catalog */}
        <section
          id="catalog"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">
                {selectedCategory === 'all'
                  ? 'All Footwear'
                  : categories.find((c) => c.slug === selectedCategory)?.name ??
                    'Footwear'}
              </h2>
              <p className="text-sm text-gray-500">
                {products.length} {products.length === 1 ? 'style' : 'styles'} available
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative sm:hidden flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-full"
                />
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-4 py-2 text-sm bg-white border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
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
              <p className="text-gray-500">No shoes match your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <article
                  key={product.id}
                  onClick={() => openProduct(product)}
                  className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F5F5F7] relative overflow-hidden">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-contain p-4 group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute top-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full bg-white/90 text-[#0F172A]">
                      {product.category.name}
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
                      <span className="text-lg font-bold text-[#0F172A]">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        {product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0F172A] text-gray-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-white font-semibold">StrideX Footwear</p>
          <p>EMSI DevOps Project · CI/CD · IaC · Kubernetes · Monitoring</p>
        </div>
      </footer>

      {/* Product Modal */}
      {activeProduct && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl grid md:grid-cols-2">
            <div className="bg-[#F5F5F7] p-6 flex items-center justify-center">
              <img
                src={activeProduct.image_url}
                alt={activeProduct.name}
                className="w-full h-64 object-contain"
              />
            </div>
            <div className="p-6 flex flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                    {activeProduct.category.name} · {activeProduct.brand}
                  </p>
                  <h3 className="text-2xl font-bold text-[#0F172A] mt-1">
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
                ${activeProduct.price.toFixed(2)}
              </p>
              <p className="text-sm text-gray-600 mt-3 leading-relaxed">
                {activeProduct.description}
              </p>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase text-gray-500 mb-2">
                  Select EU Size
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
                  {activeProduct.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">
                Shopping Cart ({cartCount})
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
                <div className="text-center py-10 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h4 className="text-xl font-bold text-[#0F172A]">
                    Order Confirmed!
                  </h4>
                  <p className="text-sm text-gray-600">
                    Thank you, {orderConfirmation.customer_name}. Order{' '}
                    <span className="font-semibold">#{orderConfirmation.id}</span>{' '}
                    for{' '}
                    <span className="font-semibold">
                      ${orderConfirmation.total_amount.toFixed(2)}
                    </span>{' '}
                    has been placed.
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-12">
                  Your cart is empty. Pick a pair to get started!
                </p>
              ) : checkoutOpen ? (
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Full Name
                    </label>
                    <input
                      required
                      minLength={2}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Amine Benali"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Email Address
                    </label>
                    <input
                      required
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="amine@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Shipping Address
                    </label>
                    <textarea
                      required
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
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-[#0F172A] truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-xs text-gray-500">EU {item.size}</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        ${(item.product.price * item.quantity).toFixed(2)}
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
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                {checkoutOpen ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                      className="px-4 py-3 rounded-full border border-gray-300 text-sm font-semibold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting}
                      className="flex-1 py-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition cursor-pointer disabled:bg-gray-400"
                    >
                      {submitting ? 'Placing Order...' : 'Confirm Order'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full py-3 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Proceed to Checkout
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
