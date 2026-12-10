'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Menu,
  Search,
  ShoppingBag,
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

const COLOR_HEX: Record<string, string> = {
  'Washed black': '#242424',
  Bone: '#e8e2d5',
  Charcoal: '#3a3b3c',
  Ash: '#b8b8b2',
  'Faded black': '#2d2d2d',
  Cloud: '#edece8',
  Natural: '#ded7c5',
  'Pitch black': '#111111',
  'Olive drab': '#4e543f',
  'Jet black': '#141414',
  Lime: '#c8ff00',
  Obsidian: '#18191c',
  Slate: '#596069',
  'Washed ash': '#999790',
  Black: '#191919',
};

export default function Store() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [categoryItems, setCategoryItems] = useState<CategoryItem[]>(starterCategories);
  const [adStrip, setAdStrip] = useState<AdStripConfig>(DEFAULT_AD_STRIP);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [showSizeChart, setShowSizeChart] = useState(false);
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
        // Keep starterProducts fallback on transient network error
      }
    })();
  }, []);

  const live = products.filter((p) => p.status === 'active');
  const categories = useMemo(() => {
    const seen = new Set<string>(['all']);
    const list = ['All'];
    for (const p of live) {
      const key = p.category.trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push(p.category.trim());
      }
    }
    return list;
  }, [live]);

  const matchesCategory = (p: Product, activeFilter: string) => {
    if (activeFilter === 'All') return true;
    const f = activeFilter.trim().toLowerCase();
    const cat = p.category.trim().toLowerCase();
    if (cat === f) return true;
    const haystack = `${cat} ${p.name.toLowerCase()} ${p.tags.join(' ').toLowerCase()}`;
    if (f === 'hoodies' || f === 'hoodie') return haystack.includes('hoodie');
    if (f === 'graphic tees') return haystack.includes('tee') || haystack.includes('t-shirt');
    if (f === 'long sleeves') return haystack.includes('long sleeve');
    if (f === 'accessories') return haystack.includes('accessor') || haystack.includes('tote') || haystack.includes('cap');
    return false;
  };

  const [sizeFilter, setSizeFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc'>('featured');
  const shown = useMemo(() => {
    const filtered = live.filter(
      (p) =>
        matchesCategory(p, filter) &&
        (sizeFilter === 'All' || p.sizes.includes(sizeFilter)) &&
        `${p.name} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase())
    );
    if (sortBy === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price);
    if (sortBy === 'newest') return [...filtered].reverse();
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [live, filter, sizeFilter, sortBy, search]);

  const add = (p: Product, size: string, color?: string) => {
    if (p.stock <= 0) {
      notify('This item is currently out of stock');
      return;
    }
    const chosenColor = color || p.colors[0] || 'Default';
    const old = cart.find((x) => x.id === p.id && x.size === size && x.color === chosenColor);
    const next = old
      ? cart.map((x) => (x === old ? { ...x, qty: x.qty + 1 } : x))
      : [...cart, { id: p.id, qty: 1, size, color: chosenColor }];
    updateCart(next);
    notify(`Added ${p.name} (${size}) to bag`);
  };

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
          ? { name: authName, email: authEmail, password: authPassword, role: 'customer' }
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
        const Rzp = (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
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
          theme: { color: '#101010' },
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
      <div className="announcement">
        NEW DROP 001 IS HERE <span>· FREE SHIPPING ABOVE ₹999</span>
      </div>
      <header className="header sticky-header">
        <button
          className="icon-btn mobile-only"
          onClick={() => setMobileNav(!mobileNav)}
          aria-label="Menu"
        >
          <Menu />
        </button>
        <a className="wordmark" href="#top" aria-label="FASIONIK Home">
          <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
        </a>
        <nav className={mobileNav ? 'nav open' : 'nav'}>
          <a href="#shop" onClick={() => { setFilter('All'); setMobileNav(false); }}>
            New Drop
          </a>
          <a href="#shop" onClick={() => setMobileNav(false)}>
            Shop
          </a>
          <a href="#collections" onClick={() => setMobileNav(false)}>
            Collections
          </a>
          <a href="#story" onClick={() => setMobileNav(false)}>
            Our Story
          </a>
        </nav>
        <div className="header-actions">
          <button
            className="bag-btn"
            aria-label="Search products"
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search size={16} /> <span className="desktop-label">Search</span>
          </button>
          {user ? (
            <button className="admin-link" onClick={handleLogout} title="Click to sign out">
              {user.name} (Sign out)
            </button>
          ) : (
            <button
              className="bag-btn"
              onClick={() => {
                setAuthError('');
                setAuthModal(true);
              }}
            >
              <User size={16} /> <span>Account</span>
            </button>
          )}
          <button className="bag-btn" onClick={() => setDrawer(true)}>
            <ShoppingBag size={17} /> <span>Bag ({count})</span>
          </button>
        </div>
      </header>

      {searchOpen && (
        <div className="search-overlay">
          <div className="search-overlay-inner">
            <Search size={18} />
            <input
              autoFocus
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (typeof window !== 'undefined' && window.location.hash !== '#shop') {
                  document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              placeholder="Search tees, hoodies, cargos, accessories..."
            />
            <button
              type="button"
              className="icon-btn"
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">FASIONIK / DROP 001</p>
          <h1>
            NOT MADE TO
            <br />
            <em>blend in.</em>
          </h1>
          <p className="hero-desc">
            Wear what feels like you. Contemporary editorial streetwear crafted for India and ready
            for everywhere.
          </p>
          <div className="hero-ctas">
            <a className="button button-dark" href="#shop" onClick={() => setFilter('All')}>
              Shop the drop <ArrowDownRight size={17} />
            </a>
            <a
              className="button button-outline"
              href="#collections"
            >
              Explore collections <ArrowRight size={16} />
            </a>
          </div>
          <div className="hero-foot">
            <span>01 / {String(live.length).padStart(2, '0')} — THE CURRENT ROTATION</span>
            <span>INDIA FIRST · GLOBAL READY</span>
          </div>
        </div>
        <div className="hero-image">
          <div className="image-note">
            NOT MADE TO BLEND IN.
            <br />
            YOUR STYLE. YOUR RULES.
          </div>
        </div>
        <div className="hero-stamp">
          FK
          <br />
          001
        </div>
      </section>

      <section className="ticker">
        <div>
          NOT MADE TO BLEND IN ✳ NEW DROP 001 LIVE ✳ FREE SHIPPING ABOVE ₹999 ✳ WEAR WHAT FEELS LIKE
          YOU ✳ NOT MADE TO BLEND IN ✳
        </div>
      </section>

      <section className="categories-section" id="collections">
        <div className="cat-head">
          <p className="eyebrow">04 / SHOP BY CATEGORY</p>
          <h2>Explore the uniform.</h2>
        </div>
        <div className="cat-grid">
          {categoryItems.map((cat) => (
            <a
              key={cat.id}
              href="#shop"
              className="cat-card"
              onClick={() => {
                setFilter(cat.name);
                setSizeFilter('All');
                setSearch('');
              }}
            >
              <img src={cat.image || ''} alt={cat.name} />
              <div className="cat-label">
                <span>{cat.name.toUpperCase()}</span>
                <ArrowRight size={15} />
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-top">
          <div>
            <p className="eyebrow">05 / FEATURED PRODUCTS ({shown.length} PIECES)</p>
            <h2>
              Fresh off
              <br />
              <em>the feed.</em>
            </h2>
          </div>
          <p className="section-note">
            Small-batch energy. Big main-character potential.
            <br />
            Hover any piece to quick-add your size or click for full details.
          </p>
        </div>

        <div className="shop-tools sticky-tools">
          <div className="filters">
            {categories.map((c) => (
              <button
                key={c}
                className={filter === c ? 'filter active' : 'filter'}
                onClick={() => setFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="tool-right">
            <div className="size-filter-pills">
              {['All', 'S', 'M', 'L', 'XL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={sizeFilter === sz ? 'active' : ''}
                  onClick={() => setSizeFilter(sz)}
                >
                  {sz === 'All' ? 'All sizes' : sz}
                </button>
              ))}
            </div>
            <select
              aria-label="Sort products"
              className="sort-select"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'newest' | 'price-asc')
              }
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Sort: Price low to high</option>
            </select>
            <label className="search">
              <Search size={15} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find your thing"
              />
            </label>
          </div>
        </div>

        <div className="product-grid">
          {shown.map((p, i) => (
            <article className="product-card" key={p.id}>
              <div className="product-image-wrap">
                <Link href={`/product/${p.slug}`} className="product-image">
                  {isVideoUrl(p.images[0] || '') ? (
                    <video
                      className="primary-img"
                      src={p.images[0]}
                      autoPlay
                      muted
                      loop
                      playsInline
                    />
                  ) : (
                    <img className="primary-img" src={p.images[0] || ''} alt={p.name} />
                  )}
                  {p.images[1] &&
                    (isVideoUrl(p.images[1]) ? (
                      <video
                        className="secondary-img"
                        src={p.images[1]}
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                    ) : (
                      <img className="secondary-img" src={p.images[1]} alt={`${p.name} alternate`} />
                    ))}
                  <span className="product-index">0{i + 1}</span>
                  {p.images.length > 1 && (
                    <span className="photo-count">
                      {p.images.some(isVideoUrl) ? `${p.images.length} MEDIA · VIDEO` : `${p.images.length} PHOTOS`}
                    </span>
                  )}
                  {p.stock <= 0 ? (
                    <span className="pill sold-out">SOLD OUT</span>
                  ) : (
                    p.featured && <span className="pill">NEW DROP</span>
                  )}
                </Link>

                <div className="card-quick-bar">
                  <div className="card-sizes">
                    {p.sizes.slice(0, 4).map((s) => (
                      <button
                        type="button"
                        key={s}
                        disabled={p.stock <= 0}
                        onClick={() => add(p, s)}
                        title={`Quick add ${s}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="card-qv-btn"
                    onClick={() => {
                      setSelected(p);
                      setSelectedColor(p.colors[0] || 'Default');
                      setActiveImage(0);
                      setShowSizeChart(false);
                    }}
                  >
                    Quick view
                  </button>
                </div>
              </div>

              <div className="product-meta">
                <div>
                  <Link href={`/product/${p.slug}`}>
                    <h3>{p.name}</h3>
                  </Link>
                  <div className="swatch-row">
                    {p.colors.map((c) => (
                      <span
                        key={c}
                        className="swatch-dot"
                        style={{ backgroundColor: COLOR_HEX[c] || '#333' }}
                        title={c}
                      />
                    ))}
                    <p>{p.category}</p>
                  </div>
                </div>
                <div className="meta-price">
                  <strong>{money(p.price)}</strong>
                  {p.compareAt && p.compareAt > p.price && (
                    <span className="compare-price">{money(p.compareAt)}</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        {!shown.length && <p className="empty">No pieces found. Try another search.</p>}
      </section>

      <section className="manifesto" id="story">
        <div className="manifesto-img"></div>
        <div className="manifesto-copy">
          <p className="eyebrow">06 / BRAND MANIFESTO</p>
          <h2>
            YOUR STYLE.
            <br />
            <em>Your rules.</em>
          </h2>
          <p>
            We don&apos;t make clothes to help you fit in. We make pieces that let you show up as
            yourself — heavyweight fabrics, expressive silhouettes, and zero dress code.
          </p>
          <a href="#shop" className="text-link">
            Shop the drop <ArrowRight size={16} />
          </a>
          <span className="scribble">
            not made
            <br />
            to blend in.
          </span>
        </div>
      </section>

      <section className="trust-strip">
        <div>
          <span className="eyebrow">01 · RELIABLE DELIVERY</span>
          <b>Dispatches within 48h</b>
          <p>Free shipping across India on orders above ₹999.</p>
        </div>
        <div>
          <span className="eyebrow">02 · EASY RETURNS</span>
          <b>7-day exchanges &amp; returns</b>
          <p>Simple, transparent returns on unworn pieces.</p>
        </div>
        <div>
          <span className="eyebrow">03 · SECURE CHECKOUT</span>
          <b>UPI, Cards &amp; COD</b>
          <p>Distraction-free checkout with full payable clarity.</p>
        </div>
        <div>
          <span className="eyebrow">04 · CUSTOMER SUPPORT</span>
          <b>support@fasionik.com</b>
          <p>Real support from our studio team when you need it.</p>
        </div>
      </section>

      <section className="newsletter" id="newsletter">
        <p className="eyebrow">THE OCCASIONAL GOOD EMAIL</p>
        <h2>
          Stay in the <em>loop.</em>
        </h2>
        <p>New drops, little stories, no inbox chaos.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            notify('You’re on the list. See you soon!');
          }}
        >
          <input type="email" placeholder="Your email address" required />
          <button aria-label="Subscribe">
            <ArrowRight />
          </button>
        </form>
        <small>By subscribing, you agree to receive occasional updates.</small>
      </section>

      <footer className="footer-4col">
        <div className="footer-brand">
          <a className="wordmark" href="#top" aria-label="FASIONIK Home">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo footer-logo" />
          </a>
          <p>Independent streetwear. Not made to blend in.</p>
          <a className="social-pill" href="#top" aria-label="Instagram">
            <Instagram size={14} /> @fasionik.studio
          </a>
        </div>
        <div className="footer-col">
          <span className="eyebrow">SHOP</span>
          <a href="#shop" onClick={() => setFilter('All')}>All drops</a>
          <a href="#shop" onClick={() => setFilter('Graphic tees')}>Graphic tees</a>
          <a href="#shop" onClick={() => setFilter('Hoodies')}>Hoodies</a>
          <a href="#shop" onClick={() => setFilter('Bottoms')}>Bottoms</a>
        </div>
        <div className="footer-col">
          <span className="eyebrow">HELP</span>
          <a href="mailto:support@fasionik.com">support@fasionik.com</a>
          <button type="button" className="footer-link" onClick={() => setInfoModal('size')}>
            Size guide
          </button>
          <button type="button" className="footer-link" onClick={() => setInfoModal('returns')}>
            Shipping &amp; returns
          </button>
        </div>
        <div className="footer-col">
          <span className="eyebrow">LEGAL</span>
          <button type="button" className="footer-link" onClick={() => setInfoModal('privacy')}>
            Privacy policy
          </button>
          <button type="button" className="footer-link" onClick={() => setInfoModal('terms')}>
            Terms of service
          </button>
          <button type="button" className="footer-link" onClick={() => setInfoModal('returns')}>
            Refund policy
          </button>
        </div>
        <small className="footer-copy">
          © {new Date().getFullYear()} FASIONIK STUDIO. ALL RIGHTS RESERVED.
        </small>
      </footer>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="quick-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>
              <X />
            </button>
            <div className="quick-gallery">
              <div className="quick-main">
                {isVideoUrl(selected.images[activeImage] || selected.images[0] || '') ? (
                  <video
                    src={selected.images[activeImage] || selected.images[0] || ''}
                    controls
                    autoPlay
                    loop
                    playsInline
                  />
                ) : (
                  <img
                    src={selected.images[activeImage] || selected.images[0] || ''}
                    alt={selected.name}
                  />
                )}
                {selected.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-nav prev"
                      aria-label="Previous photo"
                      onClick={() =>
                        setActiveImage(
                          (activeImage - 1 + selected.images.length) % selected.images.length
                        )
                      }
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="gallery-nav next"
                      aria-label="Next photo"
                      onClick={() =>
                        setActiveImage((activeImage + 1) % selected.images.length)
                      }
                    >
                      <ChevronRight size={18} />
                    </button>
                    <span className="gallery-counter">
                      {activeImage + 1} / {selected.images.length}
                    </span>
                  </>
                )}
              </div>
              {selected.images.length > 1 && (
                <div className="quick-thumbs">
                  {selected.images.map((img, idx) => (
                    <button
                      type="button"
                      key={`${img}-${idx}`}
                      className={idx === activeImage ? 'active' : ''}
                      onClick={() => setActiveImage(idx)}
                    >
                      {isVideoUrl(img) ? <video src={img} muted playsInline /> : <img src={img} alt="" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="quick-info">
              <p className="eyebrow">{selected.category}</p>
              <h2>{selected.name}</h2>
              <div className="price-row">
                <strong>{money(selected.price)}</strong>
                {selected.compareAt && selected.compareAt > selected.price && (
                  <span className="compare-price">{money(selected.compareAt)}</span>
                )}
              </div>
              <p className="stock-badge">
                {selected.stock <= 0
                  ? 'Out of stock'
                  : selected.stock <= 5
                    ? `Only ${selected.stock} left in stock`
                    : `${selected.stock} in stock`}
              </p>
              <p>{selected.description}</p>
              <div className="color-pills" style={{ marginBottom: 12 }}>
                {selected.colors.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={selectedColor === c ? 'active' : ''}
                    onClick={() => setSelectedColor(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="size-head">
                <p className="eyebrow">SELECT SIZE</p>
                <button
                  type="button"
                  className="size-guide-btn"
                  onClick={() => setShowSizeChart((v) => !v)}
                >
                  {showSizeChart ? 'Hide size guide' : 'Size guide'}
                </button>
              </div>
              {showSizeChart && (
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
              )}
              <div className="size-row">
                {selected.sizes.map((s) => (
                  <button
                    key={s}
                    disabled={selected.stock <= 0}
                    onClick={() => {
                      add(selected, s, selectedColor);
                      setSelected(null);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="quick-footer-links">
                <small>Dispatches within 48h · 7-day easy returns.</small>
                <Link href={`/product/${selected.slug}`} className="size-guide-btn">
                  Full product page →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {infoModal && (
        <div className="modal-backdrop" onClick={() => setInfoModal(null)}>
          <div className="auth-card modal-auth" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setInfoModal(null)}>
              <X />
            </button>
            {infoModal === 'size' && (
              <>
                <p className="eyebrow">FASIONIK FIT GUIDE</p>
                <h2>Oversized Streetwear Sizing</h2>
                <p className="auth-sub">
                  Our tees and hoodies are cut with a relaxed drop-shoulder fit. Take your usual size
                  for an oversized drape, or size down one for a closer fit.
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
                  India on orders over ₹999 (flat ₹149 below ₹999).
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
                <h2>Terms of Service</h2>
                <p className="auth-sub">
                  All designs, graphics, and product photography are property of Fasionik Studio.
                  Orders are subject to stock availability and dispatch confirmation.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <div className="auth-card modal-auth" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setAuthModal(false)}>
              <X />
            </button>
            <p className="eyebrow">FASIONIK ACCOUNT</p>
            <h2>{authMode === 'login' ? 'Welcome back.' : 'Join Fasionik.'}</h2>
            <p className="auth-sub">
              {authMode === 'login'
                ? 'Sign in to your Fasionik account.'
                : 'Create an account for drops and updates.'}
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
                  minLength={4}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Min 4 characters"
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
          <div className="auth-card modal-auth" onClick={(e) => e.stopPropagation()}>
            <button
              className="close"
              onClick={() => {
                setCheckoutOpen(false);
                setConfirmedOrder(null);
              }}
            >
              <X />
            </button>

            {confirmedOrder ? (
              <>
                <p className="eyebrow">ORDER CONFIRMED</p>
                <h2>Thank you.</h2>
                <p className="auth-sub">
                  Your order <strong>{confirmedOrder.id}</strong> has been placed and inventory has
                  been reserved.
                </p>
                <div className="size-chart-box">
                  {confirmedOrder.items.map((it, idx) => (
                    <div key={idx} style={{ fontSize: 11, padding: '4px 0' }}>
                      {it.qty}× {it.name} ({it.size})
                    </div>
                  ))}
                  <div
                    style={{
                      borderTop: '1px solid #eee',
                      marginTop: 8,
                      paddingTop: 8,
                      fontWeight: 600,
                      fontSize: 12,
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
                  Back to store
                </button>
              </>
            ) : (
              <>
                <p className="eyebrow">GUEST CHECKOUT · NO ACCOUNT REQUIRED</p>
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
                    <select
                      value={coPayment}
                      onChange={(e) => setCoPayment(e.target.value)}
                      style={{ padding: 11, border: '1px solid #d5d1c8', background: '#fff' }}
                    >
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
                Your bag <span>({count})</span>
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
                    Continue to checkout <ArrowRight size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={34} />
                <h3>Your bag is taking a breather.</h3>
                <p>Find something that feels like you.</p>
                <button className="button button-dark" onClick={() => setDrawer(false)}>
                  Back to the good stuff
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
