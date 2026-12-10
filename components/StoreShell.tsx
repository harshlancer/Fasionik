'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { isVideoUrl, starterProducts, type Product } from '@/lib/products';
import { starterCategories, type CategoryItem } from '@/lib/categories';
import { DEFAULT_AD_STRIP, type AdStripConfig } from '@/lib/ad-strip';
import { DEFAULT_STOREFRONT_CMS, type StorefrontCmsConfig } from '@/lib/storefront';
import { money, readCart, writeCart, type CartLine } from '@/lib/cart';
import { readWishlist, toggleWishlistId } from '@/lib/wishlist';
import SearchOverlay from './SearchOverlay';

type CustomerUser = { id: string; name: string; email: string; role: 'customer' | 'admin' };

type MegaKey = 'shop' | 'men' | 'women' | 'oversized' | 'collections' | null;

const MEGA_CONFIG: Record<
  Exclude<MegaKey, null>,
  {
    columns: { title: string; links: { label: string; href: string }[] }[];
    promoTitle: string;
    promoSub: string;
    promoImg: string;
    promoHref: string;
  }
> = {
  shop: {
    columns: [
      {
        title: 'Categories',
        links: [
          { label: 'All Products', href: '/collections/all' },
          { label: 'Graphic Tees', href: '/collections/graphic-tees' },
          { label: 'Heavyweight Hoodies', href: '/collections/hoodies' },
          { label: 'Long Sleeves', href: '/collections/long-sleeves' },
          { label: 'Accessories', href: '/collections/accessories' },
        ],
      },
      {
        title: 'By Fit & Style',
        links: [
          { label: 'Oversized Fits', href: '/collections/oversized' },
          { label: 'Everyday Basics', href: '/collections/all?tag=minimal' },
          { label: 'New Arrivals', href: '/collections/new-arrivals' },
          { label: 'Sale & Markdowns', href: '/collections/sale' },
        ],
      },
      {
        title: 'Quick Links',
        links: [
          { label: 'FAQs', href: '/pages/faqs' },
          { label: 'Shipping Policy', href: '/pages/shipping' },
          { label: 'Returns & Exchanges', href: '/pages/returns' },
        ],
      },
    ],
    promoTitle: 'DROP 001 ROTATION',
    promoSub: '260–420 GSM combed cotton & French terry.',
    promoImg: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900',
    promoHref: '/collections/all',
  },
  men: {
    columns: [
      {
        title: 'Topwear',
        links: [
          { label: 'Oversized Graphic Tees', href: '/collections/graphic-tees' },
          { label: 'Heavyweight Hoodies', href: '/collections/hoodies' },
          { label: 'Relaxed Long Sleeves', href: '/collections/long-sleeves' },
        ],
      },
      {
        title: 'Curated Edits',
        links: [
          { label: 'Men Streetwear', href: '/collections/men' },
          { label: 'New Arrivals', href: '/collections/new-arrivals' },
          { label: 'Carry & Accessories', href: '/collections/accessories' },
        ],
      },
      {
        title: 'Price Drops',
        links: [
          { label: 'Sale', href: '/collections/sale' },
          { label: 'View All Men', href: '/collections/men' },
        ],
      },
    ],
    promoTitle: 'MEN · STREETWEAR',
    promoSub: 'Structured boxy silhouettes built for daily rotation.',
    promoImg: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900',
    promoHref: '/collections/men',
  },
  women: {
    columns: [
      {
        title: 'Silhouettes',
        links: [
          { label: 'Oversized Tees', href: '/collections/graphic-tees' },
          { label: 'Fleece Hoodies', href: '/collections/hoodies' },
          { label: 'Layering Long Sleeves', href: '/collections/long-sleeves' },
        ],
      },
      {
        title: 'Accessories & More',
        links: [
          { label: 'Canvas Totes', href: '/collections/accessories' },
          { label: 'Women Edit', href: '/collections/women' },
          { label: 'New Arrivals', href: '/collections/new-arrivals' },
        ],
      },
      {
        title: 'Highlights',
        links: [
          { label: 'Oversized Fits', href: '/collections/oversized' },
          { label: 'Sale', href: '/collections/sale' },
        ],
      },
    ],
    promoTitle: 'WOMEN · UNISEX DRAPE',
    promoSub: 'Drop-shoulder proportions made to layer effortlessly.',
    promoImg: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900',
    promoHref: '/collections/women',
  },
  oversized: {
    columns: [
      {
        title: 'Oversized Staples',
        links: [
          { label: 'Boxy Graphic Tees', href: '/collections/graphic-tees' },
          { label: '420 GSM Hoodies', href: '/collections/hoodies' },
          { label: 'All Oversized Fits', href: '/collections/oversized' },
        ],
      },
      {
        title: 'Fabric Weights',
        links: [
          { label: '260 GSM Combed Jersey', href: '/collections/graphic-tees' },
          { label: '420 GSM French Terry', href: '/collections/hoodies' },
        ],
      },
      {
        title: 'Shop',
        links: [
          { label: 'New Arrivals', href: '/collections/new-arrivals' },
          { label: 'All Products', href: '/collections/all' },
        ],
      },
    ],
    promoTitle: 'OVERSIZED ARCHIVE',
    promoSub: 'Not made to blend in. Relaxed drop-shoulder fits.',
    promoImg: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900',
    promoHref: '/collections/oversized',
  },
  collections: {
    columns: [
      {
        title: 'Collections',
        links: [
          { label: 'Latest Drops', href: '/collections/new-arrivals' },
          { label: 'Bestsellers', href: '/collections/all?sort=featured' },
          { label: 'Streetwear Essentials', href: '/collections/all' },
          { label: 'Sale', href: '/collections/sale' },
        ],
      },
      {
        title: 'Categories',
        links: [
          { label: 'Graphic Tees', href: '/collections/graphic-tees' },
          { label: 'Hoodies', href: '/collections/hoodies' },
          { label: 'Long Sleeves', href: '/collections/long-sleeves' },
          { label: 'Accessories', href: '/collections/accessories' },
        ],
      },
      {
        title: 'Brand',
        links: [
          { label: 'Our Story', href: '/#story' },
          { label: 'FAQs', href: '/pages/faqs' },
        ],
      },
    ],
    promoTitle: 'EXPLORE COLLECTIONS',
    promoSub: 'Curated drops built for late nights and side quests.',
    promoImg: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=900',
    promoHref: '/collections/all',
  },
};

export default function StoreShell({
  children,
  initialProducts,
  initialCategories,
}: {
  children: React.ReactNode;
  initialProducts?: Product[];
  initialCategories?: CategoryItem[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts || starterProducts);
  const [categories, setCategories] = useState<CategoryItem[]>(
    initialCategories || starterCategories
  );
  const [adStrip, setAdStrip] = useState<AdStripConfig>(DEFAULT_AD_STRIP);
  const [cms, setCms] = useState<StorefrontCmsConfig>(DEFAULT_STOREFRONT_CMS);
  const [annDismissed, setAnnDismissed] = useState(false);

  const [mega, setMega] = useState<MegaKey>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawer, setCartDrawer] = useState(false);
  const [wishDrawer, setWishDrawer] = useState(false);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');
  const [openFooterSec, setOpenFooterSec] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    setCart(readCart());
    setWishlist(readWishlist());
    const syncCart = () => setCart(readCart());
    const syncWish = () => setWishlist(readWishlist());
    window.addEventListener('fasionik:cart', syncCart);
    window.addEventListener('fasionik:wishlist', syncWish);

    (async () => {
      try {
        const [prodRes, catRes, adRes, cmsRes, meRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/ad-strip', { cache: 'no-store' }),
          fetch('/api/storefront-config', { cache: 'no-store' }),
          fetch('/api/auth/me', { cache: 'no-store' }),
        ]);
        if (prodRes.ok) {
          const d = await prodRes.json();
          if (Array.isArray(d.products)) setProducts(d.products);
        }
        if (catRes.ok) {
          const d = await catRes.json();
          if (Array.isArray(d.categories) && d.categories.length) setCategories(d.categories);
        }
        if (adRes.ok) {
          const d = await adRes.json();
          if (d.adStrip) setAdStrip(d.adStrip);
        }
        if (cmsRes.ok) {
          const d = await cmsRes.json();
          if (d.cms) setCms(d.cms);
        }
        if (meRes.ok) {
          const d = await meRes.json();
          if (d.user?.role === 'customer') setUser(d.user);
        }
      } catch {
        // fallback to defaults
      }
    })();

    return () => {
      window.removeEventListener('fasionik:cart', syncCart);
      window.removeEventListener('fasionik:wishlist', syncWish);
    };
  }, []);

  const updateCart = (next: CartLine[]) => {
    setCart(next);
    writeCart(next);
  };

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

  const submitNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus('');
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newsletterEmail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNewsletterStatus(data.error || 'Could not subscribe.');
      return;
    }
    setNewsletterEmail('');
    setNewsletterStatus(
      data.alreadySubscribed ? 'You are already on the drop list.' : 'Subscribed to FASIONIK drops.'
    );
  };

  const cartCount = cart.reduce((a, b) => a + b.qty, 0);
  const cartSubtotal = cart.reduce(
    (a, b) => a + (products.find((p) => p.id === b.id)?.price || 0) * b.qty,
    0
  );
  const wishedProducts = products.filter((p) => wishlist.includes(p.id) && p.status === 'active');
  const activeFeatured = products.filter((p) => p.status === 'active').slice(0, 2);

  return (
    <div className={adStrip.enabled ? 'has-side-ad' : ''}>
      {adStrip.enabled &&
        (['left', 'right'] as const).map((side) => (
          <aside
            key={side}
            className={`side-ad-strip side-${side} theme-${adStrip.theme}`}
            aria-label={`Promotional ${side} sidebar`}
          >
            <Link
              href={adStrip.link || '/collections/all'}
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
            </Link>
          </aside>
        ))}

      {/* 01 Admin-managed Announcement Bar */}
      {cms.announcement.enabled && !annDismissed && (
        <div className="fk-announcement" id="top">
          <span className="fk-ann-desktop">{cms.announcement.desktopText}</span>
          <span className="fk-ann-mobile">
            {cms.announcement.mobileText || cms.announcement.desktopText}
          </span>
          {cms.announcement.ctaLabel && cms.announcement.ctaHref && (
            <Link href={cms.announcement.ctaHref} className="fk-ann-cta">
              {cms.announcement.ctaLabel}
            </Link>
          )}
          {cms.announcement.dismissible && (
            <button
              type="button"
              className="fk-ann-close"
              aria-label="Dismiss announcement"
              onClick={() => setAnnDismissed(true)}
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* 02 Sticky Main Header & Desktop Mega-Menu */}
      <header className="fk-header" onMouseLeave={() => setMega(null)}>
        <div className="fk-header-left">
          <button
            type="button"
            className="mobile-only"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={22} />
          </button>
          <Link href="/" aria-label="FASIONIK Home">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
          </Link>
        </div>

        <nav className="fk-nav" aria-label="Main navigation">
          <div className="fk-nav-item" onMouseEnter={() => setMega('shop')}>
            <Link href="/collections/all" className="fk-nav-link" onClick={() => setMega(null)}>
              Shop <ChevronDown size={13} />
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega(null)}>
            <Link href="/collections/new-arrivals" className="fk-nav-link">
              New Arrivals
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega('men')}>
            <Link href="/collections/men" className="fk-nav-link" onClick={() => setMega(null)}>
              Men <ChevronDown size={13} />
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega('women')}>
            <Link href="/collections/women" className="fk-nav-link" onClick={() => setMega(null)}>
              Women <ChevronDown size={13} />
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega('oversized')}>
            <Link href="/collections/oversized" className="fk-nav-link" onClick={() => setMega(null)}>
              Oversized <ChevronDown size={13} />
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega('collections')}>
            <Link href="/collections/all" className="fk-nav-link" onClick={() => setMega(null)}>
              Collections <ChevronDown size={13} />
            </Link>
          </div>
          <div className="fk-nav-item" onMouseEnter={() => setMega(null)}>
            <Link href="/collections/sale" className="fk-nav-link fk-nav-sale">
              Sale
            </Link>
          </div>
        </nav>

        <div className="fk-header-right">
          <button
            type="button"
            className="fk-search-trigger"
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
          >
            <Search size={15} />
            <span>Search FASIONIK...</span>
          </button>

          {user ? (
            <button type="button" className="fk-icon-btn" onClick={handleLogout} title="Sign out">
              <User size={19} />
              <span className="fk-ann-desktop">{user.name.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              className="fk-icon-btn"
              aria-label="Account"
              onClick={() => {
                setAuthError('');
                setAuthModal(true);
              }}
            >
              <User size={19} />
            </button>
          )}

          <button
            type="button"
            className="fk-icon-btn"
            aria-label="Wishlist"
            onClick={() => setWishDrawer(true)}
          >
            <Heart size={19} />
            {wishlist.length > 0 && <span className="fk-count-badge">{wishlist.length}</span>}
          </button>

          <button
            type="button"
            className="fk-icon-btn"
            aria-label="Shopping bag"
            onClick={() => setCartDrawer(true)}
          >
            <ShoppingBag size={19} />
            <span className="fk-count-badge">{cartCount}</span>
          </button>
        </div>

        {mega && (
          <div className="fk-mega" onMouseEnter={() => setMega(mega)} onMouseLeave={() => setMega(null)}>
            <div className="fk-mega-inner">
              <div className="fk-mega-cols">
                {MEGA_CONFIG[mega].columns.map((col) => (
                  <div className="fk-mega-col" key={col.title}>
                    <h4>{col.title}</h4>
                    {col.links.map((item) => (
                      <Link key={item.label} href={item.href} onClick={() => setMega(null)}>
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
              <div className="fk-mega-feature">
                <div className="fk-mega-promo">
                  <img src={MEGA_CONFIG[mega].promoImg} alt={MEGA_CONFIG[mega].promoTitle} />
                  <div>
                    <b>{MEGA_CONFIG[mega].promoTitle}</b>
                    <span>{MEGA_CONFIG[mega].promoSub}</span>
                  </div>
                  <Link
                    href={MEGA_CONFIG[mega].promoHref}
                    className="fk-view-all"
                    onClick={() => setMega(null)}
                  >
                    View all →
                  </Link>
                </div>
                <div className="fk-mega-prods">
                  <p className="eyebrow" style={{ margin: 0 }}>Featured</p>
                  {activeFeatured.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      className="fk-mega-prod"
                      onClick={() => setMega(null)}
                    >
                      {isVideoUrl(p.images[0] || '') ? (
                        <video src={p.images[0]} muted playsInline />
                      ) : (
                        <img src={p.images[0] || ''} alt={p.name} />
                      )}
                      <div>
                        <b>{p.name}</b>
                        <span>{money(p.price)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Top Category Strip */}
      <div className="fk-mobile-catstrip" aria-label="Quick categories">
        {categories.map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className="fk-mobile-catpill">
            <img src={c.image || ''} alt={c.name} />
            <span>{c.name}</span>
          </Link>
        ))}
      </div>

      {children}

      {/* Detailed Multi-Column Footer */}
      <footer className="fk-footer">
        <div className="fk-footer-grid">
          <div className="fk-footer-col">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="footer-logo" />
            <p style={{ fontSize: 13, lineHeight: 1.65, color: 'rgba(244,242,236,0.78)', margin: '8px 0 0' }}>
              NOT MADE TO BLEND IN. Modern Gen-Z editorial streetwear &amp; heavyweight everyday essentials.
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12 }}>
              <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>
              <a href="mailto:support@fasionik.com">Email</a>
            </div>
          </div>

          <div className="fk-footer-col">
            <h4
              onClick={() => setOpenFooterSec(openFooterSec === 'shop' ? null : 'shop')}
              style={{ cursor: 'pointer' }}
            >
              Shop Categories
            </h4>
            <div style={{ display: openFooterSec === 'shop' ? 'flex' : undefined, flexDirection: 'column', gap: 8 }}>
              <Link href="/collections/all">All Products</Link>
              <Link href="/collections/new-arrivals">New Arrivals</Link>
              {categories.map((c) => (
                <Link key={c.id} href={`/collections/${c.slug}`}>{c.name}</Link>
              ))}
              <Link href="/collections/sale">Sale</Link>
            </div>
          </div>

          <div className="fk-footer-col">
            <h4>Help &amp; Policies</h4>
            <Link href="/pages/faqs">FAQs</Link>
            <Link href="/pages/shipping">Shipping Policy</Link>
            <Link href="/pages/returns">Returns &amp; Exchanges</Link>
            <Link href="/pages/privacy">Privacy Policy</Link>
            <Link href="/pages/terms">Terms of Service</Link>
            <a href="mailto:support@fasionik.com">Contact: support@fasionik.com</a>
          </div>

          <div className="fk-footer-col">
            <h4>Join The Drop List</h4>
            <p style={{ fontSize: 12, color: 'rgba(244,242,236,0.78)', margin: 0 }}>
              Early access to new drops and restock alerts.
            </p>
            <form onSubmit={submitNewsletter} style={{ display: 'flex', gap: 6, width: '100%', marginTop: 6 }}>
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@domain.com"
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: '1px solid rgba(244,242,236,0.25)',
                  background: '#1C1C1C',
                  color: '#FFFFFF',
                  fontSize: 13,
                }}
              />
              <button type="submit" className="fk-btn-acid" style={{ padding: '10px 14px', fontSize: 12 }}>
                Join
              </button>
            </form>
            {newsletterStatus && (
              <small style={{ color: '#C8FF00', fontSize: 12 }}>{newsletterStatus}</small>
            )}
            <Link href="/admin" style={{ marginTop: 8, fontSize: 12, opacity: 0.7 }}>
              Admin Studio →
            </Link>
          </div>
        </div>

        <div className="fk-footer-bottom">
          <span>© {new Date().getFullYear()} FASIONIK®. All rights reserved.</span>
          <span>Secure Checkout · UPI, Cards, Netbanking &amp; COD via Razorpay</span>
        </div>
      </footer>

      <button
        type="button"
        className="fk-scroll-top"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={18} />
      </button>

      {/* Search Overlay */}
      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
        categories={categories}
      />

      {/* Mobile Navigation Drawer */}
      {mobileMenu && (
        <div className="drawer-backdrop left" onClick={() => setMobileMenu(false)}>
          <aside className="cart-drawer left-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <img src="/fasionik-logo.png" alt="FASIONIK" style={{ height: 34 }} />
              <button type="button" className="icon-btn" onClick={() => setMobileMenu(false)}>
                <X />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 20, fontSize: 16, fontWeight: 600 }}>
              <Link href="/collections/all" onClick={() => setMobileMenu(false)}>Shop All</Link>
              <Link href="/collections/new-arrivals" onClick={() => setMobileMenu(false)}>New Arrivals</Link>
              <Link href="/collections/men" onClick={() => setMobileMenu(false)}>Men</Link>
              <Link href="/collections/women" onClick={() => setMobileMenu(false)}>Women</Link>
              <Link href="/collections/oversized" onClick={() => setMobileMenu(false)}>Oversized</Link>
              <Link href="/collections/sale" onClick={() => setMobileMenu(false)} style={{ color: '#0F7B3F' }}>Sale</Link>
              <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%' }} />
              <Link href="/pages/faqs" onClick={() => setMobileMenu(false)}>FAQs</Link>
              <Link href="/cart" onClick={() => setMobileMenu(false)}>Cart ({cartCount})</Link>
            </div>
          </aside>
        </div>
      )}

      {/* Slide-out Cart Drawer */}
      {cartDrawer && (
        <div className="drawer-backdrop" onClick={() => setCartDrawer(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>
                Your Bag <span>({cartCount})</span>
              </h2>
              <button type="button" className="icon-btn" onClick={() => setCartDrawer(false)}>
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
                        <img src={p.images[0] || ''} alt={p.name} />
                        <div>
                          <Link href={`/product/${p.slug}`} onClick={() => setCartDrawer(false)}>
                            <b>{p.name}</b>
                          </Link>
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
                        <button type="button" onClick={() => updateCart(cart.filter((_, j) => j !== i))}>
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-bottom">
                  <div>
                    <span>Subtotal</span>
                    <b>{money(cartSubtotal)}</b>
                  </div>
                  <Link
                    href="/cart"
                    className="button button-dark"
                    onClick={() => setCartDrawer(false)}
                  >
                    Go to Bag &amp; Checkout <ArrowRight size={15} />
                  </Link>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={34} />
                <h3>Your bag is empty.</h3>
                <p>Explore the latest FASIONIK drops to fill it up.</p>
                <Link
                  href="/collections/all"
                  className="button button-dark"
                  onClick={() => setCartDrawer(false)}
                >
                  Shop Collection
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Slide-out Wishlist Drawer */}
      {wishDrawer && (
        <div className="drawer-backdrop" onClick={() => setWishDrawer(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>
                Wishlist <span>({wishedProducts.length})</span>
              </h2>
              <button type="button" className="icon-btn" onClick={() => setWishDrawer(false)}>
                <X />
              </button>
            </div>
            {wishedProducts.length ? (
              <div className="cart-lines">
                {wishedProducts.map((p) => (
                  <div className="cart-line" key={p.id}>
                    <img src={p.images[0] || ''} alt={p.name} />
                    <div>
                      <Link href={`/product/${p.slug}`} onClick={() => setWishDrawer(false)}>
                        <b>{p.name}</b>
                      </Link>
                      <strong>{money(p.price)}</strong>
                      <Link
                        href={`/product/${p.slug}`}
                        className="fk-view-all"
                        onClick={() => setWishDrawer(false)}
                      >
                        Select size →
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toggleWishlistId(p.id);
                        notify('Removed from wishlist');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-cart">
                <Heart size={34} />
                <h3>No saved pieces yet.</h3>
                <p>Tap the heart icon on any product to save it here.</p>
                <Link
                  href="/collections/all"
                  className="button button-dark"
                  onClick={() => setWishDrawer(false)}
                >
                  Browse Drops
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Customer Account Modal */}
      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <div className="auth-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setAuthModal(false)}>
              <X size={18} />
            </button>
            <p className="eyebrow">FASIONIK ACCOUNT</p>
            <h2>{authMode === 'login' ? 'Sign in' : 'Create account'}</h2>
            <p className="auth-sub">Save your shipping details for faster checkout.</p>
            <div className="auth-switch">
              <button
                type="button"
                className={authMode === 'login' ? 'active' : ''}
                onClick={() => setAuthMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={authMode === 'signup' ? 'active' : ''}
                onClick={() => setAuthMode('signup')}
              >
                Sign up
              </button>
            </div>
            <form className="auth-form" onSubmit={handleAuth}>
              {authMode === 'signup' && (
                <label>
                  Full name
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
                  placeholder="you@domain.com"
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
                  placeholder="••••••••"
                />
              </label>
              {authError && <p className="auth-error">{authError}</p>}
              <button type="submit" className="button button-dark" disabled={authLoading}>
                {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check size={16} /> {toast}
        </div>
      )}
    </div>
  );
}
