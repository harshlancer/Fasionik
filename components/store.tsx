'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
} from 'lucide-react';
import { starterProducts, type Product } from '@/lib/products';
import { starterCategories, type CategoryItem } from '@/lib/categories';
import { DEFAULT_STOREFRONT_CMS, type StorefrontCmsConfig } from '@/lib/storefront';
import type { ProductReview } from '@/lib/reviews';
import { readWishlist } from '@/lib/wishlist';
import { readRecentlyViewed } from '@/lib/recently-viewed';
import StoreShell from './StoreShell';
import ProductCard from './ProductCard';

const HERO_SLIDES = [
  {
    kicker: 'FASIONIK® · DROP 001',
    title: 'NOT MADE\nTO BLEND IN.',
    desc: 'Heavyweight 260–420 GSM streetwear crafted for late nights, side quests, and everyday rotation.',
    ctaLabel: 'Shop New Drop',
    ctaHref: '/collections/new-arrivals',
    secLabel: 'Explore All',
    secHref: '/collections/all',
    desktopImg: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1400',
    mobileImg: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800',
  },
  {
    kicker: 'OVERSIZED ARCHIVE · BOXY FITS',
    title: 'HEAVYWEIGHT\nGRAPHIC TEES.',
    desc: 'Pre-shrunk combed cotton jersey with drop-shoulder silhouettes and crisp screen prints.',
    ctaLabel: 'Shop Tees',
    ctaHref: '/collections/graphic-tees',
    secLabel: 'Oversized Edit',
    secHref: '/collections/oversized',
    desktopImg: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1400',
    mobileImg: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800',
  },
  {
    kicker: 'LAYERING & CARRY',
    title: 'BUILT FOR\nAFTER HOURS.',
    desc: 'Relaxed long sleeves and 14 oz heavy canvas totes designed to layer effortlessly.',
    ctaLabel: 'Shop Collections',
    ctaHref: '/collections/all',
    secLabel: 'Shop Accessories',
    secHref: '/collections/accessories',
    desktopImg: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=1400',
    mobileImg: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800',
  },
];

const DISCOVER_COLLECTIONS = [
  {
    title: 'Latest Drops',
    href: '/collections/new-arrivals',
    img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900',
  },
  {
    title: 'Everyday Essentials',
    href: '/collections/all?tag=minimal',
    img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900',
  },
  {
    title: 'Oversized Fits',
    href: '/collections/oversized',
    img: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900',
  },
  {
    title: 'Streetwear',
    href: '/collections/hoodies',
    img: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900',
  },
  {
    title: 'Bestsellers',
    href: '/collections/all?sort=featured',
    img: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900',
  },
  {
    title: 'New Season',
    href: '/collections/long-sleeves',
    img: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=900',
  },
];

const FEATURED_EDITS = [
  {
    title: 'Streetwear Essentials',
    sub: '420 GSM Fleece & Heavy Jersey',
    href: '/collections/hoodies',
    img: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=900',
  },
  {
    title: 'Everyday Basics',
    sub: 'Minimal silhouettes for daily wear',
    href: '/collections/graphic-tees',
    img: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900',
  },
  {
    title: 'Latest Fits',
    sub: 'Drop-shoulder proportions',
    href: '/collections/oversized',
    img: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900',
  },
  {
    title: 'Trending Now',
    sub: 'Carry-alls & layering staples',
    href: '/collections/accessories',
    img: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=900',
  },
];

export default function Store() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [categories, setCategories] = useState<CategoryItem[]>(starterCategories);
  const [cms, setCms] = useState<StorefrontCmsConfig>(DEFAULT_STOREFRONT_CMS);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [toast, setToast] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    setWishlist(readWishlist());
    setRecentIds(readRecentlyViewed());
    const onWish = () => setWishlist(readWishlist());
    window.addEventListener('fasionik:wishlist', onWish);

    (async () => {
      try {
        const [prodRes, catRes, cmsRes, revRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/storefront-config', { cache: 'no-store' }),
          fetch('/api/reviews', { cache: 'no-store' }),
        ]);
        if (prodRes.ok) {
          const d = await prodRes.json();
          if (Array.isArray(d.products)) setProducts(d.products);
        }
        if (catRes.ok) {
          const d = await catRes.json();
          if (Array.isArray(d.categories) && d.categories.length) setCategories(d.categories);
        }
        if (cmsRes.ok) {
          const d = await cmsRes.json();
          if (d.cms) setCms(d.cms);
        }
        if (revRes.ok) {
          const d = await revRes.json();
          if (Array.isArray(d.reviews)) setReviews(d.reviews);
        }
      } catch {
        // use defaults
      }
    })();

    return () => window.removeEventListener('fasionik:wishlist', onWish);
  }, []);

  const live = useMemo(() => products.filter((p) => p.status === 'active'), [products]);

  const reviewStatsMap = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const r of reviews) {
      const prev = map.get(r.productId) || { sum: 0, count: 0 };
      map.set(r.productId, { sum: prev.sum + r.rating, count: prev.count + 1 });
    }
    return map;
  }, [reviews]);

  const getReviewSummary = (productId: string) => {
    const s = reviewStatsMap.get(productId);
    if (!s || s.count === 0) return null;
    return { avg: s.sum / s.count, count: s.count };
  };

  const recentlyViewedProducts = useMemo(
    () => recentIds.map((id) => live.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)),
    [recentIds, live]
  );

  const newArrivals = useMemo(() => [...live].reverse(), [live]);
  const bestsellers = useMemo(
    () => [...live].sort((a, b) => Number(b.featured) - Number(a.featured)),
    [live]
  );

  const activeSlide = HERO_SLIDES[heroIdx];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg('');
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newsletterEmail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNewsletterMsg(data.error || 'Subscription failed.');
      return;
    }
    setNewsletterEmail('');
    setNewsletterMsg(
      data.alreadySubscribed ? 'You are already subscribed.' : 'Welcome to the FASIONIK drop list.'
    );
  };

  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <main>
        {/* A. Hero Banner */}
        <section className="fk-hero" aria-label="Featured campaign">
          <div key={heroIdx} className="fk-hero-slide">
            <div className="fk-hero-copy">
              <span className="fk-kicker">{activeSlide.kicker}</span>
              <h1>
                {activeSlide.title.split('\n').map((line, i) => (
                  <span key={i}>
                    {line}
                    {i === 0 && <br />}
                  </span>
                ))}
              </h1>
              <p>{activeSlide.desc}</p>
              <div className="fk-hero-ctas">
                <Link href={activeSlide.ctaHref} className="fk-btn-acid">
                  {activeSlide.ctaLabel} <ArrowRight size={16} />
                </Link>
                <Link href={activeSlide.secHref} className="fk-btn-outline-light">
                  {activeSlide.secLabel}
                </Link>
              </div>
            </div>
            <div className="fk-hero-media">
              <img className="fk-hero-desktop-img" src={activeSlide.desktopImg} alt={activeSlide.kicker} />
              <img className="fk-hero-mobile-img" src={activeSlide.mobileImg} alt={activeSlide.kicker} />
            </div>
          </div>

          <button
            type="button"
            className="fk-hero-nav prev"
            aria-label="Previous hero slide"
            onClick={() => setHeroIdx((heroIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="fk-hero-nav next"
            aria-label="Next hero slide"
            onClick={() => setHeroIdx((heroIdx + 1) % HERO_SLIDES.length)}
          >
            <ChevronRight size={18} />
          </button>
          <div className="fk-hero-dots">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                className={i === heroIdx ? 'active' : ''}
                onClick={() => setHeroIdx(i)}
              />
            ))}
          </div>
        </section>

        {/* B. Continue Browsing (Recently Viewed or Discovery Fallback) */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>{recentlyViewedProducts.length > 0 ? 'Continue Browsing' : 'Start Exploring'}</h2>
              <p>
                {recentlyViewedProducts.length > 0
                  ? 'Pick up right where you left off'
                  : 'Curated heavyweight essentials from Drop 001'}
              </p>
            </div>
            <Link href="/collections/all" className="fk-view-all">
              View all
            </Link>
          </div>
          <div className="fk-hscroll">
            {(recentlyViewedProducts.length > 0 ? recentlyViewedProducts : live.slice(0, 4)).map(
              (p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  wished={wishlist.includes(p.id)}
                  reviewSummary={getReviewSummary(p.id)}
                  onNotify={notify}
                />
              )
            )}
          </div>
        </section>

        {/* C. Discover Collections */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>Discover Collections</h2>
              <p>Built around silhouette, weight, and street utility</p>
            </div>
            <Link href="/collections/all" className="fk-view-all">
              Explore all
            </Link>
          </div>
          <div className="fk-discover-grid">
            {DISCOVER_COLLECTIONS.map((col) => (
              <Link key={col.title} href={col.href} className="fk-discover-card">
                <img src={col.img} alt={col.title} />
                <div className="fk-discover-copy">
                  <h3>{col.title}</h3>
                  <span>
                    Shop collection <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* D. Shop by Category (Dynamic from Admin/Supabase) */}
        <section className="fk-section" id="collections">
          <div className="fk-section-head">
            <div>
              <h2>Shop by Category</h2>
              <p>Browse directly by garment silhouette</p>
            </div>
            <Link href="/collections/all" className="fk-view-all">
              All categories
            </Link>
          </div>
          <div className="fk-grid-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/collections/${cat.slug}`} className="fk-cat-card">
                <div className="fk-cat-img">
                  <img src={cat.image || ''} alt={cat.name} />
                </div>
                <div className="fk-cat-foot">
                  <span>{cat.name}</span>
                  <ArrowRight size={15} />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* E. New Arrivals Carousel */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>New Arrivals</h2>
              <p>Fresh drops straight into the rotation</p>
            </div>
            <Link href="/collections/new-arrivals" className="fk-view-all">
              View all
            </Link>
          </div>
          <div className="fk-hscroll">
            {newArrivals.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wished={wishlist.includes(p.id)}
                reviewSummary={getReviewSummary(p.id)}
                onNotify={notify}
              />
            ))}
          </div>
        </section>

        {/* F. Offers & Promotions (Admin CMS-driven, zero hardcoded fake offers) */}
        {cms.offers.length > 0 && (
          <section className="fk-bone-band">
            <div className="fk-band-inner">
              <div className="fk-section-head">
                <div>
                  <h2>Offers &amp; Promotions</h2>
                  <p>Active drop offers configured by FASIONIK Studio</p>
                </div>
              </div>
              <div className="fk-grid-3">
                {cms.offers.map((offer) => (
                  <div className="fk-offer-card" key={offer.id}>
                    <span className="fk-offer-tag">{offer.tag}</span>
                    <div>
                      <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>{offer.title}</h3>
                      <p style={{ margin: 0, fontSize: 13, color: '#8A8A8A' }}>
                        {offer.description}
                      </p>
                    </div>
                    {offer.code && (
                      <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, fontWeight: 700 }}>
                        CODE: {offer.code}
                      </div>
                    )}
                    <Link href={offer.ctaHref} className="fk-view-all">
                      {offer.ctaLabel} →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* G. Bestsellers / Most Bought */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>Bestsellers</h2>
              <p>Most-loved silhouettes from Drop 001</p>
            </div>
            <Link href="/collections/all?sort=featured" className="fk-view-all">
              View all
            </Link>
          </div>
          <div className="fk-hscroll">
            {bestsellers.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wished={wishlist.includes(p.id)}
                reviewSummary={getReviewSummary(p.id)}
                onNotify={notify}
              />
            ))}
          </div>
        </section>

        {/* H. Featured Collections */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>Featured Edits</h2>
              <p>Curated looks for every mood</p>
            </div>
          </div>
          <div className="fk-grid-4">
            {FEATURED_EDITS.map((edit) => (
              <Link key={edit.title} href={edit.href} className="fk-cat-card">
                <div className="fk-cat-img">
                  <img src={edit.img} alt={edit.title} />
                </div>
                <div style={{ padding: 14 }}>
                  <b style={{ display: 'block', fontSize: 15, marginBottom: 4 }}>{edit.title}</b>
                  <span style={{ fontSize: 12, color: '#8A8A8A' }}>{edit.sub}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* I. Honest Social Proof & Customer Reviews */}
        <section className="fk-section">
          <div className="fk-section-head">
            <div>
              <h2>Community Reviews</h2>
              <p>
                {reviews.length > 0
                  ? `${reviews.length} real customer review${reviews.length === 1 ? '' : 's'}`
                  : 'Real feedback from verified FASIONIK wearers'}
              </p>
            </div>
            <Link href="/collections/all" className="fk-view-all">
              Review a piece →
            </Link>
          </div>

          {reviews.length > 0 ? (
            <div className="fk-grid-3">
              {reviews.slice(0, 6).map((rev) => (
                <div className="fk-review-card" key={rev.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</strong>
                    {rev.verifiedBuyer && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          background: '#101010',
                          color: '#C8FF00',
                          padding: '3px 7px',
                          borderRadius: 4,
                        }}
                      >
                        VERIFIED BUYER
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>{rev.comment}</p>
                  <small style={{ color: '#8A8A8A', marginTop: 'auto' }}>
                    {rev.authorName}
                    {rev.city ? ` · ${rev.city}` : ''} · {rev.productName}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                background: '#F4F2EC',
                border: '1px solid #E5E2DA',
                borderRadius: 12,
                padding: 28,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>Be the first to review Drop 001</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#8A8A8A' }}>
                  We only publish genuine reviews submitted by real shoppers on product pages.
                </p>
              </div>
              <Link href="/collections/all" className="button button-dark">
                <MessageSquarePlus size={15} /> Browse Pieces
              </Link>
            </div>
          )}
        </section>

        {/* J. Brand Story / Campaign Section */}
        <section className="fk-section" id="story">
          <div className="fk-story-split">
            <div>
              <span className="fk-kicker">OUR PHILOSOPHY</span>
              <h2>NOT MADE TO BLEND IN.</h2>
              <p>
                FASIONIK® is built for people who dress with intent — pairing heavyweight combed
                cottons, structured drop-shoulder tailoring, and razor-sharp graphic restraint.
              </p>
              <Link href="/collections/all" className="fk-btn-acid">
                Shop the Collection <ArrowRight size={15} />
              </Link>
            </div>
            <div className="fk-story-pillars">
              <div className="fk-pillar">
                <b>260–420 GSM</b>
                <span>Heavyweight fabrics engineered to hold structure wash after wash.</span>
              </div>
              <div className="fk-pillar">
                <b>BOXY DRAPE</b>
                <span>Relaxed drop-shoulder proportions tuned for modern streetwear layering.</span>
              </div>
              <div className="fk-pillar">
                <b>SMALL BATCH</b>
                <span>Focused drops rather than disposable mass-market clutter.</span>
              </div>
              <div className="fk-pillar">
                <b>INDIA-FIRST</b>
                <span>Built in INR with Razorpay UPI, cards, and transparent policies.</span>
              </div>
            </div>
          </div>
        </section>

        {/* K. Newsletter */}
        <section className="fk-section">
          <div className="fk-newsletter-box">
            <div>
              <p className="eyebrow" style={{ marginBottom: 6 }}>DROP ALERTS</p>
              <h2 style={{ margin: '0 0 6px', fontSize: 24 }}>Get early access to Drop 002.</h2>
              <p style={{ margin: 0, fontSize: 13, color: '#8A8A8A' }}>
                Restocks, limited colorways, and studio notes — zero spam.
              </p>
            </div>
            <form className="fk-newsletter-form" onSubmit={handleNewsletter}>
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
              />
              <button type="submit" className="button button-dark">
                Subscribe
              </button>
            </form>
            {newsletterMsg && (
              <p style={{ width: '100%', margin: 0, fontSize: 13, fontWeight: 600, color: '#0F7B3F' }}>
                {newsletterMsg}
              </p>
            )}
          </div>
        </section>
      </main>

      {toast && (
        <div className="toast">
          <Check size={16} /> {toast}
        </div>
      )}
    </StoreShell>
  );
}
