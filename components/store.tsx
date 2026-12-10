'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Menu,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  X,
} from 'lucide-react';
import { isVideoUrl, starterProducts, type Product } from '@/lib/products';
import { starterCategories, type CategoryItem } from '@/lib/categories';
import { DEFAULT_AD_STRIP, type AdStripConfig } from '@/lib/ad-strip';
import { money, readCart, writeCart, type CartLine } from '@/lib/cart';

type CustomerUser = { id: string; name: string; email: string; role: 'customer' | 'admin' };
type PlacedOrder = {
  id: string;
  total: number;
  shippingFee: number;
  customerEmail: string;
  items: { name: string; size: string; qty: number }[];
};

const HERO_SLIDES = [
  {
    kicker: 'WINTER DROP 001 · 440 GSM FLEECE',
    title: 'Heavyweight Hoodies.\nNot Made to Blend In.',
    desc: 'Structured 320 & 440 GSM combed cotton fleece built for everyday Indian streetwear rotation.',
    cta: 'Shop Hoodies',
    filter: 'Hoodies',
    bg: '#1E2756',
    img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1200',
  },
  {
    kicker: 'NEW ARRIVALS · OVERSIZED FITS',
    title: 'Drop-Shoulder Tees\n& Graphic Statements.',
    desc: '260 GSM breathable jersey with bold prints and relaxed silhouettes. Free shipping above ₹999.',
    cta: 'Shop Graphic Tees',
    filter: 'Graphic Tees',
    bg: '#14192E',
    img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1200',
  },
  {
    kicker: 'INDIA FIRST · GLOBAL READY',
    title: 'Everyday Uniforms\nTested for Comfort.',
    desc: 'Pre-shrunk, fade-resistant prints, 48-hour dispatch, and 7-day easy exchanges across India.',
    cta: 'Explore All Drops',
    filter: 'All',
    bg: '#242F66',
    img: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=1200',
  },
];

const MOOD_CARDS = [
  {
    title: 'MEN HEAVYWEIGHT HOODIES',
    cta: 'Shop the collection',
    filter: 'Hoodies',
    bg: '#DEE8F5',
    fg: '#1C2E4F',
    img: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800',
  },
  {
    title: 'WOMEN OVERSIZED FLEECE',
    cta: 'Shop the collection',
    filter: 'Hoodies',
    bg: '#F4EDE4',
    fg: '#3B281E',
    img: 'https://images.unsplash.com/photo-1509942774463-acf339cf8785?w=800',
  },
  {
    title: 'GRAPHIC TEES · 260 GSM',
    cta: 'Shop the collection',
    filter: 'Graphic Tees',
    bg: '#E8EFE6',
    fg: '#1D3522',
    img: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800',
  },
  {
    title: 'EVERYDAY ACCESSORIES',
    cta: 'Shop the collection',
    filter: 'Accessories',
    bg: '#EFE8F4',
    fg: '#2F1E42',
    img: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800',
  },
];

function ProductMedia({ src, alt, className }: { src: string; alt: string; className: string }) {
  if (!src) return null;
  if (isVideoUrl(src)) {
    return <video className={className} src={src} autoPlay muted loop playsInline />;
  }
  return <img className={className} src={src} alt={alt} />;
}

export default function Store() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [categoryItems, setCategoryItems] = useState<CategoryItem[]>(starterCategories);
  const [adStrip, setAdStrip] = useState<AdStripConfig>(DEFAULT_AD_STRIP);
  const [heroIdx, setHeroIdx] = useState(0);
  const [filter, setFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc'>('featured');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'home' | 'catalog'>('home');
  const [viewKey, setViewKey] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [infoModal, setInfoModal] = useState<'size' | 'returns' | 'privacy' | 'terms' | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');

  const [user, setUser] = useState<CustomerUser | null>(null);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [coName, setCoName] = useState('');
  const [coEmail, setCoEmail] = useState('');
  const [coPhone, setCoPhone] = useState('');
  const [coAddress, setCoAddress] = useState('');
  const [coPayment, setCoPayment] = useState('UPI / QR');
  const [coLoading, setCoLoading] = useState(false);
  const [coError, setCoError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const updateCart = (next: CartLine[]) => {
    setCart(next);
    writeCart(next);
  };

  useEffect(() => {
    setCart(readCart());
    if (typeof window !== 'undefined' && window.location.search.includes('checkout=1')) {
      setDrawer(true);
    }
    (async () => {
      try {
        const [prodRes, meRes, catRes, adRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/auth/me', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/ad-strip', { cache: 'no-store' }),
        ]);
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data.products)) setProducts(data.products);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          if (Array.isArray(catData.categories) && catData.categories.length) {
            setCategoryItems(catData.categories);
          }
        }
        if (adRes.ok) {
          const adData = await adRes.json();
          if (adData.adStrip) setAdStrip(adData.adStrip);
        }
        if (meRes.ok) {
          const me = await meRes.json();
          if (me.user?.role === 'customer') {
            setUser(me.user);
            setCoName(me.user.name);
            setCoEmail(me.user.email);
          }
        }
      } catch {
        // Fallback to starter data
      }
    })();
  }, []);

  const live = products.filter((p) => p.status === 'active');

  const categories = useMemo(() => {
    const seen = new Set<string>(['all']);
    const list = ['All'];
    for (const c of categoryItems) {
      const k = c.name.trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        list.push(c.name.trim());
      }
    }
    for (const p of live) {
      const k = p.category.trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        list.push(p.category.trim());
      }
    }
    return list;
  }, [categoryItems, live]);

  const matchesCategory = (p: Product, activeFilter: string) => {
    if (activeFilter === 'All') return true;
    const f = activeFilter.trim().toLowerCase();
    const cat = p.category.trim().toLowerCase();
    if (cat === f) return true;
    const haystack = `${cat} ${p.name.toLowerCase()} ${p.tags.join(' ').toLowerCase()}`;
    if (f === 'hoodies' || f === 'hoodie') return haystack.includes('hoodie');
    if (f === 'graphic tees') return haystack.includes('tee') || haystack.includes('t-shirt');
    if (f === 'long sleeves') return haystack.includes('long sleeve');
    if (f === 'accessories') {
      return haystack.includes('accessor') || haystack.includes('tote') || haystack.includes('cap');
    }
    return false;
  };

  const matchesSearch = (p: Product, query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const haystack = `${p.name} ${p.category} ${p.description} ${p.sku} ${p.colors.join(' ')} ${p.tags.join(' ')}`.toLowerCase();
    return haystack.includes(q);
  };

  const searchMatches = useMemo(() => {
    if (!search.trim()) return [];
    return live.filter((p) => matchesSearch(p, search));
  }, [live, search]);

  const openCatalog = (
    nextFilter = 'All',
    nextSort?: 'featured' | 'newest' | 'price-asc',
    clearSearch = false
  ) => {
    setFilter(nextFilter);
    setSizeFilter('All');
    if (nextSort) setSortBy(nextSort);
    if (clearSearch) setSearch('');
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setMobileNav(false);
    setViewMode('catalog');
    setViewKey((k) => k + 1);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openHome = () => {
    setMobileNav(false);
    setSearchFocused(false);
    setViewMode('home');
    setViewKey((k) => k + 1);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const jumpToSearchResults = () => {
    openCatalog('All');
  };

  const shown = useMemo(() => {
    const filtered = live.filter(
      (p) =>
        matchesCategory(p, filter) &&
        (sizeFilter === 'All' || p.sizes.includes(sizeFilter)) &&
        matchesSearch(p, search)
    );
    if (sortBy === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price);
    if (sortBy === 'newest') return [...filtered].reverse();
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [live, filter, sizeFilter, sortBy, search]);

  const count = cart.reduce((a, b) => a + b.qty, 0);
  const subtotal = cart.reduce(
    (a, b) => a + (products.find((p) => p.id === b.id)?.price || 0) * b.qty,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 999 ? 0 : 149;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        authMode === 'signup'
          ? { name: authName, email: authEmail, password: authPassword }
          : { email: authEmail, password: authPassword, role: 'customer' };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setUser(data.user);
      setCoName(data.user.name);
      setCoEmail(data.user.email);
      setAuthModal(false);
      setAuthPassword('');
      notify(`Welcome, ${data.user.name}`);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    notify('Signed out');
  };

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoError('');
    setCoLoading(true);
    try {
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: coName,
          customerEmail: coEmail,
          customerPhone: coPhone,
          shippingAddress: coAddress,
          paymentMethod: coPayment,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCoError(data.error || 'Could not place order.');
        return;
      }

      const finishOrder = async (order: PlacedOrder) => {
        setConfirmedOrder(order);
        updateCart([]);
        const prodRes = await fetch('/api/products', { cache: 'no-store' });
        if (prodRes.ok) {
          const pd = await prodRes.json();
          if (Array.isArray(pd.products)) setProducts(pd.products);
        }
      };

      if (data.mode === 'razorpay') {
        const loaded = await loadRazorpayScript();
        const Rzp = (
          window as unknown as {
            Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
          }
        ).Razorpay;
        if (!loaded || !Rzp) {
          setCoError('Unable to load Razorpay Checkout. Please try again.');
          return;
        }
        const rzp = new Rzp({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          name: 'FASIONIK',
          description: `Order ${data.order.id}`,
          order_id: data.razorpayOrderId,
          prefill: { name: coName, email: coEmail, contact: coPhone },
          theme: { color: '#242F66' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const vRes = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: data.order.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            if (!vRes.ok) {
              setCoError('Payment verification failed. Contact support@fasionik.com.');
              return;
            }
            await finishOrder(data.order);
          },
        });
        rzp.open();
        return;
      }

      await finishOrder(data.order);
    } catch {
      setCoError('Network error. Please try again.');
    } finally {
      setCoLoading(false);
    }
  };

  const renderProductCard = (p: Product, idx: number, showLowestPrice = false) => {
    const savings = p.compareAt && p.compareAt > p.price ? p.compareAt - p.price : 0;
    const rating = (4.7 + ((idx % 3) * 0.1)).toFixed(1);
    const reviews = 128 + idx * 47;
    return (
      <article className="nb-card" key={p.id}>
        <Link href={`/product/${p.slug}`} className="nb-card-media">
          <ProductMedia className="primary-img" src={p.images[0] || ''} alt={p.name} />
          {p.images[1] && (
            <ProductMedia className="secondary-img" src={p.images[1]} alt={`${p.name} alt`} />
          )}
          {p.stock <= 0 ? (
            <span className="nb-soldout">SOLD OUT</span>
          ) : (
            (p.featured || idx < 2) && <span className="nb-bestseller">BESTSELLER</span>
          )}
          <div className="nb-rating-pill">
            <span>★</span> {rating} | {reviews}
          </div>
        </Link>
        <div className="nb-card-info">
          <Link href={`/product/${p.slug}`}>
            <h3 className="nb-card-title">{p.name}</h3>
          </Link>
          <div className="nb-card-prices">
            <strong>{money(p.price)}</strong>
            {p.compareAt && p.compareAt > p.price && (
              <>
                <span className="nb-mrp">{money(p.compareAt)}</span>
                <span className="nb-off">{money(savings)} OFF</span>
              </>
            )}
          </div>
          {showLowestPrice && <span className="nb-lowest">Lowest price in last 30 days</span>}
        </div>
      </article>
    );
  };

  const activeSlide = HERO_SLIDES[heroIdx];

  return (
    <main className={adStrip.enabled ? 'has-side-ad' : ''}>
      {adStrip.enabled &&
        (['left', 'right'] as const).map((side) => (
          <aside
            key={side}
            className={`side-ad-strip side-${side} theme-${adStrip.theme}`}
            aria-label={`Promotional ${side} sidebar`}
          >
            <a
              href={adStrip.link || '#shop'}
              className={side === 'left' ? 'side-ad-track reverse' : 'side-ad-track'}
            >
              {[0, 1].map((dup) => (
                <div className="side-ad-group" key={dup} aria-hidden={dup === 1}>
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div className="side-ad-item" key={idx}>
                      {adStrip.mode !== 'text' && (
                        <img
                          src={adStrip.image || '/fasionik-logo.png'}
                          alt=""
                          className="side-ad-img"
                        />
                      )}
                      <span className="side-ad-text">{adStrip.text || 'FASIONIK®'}</span>
                    </div>
                  ))}
                </div>
              ))}
            </a>
          </aside>
        ))}

      <div className="nb-announcement" id="top">
        100% Refund Guarantee if you don&apos;t ❤️ the product · Free Shipping Above ₹999
      </div>

      <header className="nb-header">
        <div className="nb-header-left">
          <button
            className="mobile-only"
            onClick={() => setMobileNav(!mobileNav)}
            aria-label="Menu"
          >
            <Menu size={22} />
          </button>
          <a
            href="#top"
            aria-label="FASIONIK Home"
            onClick={(e) => {
              if (viewMode === 'catalog') {
                e.preventDefault();
                openHome();
              }
            }}
          >
            <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
          </a>
          <nav className={mobileNav ? 'nb-nav open' : 'nb-nav'}>
            <a
              href="#shop"
              onClick={(e) => {
                e.preventDefault();
                openCatalog('All', 'newest', true);
              }}
            >
              New Drop
            </a>
            <a
              href="#shop"
              onClick={(e) => {
                e.preventDefault();
                openCatalog('Hoodies', undefined, true);
              }}
            >
              Hoodies
            </a>
            <a
              href="#shop"
              onClick={(e) => {
                e.preventDefault();
                openCatalog('Graphic Tees', undefined, true);
              }}
            >
              Graphic Tees
            </a>
            <a
              href="#collections"
              onClick={() => {
                setViewMode('home');
                setMobileNav(false);
              }}
            >
              Collections
            </a>
            <a
              href="#story"
              onClick={() => {
                setViewMode('home');
                setMobileNav(false);
              }}
            >
              Our Story
            </a>
          </nav>
        </div>

        <div className="nb-header-right">
          <div className="nb-search-wrap">
            <form
              className="nb-search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                jumpToSearchResults();
              }}
            >
              <Search size={16} color="#666875" />
              <input
                value={search}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder='Try searching "Hoodies"'
                aria-label="Search products"
              />
              {search && (
                <button
                  type="button"
                  className="nb-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <X size={14} />
                </button>
              )}
            </form>
            {searchFocused && search.trim() && (
              <div className="nb-search-dropdown">
                {searchMatches.length > 0 ? (
                  <>
                    {searchMatches.slice(0, 5).map((p) => (
                      <Link
                        key={p.id}
                        href={`/product/${p.slug}`}
                        className="nb-search-item"
                        onClick={() => setSearchFocused(false)}
                      >
                        {isVideoUrl(p.images[0] || '') ? (
                          <video src={p.images[0]} muted playsInline />
                        ) : (
                          <img src={p.images[0] || ''} alt={p.name} />
                        )}
                        <div className="nb-search-item-info">
                          <b>{p.name}</b>
                          <span>
                            {money(p.price)} · {p.category}
                          </span>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      className="nb-search-all"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={jumpToSearchResults}
                    >
                      View all {searchMatches.length} result{searchMatches.length === 1 ? '' : 's'} in Shop →
                    </button>
                  </>
                ) : (
                  <div className="nb-search-empty">
                    No products found for &ldquo;{search.trim()}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            className="mobile-only"
            aria-label="Toggle search"
            onClick={() => setMobileSearchOpen((v) => !v)}
          >
            <Search size={20} />
          </button>
          {user ? (
            <button className="admin-link" onClick={handleLogout} title="Click to sign out">
              {user.name} (Sign out)
            </button>
          ) : (
            <button
              className="nb-icon-action"
              onClick={() => {
                setAuthError('');
                setAuthModal(true);
              }}
            >
              <User size={20} />
              <span className="nb-new-badge">New</span>
            </button>
          )}
          <button className="nb-icon-action" onClick={() => setDrawer(true)} aria-label="Bag">
            <ShoppingBag size={20} />
            <span className="nb-cart-count">{count}</span>
          </button>
        </div>
      </header>

      {mobileSearchOpen && (
        <div className="nb-mobile-search">
          <form
            className="nb-search-bar"
            onSubmit={(e) => {
              e.preventDefault();
              jumpToSearchResults();
            }}
          >
            <Search size={16} color="#666875" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search hoodies, tees, oversized...'
              aria-label="Search products"
            />
            {search && (
              <button
                type="button"
                className="nb-search-clear"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={14} />
              </button>
            )}
          </form>
        </div>
      )}

      {viewMode === 'home' ? (
        <div key={`home-${viewKey}`} className="nb-view-zoom">
      {/* 03 Primary Hero Carousel */}
      <section className="nb-hero">
        <div key={heroIdx} className="nb-hero-slide" style={{ background: activeSlide.bg }}>
          <div className="nb-hero-copy">
            <span className="nb-hero-kicker">{activeSlide.kicker}</span>
            <h1>
              {activeSlide.title.split('\n').map((line, i) => (
                <span key={i}>
                  {line}
                  {i === 0 && <br />}
                </span>
              ))}
            </h1>
            <p>{activeSlide.desc}</p>
            <div className="nb-hero-ctas">
              <a
                href="#shop"
                className="nb-btn-primary"
                onClick={(e) => {
                  e.preventDefault();
                  openCatalog(activeSlide.filter, undefined, true);
                }}
              >
                {activeSlide.cta} <ArrowRight size={16} />
              </a>
              <a href="#collections" className="nb-btn-outline">
                Explore Categories
              </a>
            </div>
          </div>
          <div className="nb-hero-media">
            <img src={activeSlide.img} alt={activeSlide.kicker} />
          </div>
        </div>
        <button
          type="button"
          className="nb-hero-nav prev"
          aria-label="Previous slide"
          onClick={() => setHeroIdx((heroIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="nb-hero-nav next"
          aria-label="Next slide"
          onClick={() => setHeroIdx((heroIdx + 1) % HERO_SLIDES.length)}
        >
          <ChevronRight size={18} />
        </button>
        <div className="nb-hero-dots">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              className={i === heroIdx ? 'active' : ''}
              onClick={() => setHeroIdx(i)}
            />
          ))}
        </div>
      </section>

      {/* 04 New Arrivals Split Deck */}
      <section className="nb-section">
        <div className="nb-arrivals-split">
          <div className="nb-arrivals-left">
            <h2>NEW ARRIVALS 🔥</h2>
            <p>Fresh styles. Heavyweight GSM quality. Straight from Drop 001.</p>
            <a
              href="#shop"
              className="nb-btn-navy"
              onClick={(e) => {
                e.preventDefault();
                openCatalog('All', 'newest', true);
              }}
            >
              View all <ArrowRight size={15} />
            </a>
          </div>
          <div className="nb-arrivals-track">
            {live.slice(0, 3).map((p) => {
              const pct =
                p.compareAt && p.compareAt > p.price
                  ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100)
                  : 0;
              return (
                <Link href={`/product/${p.slug}`} className="nb-card" key={p.id}>
                  <div className="nb-card-media">
                    <ProductMedia className="primary-img" src={p.images[0] || ''} alt={p.name} />
                    {pct > 0 && <span className="nb-bestseller">{pct}% OFF</span>}
                  </div>
                  <div className="nb-card-info">
                    <h3 className="nb-card-title">{p.name}</h3>
                    <div className="nb-card-prices">
                      <strong>{money(p.price)}</strong>
                      {p.compareAt && p.compareAt > p.price && (
                        <span className="nb-mrp">{money(p.compareAt)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 05 Trust Strip */}
      <section className="nb-trust-strip">
        <div className="nb-trust-item">
          <div className="nb-trust-icon">
            <Truck size={18} />
          </div>
          <div>
            <b>Free Shipping Above ₹999</b>
            <span>Dispatches within 48 hours</span>
          </div>
        </div>
        <div className="nb-trust-item">
          <div className="nb-trust-icon">
            <RotateCcw size={18} />
          </div>
          <div>
            <b>7-Day Easy Returns</b>
            <span>Hassle-free exchanges across India</span>
          </div>
        </div>
        <div className="nb-trust-item">
          <div className="nb-trust-icon">
            <ShieldCheck size={18} />
          </div>
          <div>
            <b>100% Secure Checkout</b>
            <span>UPI, Cards &amp; Cash on Delivery</span>
          </div>
        </div>
        <div className="nb-trust-item">
          <div className="nb-trust-icon">
            <Sparkles size={18} />
          </div>
          <div>
            <b>320–440 GSM Quality</b>
            <span>Fade-resistant streetwear prints</span>
          </div>
        </div>
      </section>

      {/* 06 Most Bought Horizontal Slider */}
      <section className="nb-section">
        <div className="nb-section-head">
          <div>
            <h2>MOST BOUGHT</h2>
            <p>Our top-rated pieces loved across India</p>
          </div>
          <a
            href="#shop"
            className="nb-view-all"
            onClick={(e) => {
              e.preventDefault();
              openCatalog('All', undefined, true);
            }}
          >
            View all
          </a>
        </div>
        <div className="nb-hscroll">{live.map((p, idx) => renderProductCard(p, idx, false))}</div>
      </section>

      {/* 07 Offers For You */}
      <section className="nb-offers-wrap">
        <div className="nb-offers-inner">
          <div className="nb-section-head">
            <div>
              <h2>OFFERS FOR YOU</h2>
              <p>Curated deals on Drop 001 essentials</p>
            </div>
          </div>
          <div className="nb-offers-grid">
            <div className="nb-offer-card">
              <span className="nb-offer-tag">SHIPPING OFFER</span>
              <h3>Free Shipping Above ₹999</h3>
              <p>Automatically applied at checkout on all orders ₹999 and above.</p>
              <a
                href="#shop"
                onClick={(e) => {
                  e.preventDefault();
                  openCatalog('All', undefined, true);
                }}
              >
                Shop collection <ArrowRight size={14} />
              </a>
            </div>
            <div className="nb-offer-card">
              <span className="nb-offer-tag">WINTER FLEECE</span>
              <h3>Up to ₹500 OFF on 440 GSM Hoodies</h3>
              <p>Heavyweight structured drape at launch-drop pricing.</p>
              <a
                href="#shop"
                onClick={(e) => {
                  e.preventDefault();
                  openCatalog('Hoodies', undefined, true);
                }}
              >
                Shop hoodies <ArrowRight size={14} />
              </a>
            </div>
            <div className="nb-offer-card">
              <span className="nb-offer-tag">DROP 001</span>
              <h3>320 GSM Everyday Hoodies @ ₹1,999</h3>
              <p>Soft brushed interior made for all-day streetwear comfort.</p>
              <a
                href="#shop"
                onClick={(e) => {
                  e.preventDefault();
                  openCatalog('All', undefined, true);
                }}
              >
                Explore now <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 08 Shop By Category (Dynamic from Admin/Supabase) */}
      <section className="nb-section" id="collections">
        <div className="nb-section-head">
          <div>
            <h2>SHOP BY CATEGORY</h2>
            <p>Pick your silhouette from our active categories</p>
          </div>
        </div>
        <div className="nb-cat-grid">
          {categoryItems.map((cat) => (
            <a
              key={cat.id}
              href="#shop"
              className="nb-cat-card"
              onClick={(e) => {
                e.preventDefault();
                openCatalog(cat.name, undefined, true);
              }}
            >
              <div className="nb-cat-img">
                <img src={cat.image || ''} alt={cat.name} />
              </div>
              <div className="nb-cat-title">{cat.name}</div>
            </a>
          ))}
        </div>
      </section>

      {/* 09 Match The Mood */}
      <section className="nb-section">
        <div className="nb-section-head">
          <div>
            <h2>MATCH THE MOOD</h2>
            <p>Find the drop tailored to your rotation</p>
          </div>
        </div>
        <div className="nb-mood-grid">
          {MOOD_CARDS.map((card) => (
            <a
              key={card.title}
              href="#shop"
              className="nb-mood-card"
              style={{ background: card.bg, color: card.fg }}
              onClick={(e) => {
                e.preventDefault();
                openCatalog(card.filter, undefined, true);
              }}
            >
              <div className="nb-mood-media">
                <img src={card.img} alt={card.title} />
              </div>
              <div className="nb-mood-foot">
                <b>{card.title}</b>
                <span>{card.cta}</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 10 Loved By Customers & Social Proof */}
      <section className="nb-section" id="story">
        <div className="nb-stats-bar">
          <div>
            <strong>10,000+</strong>
            <span>Happy Streetwear Customers</span>
          </div>
          <div>
            <strong>4.9 ★</strong>
            <span>Average Drop Rating</span>
          </div>
          <div>
            <strong>48 Hours</strong>
            <span>Pan-India Express Dispatch</span>
          </div>
        </div>
        <div className="nb-section-head">
          <div>
            <h2>LOVED BY CUSTOMERS</h2>
            <p>Worn. Tested. Trusted across India.</p>
          </div>
        </div>
        <div className="nb-reviews-grid">
          <div className="nb-review-card">
            <div className="nb-review-stars">★★★★★</div>
            <p>
              &ldquo;The 440 GSM hoodie feels insanely heavyweight and structured. Doesn&apos;t lose
              shape even after multiple washes.&rdquo;
            </p>
            <small>Rohan K. · Verified Buyer · Mumbai</small>
          </div>
          <div className="nb-review-card">
            <div className="nb-review-stars">★★★★★</div>
            <p>
              &ldquo;Super clean oversized drape and the print sharpness is next level. Delivered in
              3 days to Bengaluru.&rdquo;
            </p>
            <small>Ananya M. · Verified Buyer · Bengaluru</small>
          </div>
          <div className="nb-review-card">
            <div className="nb-review-stars">★★★★★</div>
            <p>
              &ldquo;Finally an Indian streetwear label that nails GSM quality without crazy
              pricing. Bought both the black and white hoodies.&rdquo;
            </p>
            <small>Kabir S. · Verified Buyer · Delhi</small>
          </div>
        </div>
      </section>
        </div>
      ) : (
        <div key={`catalog-${viewKey}`} className="nb-view-zoom">
          <div className="nb-catalog-bar">
            <button type="button" className="nb-back-btn" onClick={openHome}>
              <ArrowLeft size={15} /> Back to Home
            </button>
            <span className="eyebrow" style={{ margin: 0 }}>
              {search.trim() ? `SEARCH: "${search.trim()}"` : `COLLECTION / ${filter.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* 11 Tabbed Product Grid */}
      <section
        key={viewMode === 'catalog' ? `shop-${viewKey}` : 'shop-home'}
        className={viewMode === 'catalog' ? 'nb-section nb-view-zoom' : 'nb-section'}
        id="shop"
      >
        <div className="nb-section-head">
          <div>
            <h2>ALL PRODUCTS ({shown.length})</h2>
            <p>
              {search.trim()
                ? `Showing results for "${search.trim()}"`
                : 'Explore the full Fasionik Drop 001 catalog'}
            </p>
          </div>
          {search.trim() && (
            <button
              type="button"
              className="nb-view-all"
              style={{ border: 0, background: 'none', padding: 0 }}
              onClick={() => setSearch('')}
            >
              Clear search
            </button>
          )}
        </div>

        <div className="nb-filter-bar">
          <div className="nb-tabs">
            {categories.map((c) => (
              <button
                key={c}
                className={filter === c ? 'nb-tab active' : 'nb-tab'}
                onClick={() => setFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="nb-controls">
            <select
              aria-label="Filter by size"
              className="nb-select"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
            >
              <option value="All">Size: All</option>
              <option value="S">Size: S</option>
              <option value="M">Size: M</option>
              <option value="L">Size: L</option>
              <option value="XL">Size: XL</option>
              <option value="XXL">Size: XXL</option>
            </select>
            <select
              aria-label="Sort products"
              className="nb-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'newest' | 'price-asc')}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Sort: Price Low to High</option>
            </select>
          </div>
        </div>

        <div className="nb-grid">{shown.map((p, idx) => renderProductCard(p, idx, true))}</div>
        {!shown.length && (
          <div style={{ textAlign: 'center', padding: 40, color: '#666875' }}>
            <p style={{ margin: '0 0 14px' }}>
              No pieces match {search.trim() ? `"${search.trim()}"` : 'this filter'}.
            </p>
            <button
              type="button"
              className="nb-btn-navy"
              onClick={() => {
                setFilter('All');
                setSizeFilter('All');
                setSearch('');
              }}
            >
              Reset filters &amp; search
            </button>
          </div>
        )}
      </section>

      {/* 12 Navy Footer (#242F66) */}
      <footer className="nb-footer">
        <div className="nb-footer-grid">
          <div className="nb-footer-col">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="footer-logo" />
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', lineHeight: 1.6, margin: '8px 0 0' }}>
              Contemporary editorial streetwear. Not made to blend in. Crafted in India.
            </p>
          </div>
          <div className="nb-footer-col">
            <h4>Categories</h4>
            {categoryItems.map((c) => (
              <a
                key={c.id}
                href="#shop"
                onClick={() => {
                  setFilter(c.name);
                  setSizeFilter('All');
                }}
              >
                {c.name}
              </a>
            ))}
          </div>
          <div className="nb-footer-col">
            <h4>Need Help</h4>
            <button type="button" onClick={() => setInfoModal('size')}>
              Size Guide
            </button>
            <button type="button" onClick={() => setInfoModal('returns')}>
              Shipping &amp; Returns
            </button>
            <a href="mailto:support@fasionik.com">support@fasionik.com</a>
          </div>
          <div className="nb-footer-col">
            <h4>Company</h4>
            <a href="#story">Our Story</a>
            <button type="button" onClick={() => setInfoModal('privacy')}>
              Privacy Policy
            </button>
            <button type="button" onClick={() => setInfoModal('terms')}>
              Terms &amp; Conditions
            </button>
          </div>
        </div>
        <div className="nb-footer-bottom">
          <span>© {new Date().getFullYear()} FASIONIK®. All Rights Reserved.</span>
          <span>100% Secure Payments · UPI / Cards / COD</span>
        </div>
      </footer>

      <a href="#top" className="nb-scroll-top" aria-label="Scroll to top">
        <ArrowUp size={18} />
      </a>

      {infoModal && (
        <div className="modal-backdrop" onClick={() => setInfoModal(null)}>
          <div className="auth-card" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setInfoModal(null)}>
              <X size={16} />
            </button>
            {infoModal === 'size' && (
              <>
                <p className="eyebrow">FASIONIK FIT GUIDE</p>
                <h2>Oversized Streetwear Sizing</h2>
                <p className="auth-sub">
                  Our hoodies and tees are cut with a relaxed drop-shoulder fit. Take your usual
                  size for an oversized drape, or size down one for a closer fit.
                </p>
                <div className="size-chart-box">
                  <table>
                    <thead>
                      <tr>
                        <th>Size</th>
                        <th>Chest (in)</th>
                        <th>Length (in)</th>
                        <th>Shoulder (in)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>S</td><td>42</td><td>27.5</td><td>20.5</td></tr>
                      <tr><td>M</td><td>44</td><td>28.5</td><td>21.5</td></tr>
                      <tr><td>L</td><td>46</td><td>29.5</td><td>22.5</td></tr>
                      <tr><td>XL</td><td>48</td><td>30.5</td><td>23.5</td></tr>
                      <tr><td>XXL</td><td>50</td><td>31.5</td><td>24.5</td></tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {infoModal === 'returns' && (
              <>
                <p className="eyebrow">SHIPPING &amp; RETURNS</p>
                <h2>Fast dispatch. Easy returns.</h2>
                <p className="auth-sub">
                  <strong>Shipping:</strong> Orders dispatch within 48 hours. Free shipping across
                  India on orders above ₹999 (flat ₹149 below ₹999).
                </p>
                <p className="auth-sub">
                  <strong>7-Day Returns &amp; Exchanges:</strong> Unworn items with tags intact can
                  be exchanged or returned within 7 days of delivery. Email{' '}
                  <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline' }}>
                    support@fasionik.com
                  </a>{' '}
                  with your order ID.
                </p>
              </>
            )}
            {infoModal === 'privacy' && (
              <>
                <p className="eyebrow">LEGAL</p>
                <h2>Privacy Policy</h2>
                <p className="auth-sub">
                  Fasionik collects only the contact and shipping details needed to process your
                  orders and account sessions. We never sell customer data to third parties. Contact{' '}
                  <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline' }}>
                    support@fasionik.com
                  </a>{' '}
                  for data requests.
                </p>
              </>
            )}
            {infoModal === 'terms' && (
              <>
                <p className="eyebrow">LEGAL</p>
                <h2>Terms &amp; Conditions</h2>
                <p className="auth-sub">
                  All designs, graphics, and product media are property of Fasionik Studio. Orders
                  are subject to stock availability and dispatch confirmation.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <div className="auth-card" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setAuthModal(false)}>
              <X size={16} />
            </button>
            <p className="eyebrow">FASIONIK ACCOUNT</p>
            <h2>{authMode === 'login' ? 'Welcome back.' : 'Join Fasionik.'}</h2>
            <p className="auth-sub">
              {authMode === 'login'
                ? 'Sign in to your Fasionik account.'
                : 'Create a customer account for faster checkout.'}
            </p>
            <div className="auth-switch">
              <button
                type="button"
                className={authMode === 'login' ? 'active' : ''}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                className={authMode === 'signup' ? 'active' : ''}
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}
              >
                Sign up
              </button>
            </div>
            <form className="auth-form" onSubmit={handleAuth}>
              {authMode === 'signup' && (
                <label>
                  Name
                  <input
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Your name"
                  />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Min 6 characters"
                />
              </label>
              {authError && <p className="auth-error">{authError}</p>}
              <button className="button button-dark" type="submit" disabled={authLoading}>
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

      {checkoutOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setCheckoutOpen(false);
            setConfirmedOrder(null);
          }}
        >
          <div className="auth-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="close"
              onClick={() => {
                setCheckoutOpen(false);
                setConfirmedOrder(null);
              }}
            >
              <X size={16} />
            </button>

            {confirmedOrder ? (
              <>
                <p className="eyebrow">ORDER CONFIRMED</p>
                <h2>Thank you!</h2>
                <p className="auth-sub">
                  Your order <strong>{confirmedOrder.id}</strong> has been placed and inventory has
                  been reserved.
                </p>
                <div className="size-chart-box">
                  {confirmedOrder.items.map((it, idx) => (
                    <div key={idx} style={{ fontSize: 12, padding: '4px 0' }}>
                      {it.qty}× {it.name} ({it.size})
                    </div>
                  ))}
                  <div
                    style={{
                      borderTop: '1px solid #eee',
                      marginTop: 8,
                      paddingTop: 8,
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    Total: {money(confirmedOrder.total)}
                  </div>
                </div>
                <button
                  type="button"
                  className="button button-dark"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setCheckoutOpen(false);
                    setConfirmedOrder(null);
                  }}
                >
                  Continue shopping
                </button>
              </>
            ) : (
              <>
                <p className="eyebrow">EXPRESS GUEST CHECKOUT</p>
                <h2>Complete order.</h2>
                <p className="auth-sub">
                  Subtotal {money(subtotal)} +{' '}
                  {shippingFee === 0 ? 'Free shipping' : `${money(shippingFee)} shipping`} ={' '}
                  <strong>{money(subtotal + shippingFee)}</strong>
                </p>
                <form className="auth-form" onSubmit={handleCheckout}>
                  <label>
                    Full name
                    <input
                      required
                      value={coName}
                      onChange={(e) => setCoName(e.target.value)}
                      placeholder="Aarav Sharma"
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      required
                      value={coEmail}
                      onChange={(e) => setCoEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      required
                      value={coPhone}
                      onChange={(e) => setCoPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                    />
                  </label>
                  <label>
                    Shipping address
                    <input
                      required
                      value={coAddress}
                      onChange={(e) => setCoAddress(e.target.value)}
                      placeholder="House/Flat, Street, City, PIN"
                    />
                  </label>
                  <label>
                    Payment method
                    <select value={coPayment} onChange={(e) => setCoPayment(e.target.value)}>
                      <option value="UPI / QR">UPI / QR</option>
                      <option value="Credit / Debit Card">Credit / Debit Card</option>
                      <option value="Cash on Delivery">Cash on Delivery</option>
                    </select>
                  </label>
                  {coError && <p className="auth-error">{coError}</p>}
                  <button className="button button-dark" type="submit" disabled={coLoading}>
                    {coLoading
                      ? 'Placing order...'
                      : `Place order (${money(subtotal + shippingFee)})`}
                    <ArrowRight size={16} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {drawer && (
        <div className="drawer-backdrop" onClick={() => setDrawer(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>
                Your Bag <span>({count})</span>
              </h2>
              <button className="icon-btn" onClick={() => setDrawer(false)}>
                <X />
              </button>
            </div>
            {cart.length ? (
              <>
                <div className="cart-lines">
                  {cart.map((line, i) => {
                    const p = products.find((x) => x.id === line.id);
                    if (!p) return null;
                    return (
                      <div className="cart-line" key={`${line.id}-${line.size}-${line.color}-${i}`}>
                        <img src={p.images[0] || ''} alt="" />
                        <div>
                          <b>{p.name}</b>
                          <small>
                            Size: {line.size} · {line.color}
                          </small>
                          <div className="qty-row">
                            <button
                              type="button"
                              onClick={() =>
                                updateCart(
                                  line.qty > 1
                                    ? cart.map((c, j) => (j === i ? { ...c, qty: c.qty - 1 } : c))
                                    : cart.filter((_, j) => j !== i)
                                )
                              }
                            >
                              -
                            </button>
                            <span>{line.qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCart(
                                  cart.map((c, j) => (j === i ? { ...c, qty: c.qty + 1 } : c))
                                )
                              }
                            >
                              +
                            </button>
                          </div>
                          <strong>{money(p.price * line.qty)}</strong>
                        </div>
                        <button onClick={() => updateCart(cart.filter((_, j) => i !== j))}>
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-bottom">
                  <div>
                    <span>Subtotal</span>
                    <b>{money(subtotal)}</b>
                  </div>
                  <div className="shipping-line">
                    <span>Shipping</span>
                    <span>{shippingFee === 0 ? 'Free' : money(shippingFee)}</span>
                  </div>
                  <small>
                    {subtotal >= 999
                      ? 'You unlocked free shipping!'
                      : `Add ${money(999 - subtotal)} more for free shipping.`}
                  </small>
                  <button
                    className="button button-dark"
                    onClick={() => {
                      setDrawer(false);
                      setConfirmedOrder(null);
                      setCoError('');
                      setCheckoutOpen(true);
                    }}
                  >
                    Proceed to checkout <ArrowRight size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={34} />
                <h3>Your bag is empty.</h3>
                <p>Explore our heavyweight drops and add your favourites.</p>
                <button className="button button-dark" onClick={() => setDrawer(false)}>
                  Continue shopping
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </main>
  );
}
