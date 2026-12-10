'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { isVideoUrl, type Product } from '@/lib/products';
import { money, readCart, writeCart, type CartLine } from '@/lib/cart';

export default function ProductDetail({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Default');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setCart(readCart());
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const updateCart = (next: CartLine[]) => {
    setCart(next);
    writeCart(next);
  };

  const addToBag = () => {
    if (product.stock <= 0) {
      notify('This piece is currently sold out');
      return;
    }
    const existing = cart.find(
      (x) => x.id === product.id && x.size === selectedSize && x.color === selectedColor
    );
    const next = existing
      ? cart.map((x) => (x === existing ? { ...x, qty: x.qty + 1 } : x))
      : [...cart, { id: product.id, qty: 1, size: selectedSize, color: selectedColor }];
    updateCart(next);
    setDrawer(true);
    notify('Added to your bag');
  };

  const count = cart.reduce((a, b) => a + b.qty, 0);
  const allProducts = [product, ...related];
  const subtotal = cart.reduce(
    (a, b) => a + (allProducts.find((p) => p.id === b.id)?.price || product.price) * b.qty,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 999 ? 0 : 149;
  const [pincode, setPincode] = useState('');
  const [pincodeMsg, setPincodeMsg] = useState('');

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeMsg('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPincodeMsg(`Delivery available to ${clean} · Estimated arrival in 3–5 business days.`);
  };

  return (
    <main>
      <div className="nb-announcement">
        100% Refund Guarantee if you don&apos;t ❤️ the product · Free Shipping Above ₹999
      </div>
      <header className="nb-header">
        <div className="nb-header-left">
          <Link href="/" aria-label="FASIONIK Home">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
          </Link>
          <nav className="nb-nav">
            <Link href="/#shop">Shop</Link>
            <Link href="/#collections">Collections</Link>
            <Link href="/#story">Our Story</Link>
          </nav>
        </div>
        <div className="nb-header-right">
          <button className="nb-icon-action" onClick={() => setDrawer(true)}>
            <ShoppingBag size={20} />
            <span className="nb-cart-count">{count}</span>
          </button>
        </div>
      </header>

      <section className="pdp-wrap">
        <div className="pdp-breadcrumb">
          <Link href="/">
            <ArrowLeft size={14} /> Back to shop
          </Link>
          <span>
            {product.category} / {product.name}
          </span>
        </div>

        <div className="pdp-grid">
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

          <div className="pdp-info">
            <p className="eyebrow">
              {product.category} · {product.sku}
            </p>
            <h1>{product.name}</h1>
            <div className="price-row pdp-price">
              <strong>{money(product.price)}</strong>
              {product.compareAt && product.compareAt > product.price && (
                <>
                  <span className="compare-price">{money(product.compareAt)}</span>
                  <span className="nb-off">{money(product.compareAt - product.price)} OFF</span>
                </>
              )}
              <span className="tax-note">Incl. of all taxes</span>
            </div>
            <span className="nb-lowest" style={{ display: 'inline-block', marginTop: 4 }}>
              Lowest price in last 30 days
            </span>

            <p className="stock-badge">
              {product.stock <= 0
                ? 'Out of stock'
                : product.stock <= 5
                  ? `Low stock · Only ${product.stock} left`
                  : `In stock (${product.stock} ready to ship)`}
            </p>

            <p className="pdp-desc">{product.description}</p>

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

            <button
              type="button"
              className="button button-dark pdp-add-btn"
              disabled={product.stock <= 0}
              onClick={addToBag}
            >
              {product.stock <= 0 ? 'Sold out' : `Add to bag — ${money(product.price)}`}
              <ShoppingBag size={16} />
            </button>

            <div className="pdp-perks">
              <div>
                <Truck size={15} />
                <span>Dispatches within 48h · Free shipping above ₹999</span>
              </div>
              <div>
                <RotateCcw size={15} />
                <span>7-day easy exchanges &amp; returns · Unworn with tags intact</span>
              </div>
            </div>

            <div className="pdp-specs">
              <div><span>Fit</span><b>Oversized / Drop-shoulder</b></div>
              <div><span>Material</span><b>Heavyweight 100% Combed Cotton · Cold wash</b></div>
              <div><span>Model</span><b>5&apos;11&quot; (180 cm) wearing size L</b></div>
            </div>

            <form className="pincode-form" onSubmit={checkPincode}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN code"
              />
              <button type="submit" className="button button-light">
                Check delivery
              </button>
            </form>
            {pincodeMsg && <p className="pincode-msg">{pincodeMsg}</p>}
          </div>
        </div>

        {related.length > 0 && (
          <div className="pdp-related">
            <p className="eyebrow">MORE FROM DROP 001</p>
            <h2>You might also vibe with.</h2>
            <div className="nb-grid">
              {related.map((p, i) => (
                <article className="nb-card" key={p.id}>
                  <Link href={`/product/${p.slug}`} className="nb-card-media">
                    {isVideoUrl(p.images[0] || '') ? (
                      <video className="primary-img" src={p.images[0]} autoPlay muted loop playsInline />
                    ) : (
                      <img className="primary-img" src={p.images[0] || ''} alt={p.name} />
                    )}
                    {p.images[1] &&
                      (isVideoUrl(p.images[1]) ? (
                        <video className="secondary-img" src={p.images[1]} autoPlay muted loop playsInline />
                      ) : (
                        <img className="secondary-img" src={p.images[1]} alt={`${p.name} alt`} />
                      ))}
                    <div className="nb-rating-pill">
                      <span>★</span> {(4.7 + ((i % 3) * 0.1)).toFixed(1)} | {128 + i * 47}
                    </div>
                  </Link>
                  <div className="nb-card-info">
                    <Link href={`/product/${p.slug}`}>
                      <h3 className="nb-card-title">{p.name}</h3>
                    </Link>
                    <div className="nb-card-prices">
                      <strong>{money(p.price)}</strong>
                      {p.compareAt && p.compareAt > p.price && (
                        <span className="nb-mrp">{money(p.compareAt)}</span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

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
                    const p = allProducts.find((x) => x.id === line.id) || product;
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
                  <small>Complete checkout from the storefront bag.</small>
                  <Link href="/?checkout=1" className="button button-dark">
                    Proceed to checkout <ArrowRight size={16} />
                  </Link>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={34} />
                <h3>Your bag is taking a breather.</h3>
                <p>Find something that feels like you.</p>
                <button className="button button-dark" onClick={() => setDrawer(false)}>
                  Keep browsing
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      <div className="mobile-sticky-bag">
        <div>
          <b>{product.name}</b>
          <span>{money(product.price)}</span>
        </div>
        <button
          type="button"
          className="button button-dark"
          disabled={product.stock <= 0}
          onClick={addToBag}
        >
          {product.stock <= 0 ? 'Sold out' : `Add (${selectedSize})`}
        </button>
      </div>

      <footer className="nb-footer">
        <div className="nb-footer-grid">
          <div className="nb-footer-col">
            <img src="/fasionik-logo.png" alt="FASIONIK" className="footer-logo" />
            <p style={{ fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', margin: '8px 0 0' }}>
              FASIONIK® — Streetwear for the side quests, late nights, and everyday comfort.
            </p>
          </div>
          <div className="nb-footer-col">
            <h4>Categories</h4>
            <Link href="/#shop">Graphic Tees</Link>
            <Link href="/#shop">Oversized Hoodies</Link>
            <Link href="/#shop">Long Sleeves</Link>
            <Link href="/#shop">Accessories</Link>
          </div>
          <div className="nb-footer-col">
            <h4>Need Help</h4>
            <Link href="/#story">Our Story</Link>
            <Link href="/#offers">Offers &amp; Combos</Link>
            <a href="mailto:support@fasionik.com">support@fasionik.com</a>
          </div>
          <div className="nb-footer-col">
            <h4>Company</h4>
            <Link href="/">Storefront</Link>
            <Link href="/admin">Admin Studio</Link>
            <span>India-first · Global-ready</span>
          </div>
        </div>
        <div className="nb-footer-bottom">
          <span>© {new Date().getFullYear()} FASIONIK®. All rights reserved.</span>
          <span>100% Secure Payments · Powered by Razorpay</span>
        </div>
      </footer>

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </main>
  );
}
