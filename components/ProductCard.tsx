'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { isVideoUrl, type Product } from '@/lib/products';
import { money, readCart, writeCart } from '@/lib/cart';
import { toggleWishlistId } from '@/lib/wishlist';

const COLOR_HEX: Record<string, string> = {
  black: '#101010',
  'washed black': '#242424',
  'faded black': '#2E2E30',
  charcoal: '#36383B',
  bone: '#F4F2EC',
  white: '#FFFFFF',
  ash: '#C8C8C4',
  cloud: '#EAEAEA',
  natural: '#E5DEC9',
  lime: '#C8FF00',
  olive: '#4B5320',
  navy: '#1B254B',
};

function swatchColor(label: string) {
  const k = label.trim().toLowerCase();
  return COLOR_HEX[k] || '#8A8A8A';
}

export default function ProductCard({
  product,
  wished = false,
  reviewSummary,
  onNotify,
}: {
  product: Product;
  wished?: boolean;
  reviewSummary?: { avg: number; count: number } | null;
  onNotify?: (msg: string) => void;
}) {
  const savings =
    product.compareAt && product.compareAt > product.price ? product.compareAt - product.price : 0;
  const pct =
    product.compareAt && product.compareAt > product.price
      ? Math.round((savings / product.compareAt) * 100)
      : 0;

  const quickAdd = (e: React.MouseEvent, size: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) {
      onNotify?.('Currently sold out');
      return;
    }
    const cart = readCart();
    const color = product.colors[0] || 'Default';
    const existing = cart.find(
      (x) => x.id === product.id && x.size === size && x.color === color
    );
    const next = existing
      ? cart.map((x) => (x === existing ? { ...x, qty: x.qty + 1 } : x))
      : [...cart, { id: product.id, qty: 1, size, color }];
    writeCart(next);
    onNotify?.(`Added ${product.name} (${size}) to bag`);
  };

  const handleWish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const { added } = toggleWishlistId(product.id);
    onNotify?.(added ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  return (
    <article className="fk-card">
      <Link href={`/product/${product.slug}`} className="fk-card-media">
        {product.images[0] &&
          (isVideoUrl(product.images[0]) ? (
            <video className="primary-img" src={product.images[0]} autoPlay muted loop playsInline />
          ) : (
            <img className="primary-img" src={product.images[0]} alt={product.name} />
          ))}
        {product.images[1] &&
          (isVideoUrl(product.images[1]) ? (
            <video
              className="secondary-img"
              src={product.images[1]}
              autoPlay
              muted
              loop
              playsInline
            />
          ) : (
            <img className="secondary-img" src={product.images[1]} alt={`${product.name} alternate`} />
          ))}

        {product.stock <= 0 ? (
          <span className="fk-badge-dark">SOLD OUT</span>
        ) : (
          product.featured && <span className="fk-badge-lime">BESTSELLER</span>
        )}

        <button
          type="button"
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          className={wished ? 'fk-wish-btn saved' : 'fk-wish-btn'}
          onClick={handleWish}
        >
          <Heart size={15} fill={wished ? 'currentColor' : 'none'} />
        </button>

        {reviewSummary && reviewSummary.count > 0 && (
          <div className="fk-rating-pill">
            <span>★</span> {reviewSummary.avg.toFixed(1)} | {reviewSummary.count}
          </div>
        )}

        {product.stock > 0 && product.sizes.length > 0 && (
          <div className="fk-quick-sizes" onClick={(e) => e.preventDefault()}>
            {product.sizes.slice(0, 5).map((sz) => (
              <button key={sz} type="button" onClick={(e) => quickAdd(e, sz)}>
                {sz}
              </button>
            ))}
          </div>
        )}
      </Link>

      <div className="fk-card-info">
        <Link href={`/product/${product.slug}`}>
          <h3 className="fk-card-title">{product.name}</h3>
        </Link>
        <div className="fk-card-prices">
          <strong>{money(product.price)}</strong>
          {product.compareAt && product.compareAt > product.price && (
            <>
              <span className="fk-mrp">{money(product.compareAt)}</span>
              <span className="fk-off">{pct}% OFF</span>
            </>
          )}
        </div>
        {product.colors.length > 0 && (
          <div className="fk-swatches" aria-label="Available colours">
            {product.colors.slice(0, 4).map((c) => (
              <span
                key={c}
                className="fk-swatch-dot"
                title={c}
                style={{ backgroundColor: swatchColor(c) }}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
