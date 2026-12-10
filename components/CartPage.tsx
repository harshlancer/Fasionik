'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, RotateCcw, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import type { Product } from '@/lib/products';
import type { CategoryItem } from '@/lib/categories';
import { money, readCart, writeCart, type CartLine } from '@/lib/cart';
import StoreShell from './StoreShell';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

type PlacedOrder = {
  id: string;
  total: number;
  shippingFee: number;
  customerEmail: string;
  items: { name: string; size: string; qty: number }[];
};

export default function CartPage({
  initialProducts,
  initialCategories,
}: {
  initialProducts: Product[];
  initialCategories: CategoryItem[];
}) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pincode, setPincode] = useState('');
  const [pincodeMsg, setPincodeMsg] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [coName, setCoName] = useState('');
  const [coEmail, setCoEmail] = useState('');
  const [coPhone, setCoPhone] = useState('');
  const [coAddress, setCoAddress] = useState('');
  const [coPayment, setCoPayment] = useState('UPI / Card');
  const [coLoading, setCoLoading] = useState(false);
  const [coError, setCoError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(null);

  useEffect(() => {
    setCart(readCart());
    const sync = () => setCart(readCart());
    window.addEventListener('fasionik:cart', sync);
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const d = await res.json();
          if (d.user) {
            setCoName(d.user.name || '');
            setCoEmail(d.user.email || '');
          }
        }
      } catch {
        // ignore
      }
    })();
    return () => window.removeEventListener('fasionik:cart', sync);
  }, []);

  const updateCart = (next: CartLine[]) => {
    setCart(next);
    writeCart(next);
  };

  const count = cart.reduce((a, b) => a + b.qty, 0);
  const subtotal = cart.reduce(
    (a, b) => a + (initialProducts.find((p) => p.id === b.id)?.price || 0) * b.qty,
    0
  );
  const totalMrp = cart.reduce((a, b) => {
    const p = initialProducts.find((x) => x.id === b.id);
    if (!p) return a;
    return a + (p.compareAt && p.compareAt > p.price ? p.compareAt : p.price) * b.qty;
  }, 0);
  const bagDiscount = Math.max(0, totalMrp - subtotal);
  const shippingFee = subtotal === 0 || subtotal >= 999 ? 0 : 149;
  const totalPayable = subtotal + shippingFee;

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPincodeMsg(`Serviceable for ${clean} · Estimated delivery in 3–5 business days.`);
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoError('');
    setCoLoading(true);
    try {
      const items = cart
        .map((line) => {
          const p = initialProducts.find((x) => x.id === line.id);
          return p
            ? {
                id: p.id,
                name: p.name,
                size: line.size,
                color: line.color,
                qty: line.qty,
                price: p.price,
                image: p.images[0] || '',
              }
            : null;
        })
        .filter(Boolean);

      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: coName,
          customerEmail: coEmail,
          customerPhone: coPhone,
          shippingAddress: coAddress,
          paymentMethod: coPayment,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCoError(data.error || 'Could not initiate checkout.');
        return;
      }

      if (data.razorpayOrderId && data.razorpayKeyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setCoError('Unable to load Razorpay checkout.');
          return;
        }
        const rzp = new window.Razorpay({
          key: data.razorpayKeyId,
          amount: data.amount,
          currency: data.currency || 'INR',
          name: 'FASIONIK®',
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
            updateCart([]);
            setConfirmedOrder(data.order);
            setCheckoutOpen(false);
          },
        });
        rzp.open();
        return;
      }

      updateCart([]);
      setConfirmedOrder(data.order);
      setCheckoutOpen(false);
    } catch {
      setCoError('Network error. Please try again.');
    } finally {
      setCoLoading(false);
    }
  };

  return (
    <StoreShell initialProducts={initialProducts} initialCategories={initialCategories}>
      <div className="fk-cart-page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)' }}>
            Shopping Bag ({count} {count === 1 ? 'Item' : 'Items'})
          </h1>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#0F7B3F' }}>
            <ShieldCheck size={16} /> 100% Secure Payment
          </span>
        </div>

        {confirmedOrder ? (
          <div style={{ background: '#F4F2EC', border: '1px solid var(--border)', borderRadius: 12, padding: 36, maxWidth: 640 }}>
            <span className="fk-kicker">ORDER CONFIRMED</span>
            <h2 style={{ margin: '0 0 8px' }}>Thank you for shopping with FASIONIK®.</h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: '#444' }}>
              Order ID: <b>{confirmedOrder.id}</b> · Total Paid: <b>{money(confirmedOrder.total)}</b>
            </p>
            <Link href="/collections/all" className="button button-dark">
              Continue Shopping <ArrowRight size={15} />
            </Link>
          </div>
        ) : cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 20px', background: '#F4F2EC', borderRadius: 12 }}>
            <ShoppingBag size={40} />
            <h2 style={{ margin: '14px 0 6px' }}>Your Bag Is Empty</h2>
            <p style={{ margin: '0 0 24px', fontSize: 14, color: '#8A8A8A' }}>
              Explore our latest heavyweight drops and add your favourites.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/collections/new-arrivals" className="button button-dark">
                New Arrivals
              </Link>
              <Link href="/collections/oversized" className="button button-light">
                Oversized Fits
              </Link>
              <Link href="/collections/all" className="button button-light">
                All Products
              </Link>
            </div>
          </div>
        ) : (
          <div className="fk-cart-split">
            <div>
              {cart.map((line, i) => {
                const p = initialProducts.find((x) => x.id === line.id);
                if (!p) return null;
                return (
                  <div className="cart-line" key={`${line.id}-${line.size}-${line.color}-${i}`}>
                    <img src={p.images[0] || ''} alt={p.name} />
                    <div>
                      <Link href={`/product/${p.slug}`}>
                        <b style={{ fontSize: 15 }}>{p.name}</b>
                      </Link>
                      <small>
                        Size: {line.size} · Colour: {line.color}
                      </small>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                        <strong>{money(p.price * line.qty)}</strong>
                        {p.compareAt && p.compareAt > p.price && (
                          <span className="fk-mrp">{money(p.compareAt * line.qty)}</span>
                        )}
                      </div>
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
                            updateCart(cart.map((c, j) => (j === i ? { ...c, qty: c.qty + 1 } : c)))
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button type="button" onClick={() => updateCart(cart.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  </div>
                );
              })}

              {checkoutOpen && (
                <form className="product-form" style={{ marginTop: 24 }} onSubmit={placeOrder}>
                  <div className="form-head">
                    <h3>Shipping &amp; Payment</h3>
                  </div>
                  <div className="form-grid">
                    <label>
                      Full Name
                      <input required value={coName} onChange={(e) => setCoName(e.target.value)} />
                    </label>
                    <label>
                      Email
                      <input type="email" required value={coEmail} onChange={(e) => setCoEmail(e.target.value)} />
                    </label>
                    <label>
                      Phone Number
                      <input required value={coPhone} onChange={(e) => setCoPhone(e.target.value)} placeholder="+91 98765 43210" />
                    </label>
                    <label>
                      Payment Method
                      <select value={coPayment} onChange={(e) => setCoPayment(e.target.value)}>
                        <option value="UPI / Card">UPI / Card / Netbanking (Razorpay)</option>
                        <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                      </select>
                    </label>
                    <label className="wide">
                      Full Shipping Address (House No, Street, City, State, PIN)
                      <textarea required rows={3} value={coAddress} onChange={(e) => setCoAddress(e.target.value)} />
                    </label>
                  </div>
                  {coError && <p className="auth-error" style={{ marginTop: 10 }}>{coError}</p>}
                  <div className="form-actions">
                    <button type="button" className="button button-light" onClick={() => setCheckoutOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="button button-dark" disabled={coLoading}>
                      {coLoading ? 'Processing...' : `Place Order (${money(totalPayable)})`}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <aside className="fk-summary-card">
              <form className="pincode-form" style={{ marginTop: 0, marginBottom: 14 }} onSubmit={checkPincode}>
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit PIN code"
                />
                <button type="submit" className="button button-light" style={{ padding: '10px 14px' }}>
                  Check
                </button>
              </form>
              {pincodeMsg && <p className="pincode-msg" style={{ marginBottom: 14 }}>{pincodeMsg}</p>}

              <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Payment Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total MRP</span>
                  <span>{money(totalMrp)}</span>
                </div>
                {bagDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0F7B3F' }}>
                    <span>Bag Discount</span>
                    <span>-{money(bagDiscount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Shipping</span>
                  <span>{shippingFee === 0 ? 'Free' : money(shippingFee)}</span>
                </div>
                <hr style={{ border: 0, borderTop: '1px solid var(--border)', width: '100%' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16 }}>
                  <span>Total Payable</span>
                  <span>{money(totalPayable)}</span>
                </div>
              </div>

              {!checkoutOpen && (
                <button
                  type="button"
                  className="button button-dark"
                  style={{ width: '100%', marginTop: 18 }}
                  onClick={() => setCheckoutOpen(true)}
                >
                  Proceed to Checkout <ArrowRight size={15} />
                </button>
              )}

              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: '#555' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Truck size={14} /> Free shipping on orders ₹999 &amp; above
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <RotateCcw size={14} /> 7-day easy returns &amp; exchanges
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Check size={14} /> Razorpay verified UPI, Cards &amp; COD
                </span>
              </div>
            </aside>
          </div>
        )}
      </div>

      {cart.length > 0 && !confirmedOrder && !checkoutOpen && (
        <div className="mobile-sticky-bag">
          <div>
            <b>{money(totalPayable)}</b>
            <span>Total Payable</span>
          </div>
          <button
            type="button"
            className="fk-btn-acid"
            style={{ padding: '10px 18px', fontSize: 13 }}
            onClick={() => {
              setCheckoutOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Proceed to Buy
          </button>
        </div>
      )}
    </StoreShell>
  );
}
