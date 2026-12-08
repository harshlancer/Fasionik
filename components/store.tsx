'use client';

import { useEffect, useMemo, useState } from 'react';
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
import type { Product } from '@/lib/products';
import { starterProducts } from '@/lib/products';

type CustomerUser = { id: string; name: string; email: string; role: 'customer' | 'admin' };

const money = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

export default function Store() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<{ id: string; qty: number; size: string }[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [infoModal, setInfoModal] = useState<'size' | 'returns' | null>(null);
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

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  useEffect(() => {
    (async () => {
      try {
        const [prodRes, meRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/auth/me', { cache: 'no-store' }),
        ]);
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data.products)) setProducts(data.products);
        }
        if (meRes.ok) {
          const me = await meRes.json();
          if (me.user?.role === 'customer') setUser(me.user);
        }
      } catch {
        // Keep starterProducts fallback on transient network error
      }
    })();
  }, []);

  const live = products.filter((p) => p.status === 'active');
  const categories = ['All', ...Array.from(new Set(live.map((p) => p.category)))];
  const shown = useMemo(
    () =>
      live.filter(
        (p) =>
          (filter === 'All' || p.category === filter) &&
          `${p.name} ${p.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase())
      ),
    [live, filter, search]
  );

  const add = (p: Product, size: string) => {
    if (p.stock <= 0) {
      notify('This item is currently out of stock');
      return;
    }
    setCart((c) => {
      const old = c.find((x) => x.id === p.id && x.size === size);
      return old
        ? c.map((x) => (x === old ? { ...x, qty: x.qty + 1 } : x))
        : [...c, { id: p.id, qty: 1, size }];
    });
    notify('Added to your bag');
  };

  const count = cart.reduce((a, b) => a + b.qty, 0);
  const total = cart.reduce(
    (a, b) => a + (products.find((p) => p.id === b.id)?.price || 0) * b.qty,
    0
  );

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

  return (
    <main>
      <div className="announcement">
        A little different. A lot more you. <span>FREE SHIPPING OVER ₹2,499 · DROP 001 LIVE</span>
      </div>
      <header className="header">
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
          <a href="#shop">Shop all</a>
          <a href="#story">Our frequency</a>
          <a href="#newsletter">Updates</a>
        </nav>
        <div className="header-actions">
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

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">INDEPENDENT UNIFORM · DROP 001</p>
          <h1>
            FIND YOUR
            <br />
            <em>own frequency.</em>
          </h1>
          <p className="hero-desc">
            Streetwear for the side quests, the late nights and the people who never quite fit one
            category.
          </p>
          <a className="button button-dark" href="#shop">
            Explore the drop <ArrowDownRight size={17} />
          </a>
          <div className="hero-foot">
            <span>01 / 08 — THE CURRENT ROTATION</span>
            <span>DESIGNED IN INDIA · SHIPPED WORLDWIDE</span>
          </div>
        </div>
        <div className="hero-image">
          <div className="image-note">
            NOT HERE TO FIT IN
            <br />
            HERE TO FEEL RIGHT.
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
          LESS NOISE ✳ MORE PERSONALITY ✳ WEAR WHAT FEELS LIKE YOU ✳ LESS NOISE ✳ MORE PERSONALITY
          ✳
        </div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-top">
          <div>
            <p className="eyebrow">THE CURRENT ROTATION</p>
            <h2>
              Fresh off
              <br />
              <em>the feed.</em>
            </h2>
          </div>
          <p className="section-note">
            Small-batch energy. Big main-character potential.
            <br />
            Find the piece that feels like yours.
          </p>
        </div>

        <div className="shop-tools">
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
          <label className="search">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find your thing"
            />
          </label>
        </div>

        <div className="product-grid">
          {shown.map((p, i) => (
            <article className="product-card" key={p.id}>
              <button
                className="product-image"
                onClick={() => {
                  setSelected(p);
                  setActiveImage(0);
                }}
              >
                <img className="primary-img" src={p.images[0] || ''} alt={p.name} />
                {p.images[1] && (
                  <img className="secondary-img" src={p.images[1]} alt={`${p.name} alternate`} />
                )}
                <span className="product-index">0{i + 1}</span>
                {p.images.length > 1 && (
                  <span className="photo-count">{p.images.length} PHOTOS</span>
                )}
                <span className="quick-add">
                  Quick view <ArrowRight size={14} />
                </span>
                {p.stock <= 0 ? (
                  <span className="pill sold-out">SOLD OUT</span>
                ) : (
                  p.featured && <span className="pill">COMMUNITY FAVE</span>
                )}
              </button>
              <div className="product-meta">
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {p.category} · {p.colors[0]}
                  </p>
                </div>
                <strong>{money(p.price)}</strong>
              </div>
            </article>
          ))}
        </div>
        {!shown.length && <p className="empty">No pieces found. Try another search.</p>}
      </section>

      <section className="manifesto" id="story">
        <div className="manifesto-img"></div>
        <div className="manifesto-copy">
          <p className="eyebrow">A NOTE FROM THE OTHER SIDE</p>
          <h2>
            Not a trend.
            <br />
            <em>Your thing.</em>
          </h2>
          <p>
            We make room for all the versions of you. The anime-at-2am version. The
            clean-fit-on-Friday version. The headphones-in, world-out version. No boxes, no dress
            code.
          </p>
          <a href="#shop" className="text-link">
            Find your frequency <ArrowRight size={16} />
          </a>
          <span className="scribble">
            stay strange
            <br />
            stay soft.
          </span>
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

      <footer>
        <a className="wordmark" href="#top">
          FASIONIK<i>®</i>
        </a>
        <p>Independent streetwear. Bold by nature.</p>
        <div>
          <a href="#shop">Shop</a>
          <a href="#story">About</a>
          <button type="button" className="footer-link" onClick={() => setInfoModal('size')}>
            Size guide
          </button>
          <button type="button" className="footer-link" onClick={() => setInfoModal('returns')}>
            Shipping &amp; returns
          </button>
          <a href="mailto:support@fasionik.com">support@fasionik.com</a>
          <a href="#top" aria-label="Instagram">
            <Instagram size={16} />
          </a>
        </div>
        <small>© 2026 FASIONIK STUDIO. ALL RIGHTS RESERVED.</small>
      </footer>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="quick-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>
              <X />
            </button>
            <div className="quick-gallery">
              <div className="quick-main">
                <img
                  src={selected.images[activeImage] || selected.images[0] || ''}
                  alt={selected.name}
                />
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
                      <img src={img} alt="" />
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
                      add(selected, s);
                      setSelected(null);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <small>
                {selected.stock <= 0
                  ? 'This piece is currently sold out.'
                  : 'Dispatches within 48h · 7-day easy exchanges & returns.'}
              </small>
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
            {infoModal === 'size' ? (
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
            ) : (
              <>
                <p className="eyebrow">SHIPPING &amp; RETURNS</p>
                <h2>Fast dispatch. Easy returns.</h2>
                <p className="auth-sub">
                  <strong>Shipping:</strong> Orders dispatch within 48 hours. Free shipping across
                  India on orders over ₹2,499 (flat ₹149 below ₹2,499).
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
                      <div className="cart-line" key={i}>
                        <img src={p.images[0] || ''} alt="" />
                        <div>
                          <b>{p.name}</b>
                          <small>
                            Size: {line.size} · Qty: {line.qty}
                          </small>
                          <strong>{money(p.price * line.qty)}</strong>
                        </div>
                        <button onClick={() => setCart((c) => c.filter((_, j) => i !== j))}>
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-bottom">
                  <div>
                    <span>Subtotal</span>
                    <b>{money(total)}</b>
                  </div>
                  <small>Shipping and taxes calculated at checkout.</small>
                  <button
                    className="button button-dark"
                    onClick={() =>
                      notify('Checkout is a demo. Connect a payment provider to accept orders.')
                    }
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
