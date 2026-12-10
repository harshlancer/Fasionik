'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Share2,
  ShoppingBag,
  X,
  ZoomIn,
} from 'lucide-react';
import { isVideoUrl, type Product } from '@/lib/products';
import type { ProductReview } from '@/lib/reviews';
import { money, readCart, writeCart } from '@/lib/cart';
import { readWishlist, toggleWishlistId } from '@/lib/wishlist';
import { pushRecentlyViewed } from '@/lib/recently-viewed';
import StoreShell from './StoreShell';
import ProductCard from './ProductCard';

const SIZE_CHART_IN = [
  { size: 'S', chest: 42, length: 27.5, shoulder: 20.5 },
  { size: 'M', chest: 44, length: 28.5, shoulder: 21.5 },
  { size: 'L', chest: 46, length: 29.5, shoulder: 22.5 },
  { size: 'XL', chest: 48, length: 30.5, shoulder: 23.5 },
  { size: 'XXL', chest: 50, length: 31.5, shoulder: 24.5 },
];

export default function ProductDetail({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Default');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [sizeModal, setSizeModal] = useState(false);
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const [wished, setWished] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [toast, setToast] = useState('');

  const [pincode, setPincode] = useState('');
  const [pincodeMsg, setPincodeMsg] = useState('');
  const [openAcc, setOpenAcc] = useState<string>('desc');

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    pushRecentlyViewed(product.id);
    const syncWish = () => {
      const ids = readWishlist();
      setWishlist(ids);
      setWished(ids.includes(product.id));
    };
    syncWish();
    window.addEventListener('fasionik:wishlist', syncWish);

    (async () => {
      try {
        const res = await fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const d = await res.json();
          if (Array.isArray(d.reviews)) setReviews(d.reviews);
        }
      } catch {
        // ignore
      }
    })();

    return () => window.removeEventListener('fasionik:wishlist', syncWish);
  }, [product.id]);

  const addToBag = (redirectCart = false) => {
    if (product.stock <= 0) {
      notify('This piece is currently sold out');
      return;
    }
    const cart = readCart();
    const existing = cart.find(
      (x) => x.id === product.id && x.size === selectedSize && x.color === selectedColor
    );
    const next = existing
      ? cart.map((x) => (x === existing ? { ...x, qty: x.qty + 1 } : x))
      : [...cart, { id: product.id, qty: 1, size: selectedSize, color: selectedColor }];
    writeCart(next);
    if (redirectCart) {
      router.push('/cart');
      return;
    }
    notify(`Added ${product.name} (${selectedSize}) to bag`);
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        notify('Product link copied');
      }
    } catch {
      // ignore cancel
    }
  };

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeMsg('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPincodeMsg(`Delivery available to ${clean} · Estimated arrival in 3–5 business days.`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevMsg('');
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        authorName: revName,
        city: revCity,
        rating: revRating,
        comment: revComment,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRevMsg(data.error || 'Could not submit review.');
      return;
    }
    setReviews((prev) => [data.review, ...prev]);
    setRevName('');
    setRevCity('');
    setRevComment('');
    setRevMsg('Thank you! Your review has been published.');
  };

  const pct =
    product.compareAt && product.compareAt > product.price
      ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
      : 0;

  return (
    <StoreShell initialProducts={[product, ...related]}>
      <section className="pdp-wrap">
        <div className="pdp-breadcrumb">
          <Link href="/collections/all">
            <ArrowLeft size={14} /> Back to Shop
          </Link>
          <span>
            Home / {product.category} / {product.name}
          </span>
        </div>

        <div className="pdp-grid">
          {/* Sticky Desktop Gallery */}
          <div className="pdp-gallery">
            <div className={zoomed ? 'pdp-main zoomed' : 'pdp-main'}>
              {isVideoUrl(product.images[activeImage] || product.images[0] || '') ? (
                <video
                  key={`vid-${activeImage}`}
                  src={product.images[activeImage] || product.images[0] || ''}
                  controls
                  autoPlay
                  loop
                  playsInline
                  style={{ animation: 'fadeIn 0.28s var(--ease-out)' }}
                />
              ) : (
                <>
                  <img
                    key={`img-${activeImage}`}
                    src={product.images[activeImage] || product.images[0] || ''}
                    alt={product.name}
                    onClick={() => setZoomed((z) => !z)}
                    style={{ animation: 'fadeIn 0.28s var(--ease-out)' }}
                  />
                  <button
                    type="button"
                    className="zoom-btn"
                    aria-label="Toggle zoom"
                    onClick={() => setZoomed((z) => !z)}
                  >
                    <ZoomIn size={16} />
                  </button>
                </>
              )}
              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-nav prev"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActiveImage(
                        (activeImage - 1 + product.images.length) % product.images.length
                      )
                    }
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className="gallery-nav next"
                    aria-label="Next photo"
                    onClick={() => setActiveImage((activeImage + 1) % product.images.length)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="pdp-thumbs">
                {product.images.map((img, idx) => (
                  <button
                    type="button"
                    key={`${img}-${idx}`}
                    className={idx === activeImage ? 'active' : ''}
                    onClick={() => setActiveImage(idx)}
                  >
                    {isVideoUrl(img) ? (
                      <video src={img} muted playsInline />
                    ) : (
                      <img src={img} alt={`${product.name} view ${idx + 1}`} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Info */}
          <div className="pdp-info">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <p className="eyebrow" style={{ margin: 0 }}>
                {product.category} · {product.sku}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Save to wishlist"
                  onClick={() => {
                    const { added } = toggleWishlistId(product.id);
                    notify(added ? 'Saved to wishlist' : 'Removed from wishlist');
                  }}
                >
                  <Heart size={18} fill={wished ? '#101010' : 'none'} />
                </button>
                <button type="button" className="icon-btn" aria-label="Share product" onClick={handleShare}>
                  <Share2 size={18} />
                </button>
              </div>
            </div>

            <h1>{product.name}</h1>

            <div className="price-row pdp-price">
              <strong>{money(product.price)}</strong>
              {product.compareAt && product.compareAt > product.price && (
                <>
                  <span className="compare-price">{money(product.compareAt)}</span>
                  <span className="fk-off">{pct}% OFF</span>
                </>
              )}
              <span className="tax-note">Incl. of all taxes</span>
            </div>

            <p className="stock-badge">
              {product.stock <= 0
                ? 'Out of stock'
                : product.stock <= 5
                  ? `Low stock · Only ${product.stock} left`
                  : `In stock (${product.stock} ready to ship)`}
            </p>

            <div className="pdp-option">
              <p className="eyebrow">
                COLOUR: <span>{selectedColor}</span>
              </p>
              <div className="color-pills">
                {product.colors.map((c) => (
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
            </div>

            <div className="pdp-option">
              <div className="size-head">
                <p className="eyebrow" style={{ margin: 0 }}>SELECT SIZE</p>
                <button
                  type="button"
                  className="size-guide-btn"
                  onClick={() => setSizeModal(true)}
                >
                  Size Guide
                </button>
              </div>
              <div className="size-row">
                {product.sizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={selectedSize === s ? 'selected' : ''}
                    onClick={() => setSelectedSize(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="button button-light"
                disabled={product.stock <= 0}
                onClick={() => addToBag(false)}
              >
                <ShoppingBag size={16} /> Add to Bag
              </button>
              <button
                type="button"
                className="button button-dark"
                disabled={product.stock <= 0}
                onClick={() => addToBag(true)}
              >
                {product.stock <= 0 ? 'Sold out' : 'Buy Now'}
              </button>
            </div>

            {/* Key Highlights */}
            <div className="pdp-highlights">
              <div>
                <span>Fit</span>
                <b>Oversized / Drop-shoulder</b>
              </div>
              <div>
                <span>Fabric</span>
                <b>Heavyweight Combed Cotton</b>
              </div>
              <div>
                <span>Care</span>
                <b>Cold machine wash · Inside out</b>
              </div>
              <div>
                <span>Model Info</span>
                <b>5&apos;11&quot; (180 cm) wearing size L</b>
              </div>
            </div>

            {/* Delivery Check */}
            <form className="pincode-form" onSubmit={checkPincode}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN code for delivery"
              />
              <button type="submit" className="button button-light">
                Check
              </button>
            </form>
            {pincodeMsg && <p className="pincode-msg">{pincodeMsg}</p>}

            {/* 4 Expandable Accordions */}
            <div style={{ marginTop: 24, borderTop: '1px solid var(--line)' }}>
              {[
                {
                  id: 'desc',
                  title: 'Product Description & Care',
                  body: (
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#444' }}>
                      {product.description}
                    </p>
                  ),
                },
                {
                  id: 'ship',
                  title: 'Shipping & Dispatch',
                  body: (
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#444' }}>
                      Dispatches within 48 hours. Complimentary shipping on orders ₹999 &amp; above
                      (₹149 flat fee below ₹999). Estimated arrival: 2–5 business days across India.
                    </p>
                  ),
                },
                {
                  id: 'ret',
                  title: '7-Day Returns & Exchanges',
                  body: (
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#444' }}>
                      Easy 7-day exchanges and returns for unworn items with original tags intact.
                      Contact support@fasionik.com with your Order ID.
                    </p>
                  ),
                },
                {
                  id: 'rev',
                  title: `Customer Reviews (${reviews.length})`,
                  body: (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {reviews.length > 0 ? (
                        reviews.map((r) => (
                          <div key={r.id} className="fk-review-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <b>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b>
                              {r.verifiedBuyer && (
                                <span style={{ fontSize: 10, fontWeight: 700, color: '#0F7B3F' }}>
                                  VERIFIED BUYER
                                </span>
                              )}
                            </div>
                            <p style={{ margin: 0, fontSize: 13 }}>{r.comment}</p>
                            <small style={{ color: '#8A8A8A' }}>
                              {r.authorName} {r.city ? `· ${r.city}` : ''}
                            </small>
                          </div>
                        ))
                      ) : (
                        <p style={{ margin: 0, fontSize: 13, color: '#8A8A8A' }}>
                          No reviews yet for this piece. Share your fit feedback below.
                        </p>
                      )}

                      <form onSubmit={submitReview} className="auth-form" style={{ marginTop: 8 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <input
                            required
                            value={revName}
                            onChange={(e) => setRevName(e.target.value)}
                            placeholder="Your name"
                          />
                          <input
                            value={revCity}
                            onChange={(e) => setRevCity(e.target.value)}
                            placeholder="City (optional)"
                          />
                        </div>
                        <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))}>
                          <option value={5}>★★★★★ (5/5)</option>
                          <option value={4}>★★★★☆ (4/5)</option>
                          <option value={3}>★★★☆☆ (3/5)</option>
                          <option value={2}>★★☆☆☆ (2/5)</option>
                          <option value={1}>★☆☆☆☆ (1/5)</option>
                        </select>
                        <textarea
                          required
                          rows={2}
                          minLength={6}
                          value={revComment}
                          onChange={(e) => setRevComment(e.target.value)}
                          placeholder="How is the fit, fabric weight, and finish?"
                        />
                        <button type="submit" className="button button-dark">
                          Submit Review
                        </button>
                        {revMsg && <small style={{ color: '#0F7B3F', fontWeight: 600 }}>{revMsg}</small>}
                      </form>
                    </div>
                  ),
                },
              ].map((acc) => {
                const open = openAcc === acc.id;
                return (
                  <div className="fk-faq-item" key={acc.id}>
                    <button
                      type="button"
                      className="fk-faq-btn"
                      onClick={() => setOpenAcc(open ? '' : acc.id)}
                    >
                      <span>{acc.title}</span>
                      <ChevronDown
                        size={16}
                        style={{
                          transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s',
                        }}
                      />
                    </button>
                    {open && <div style={{ paddingBottom: 16 }}>{acc.body}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Similar Products */}
        {related.length > 0 && (
          <div className="pdp-related">
            <p className="eyebrow">SIMILAR SILHOUETTES</p>
            <h2>You might also wear</h2>
            <div className="fk-grid-4">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  wished={wishlist.includes(p.id)}
                  onNotify={notify}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Size Guide Modal (Inches / Cms) */}
      {sizeModal && (
        <div className="modal-backdrop" onClick={() => setSizeModal(false)}>
          <div className="auth-card" style={{ width: 'min(540px, 100%)' }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setSizeModal(false)}>
              <X size={18} />
            </button>
            <p className="eyebrow">GARMENT MEASUREMENTS</p>
            <h2 style={{ marginBottom: 6 }}>Size Guide</h2>
            <p className="auth-sub">Relaxed oversized drop-shoulder cut. Choose your regular size.</p>
            <div className="auth-switch">
              <button
                type="button"
                className={unit === 'in' ? 'active' : ''}
                onClick={() => setUnit('in')}
              >
                Inches
              </button>
              <button
                type="button"
                className={unit === 'cm' ? 'active' : ''}
                onClick={() => setUnit('cm')}
              >
                Cms
              </button>
            </div>
            <div className="size-chart-box">
              <table>
                <thead>
                  <tr>
                    <th>Size</th>
                    <th>Chest ({unit})</th>
                    <th>Length ({unit})</th>
                    <th>Shoulder ({unit})</th>
                  </tr>
                </thead>
                <tbody>
                  {SIZE_CHART_IN.map((row) => {
                    const mult = unit === 'in' ? 1 : 2.54;
                    return (
                      <tr key={row.size}>
                        <td><b>{row.size}</b></td>
                        <td>{(row.chest * mult).toFixed(1)}</td>
                        <td>{(row.length * mult).toFixed(1)}</td>
                        <td>{(row.shoulder * mult).toFixed(1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Dual-CTA Bar */}
      <div className="mobile-sticky-bag">
        <button
          type="button"
          className="button button-light"
          style={{ flex: 1 }}
          disabled={product.stock <= 0}
          onClick={() => addToBag(false)}
        >
          Add ({selectedSize})
        </button>
        <button
          type="button"
          className="fk-btn-acid"
          style={{ flex: 1 }}
          disabled={product.stock <= 0}
          onClick={() => addToBag(true)}
        >
          Buy Now
        </button>
      </div>

      {toast && (
        <div className="toast">
          <Check size={16} /> {toast}
        </div>
      )}
    </StoreShell>
  );
}
