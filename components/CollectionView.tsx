'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import type { Product } from '@/lib/products';
import type { CategoryItem } from '@/lib/categories';
import type { ProductReview } from '@/lib/reviews';
import { readWishlist } from '@/lib/wishlist';
import StoreShell from './StoreShell';
import ProductCard from './ProductCard';

const COLLECTION_META: Record<string, { title: string; desc: string }> = {
  all: {
    title: 'All Products',
    desc: 'Every heavyweight piece from FASIONIK Drop 001.',
  },
  'new-arrivals': {
    title: 'New Arrivals',
    desc: 'Fresh silhouettes and latest colourways just added.',
  },
  men: {
    title: 'Men Streetwear',
    desc: 'Structured boxy tees, 420 GSM hoodies, and layering staples.',
  },
  women: {
    title: 'Women & Unisex Fits',
    desc: 'Relaxed drop-shoulder proportions made for everyday layering.',
  },
  oversized: {
    title: 'Oversized Fits',
    desc: 'Boxy, heavyweight silhouettes engineered not to blend in.',
  },
  sale: {
    title: 'Sale & Markdowns',
    desc: 'Active price drops on selected FASIONIK pieces.',
  },
};

const PRICE_RANGES = [
  { id: 'under-1000', label: 'Under ₹1,000', min: 0, max: 999 },
  { id: '1000-1999', label: '₹1,000 – ₹1,999', min: 1000, max: 1999 },
  { id: '2000-2999', label: '₹2,000 – ₹2,999', min: 2000, max: 2999 },
  { id: '3000-plus', label: '₹3,000 & above', min: 3000, max: Infinity },
];

export default function CollectionView({
  slug,
  initialProducts,
  initialCategories,
  initialReviews,
}: {
  slug: string;
  initialProducts: Product[];
  initialCategories: CategoryItem[];
  initialReviews: ProductReview[];
}) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialTag = searchParams.get('tag') || '';
  const initialSortParam = searchParams.get('sort') || '';

  const [wishlist, setWishlist] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedPrice, setSelectedPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc' | 'price-desc'>(
    initialSortParam === 'featured' ? 'featured' : slug === 'new-arrivals' ? 'newest' : 'featured'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [toast, setToast] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    setWishlist(readWishlist());
    const onWish = () => setWishlist(readWishlist());
    window.addEventListener('fasionik:wishlist', onWish);
    return () => window.removeEventListener('fasionik:wishlist', onWish);
  }, []);

  const matchedCategory = initialCategories.find((c) => c.slug === slug);
  const meta = COLLECTION_META[slug] || {
    title: matchedCategory?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    desc: `Explore ${matchedCategory?.name || slug.replace(/-/g, ' ')} crafted by FASIONIK®.`,
  };

  const baseProducts = useMemo(() => {
    const active = initialProducts.filter((p) => p.status === 'active');
    return active.filter((p) => {
      if (initialQuery) {
        const q = initialQuery.trim().toLowerCase();
        const hay = `${p.name} ${p.description} ${p.category} ${p.tags.join(' ')} ${p.colors.join(' ')} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (initialTag) {
        if (!p.tags.some((t) => t.toLowerCase().includes(initialTag.toLowerCase()))) return false;
      }
      if (slug === 'all' || slug === 'new-arrivals' || slug === 'men' || slug === 'women') {
        return true;
      }
      if (slug === 'oversized') {
        return (
          p.tags.some((t) => t.toLowerCase().includes('oversized')) ||
          p.name.toLowerCase().includes('oversized') ||
          p.description.toLowerCase().includes('drop-shoulder')
        );
      }
      if (slug === 'sale') {
        return Boolean(p.compareAt && p.compareAt > p.price);
      }
      const catSlug = p.category.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return catSlug === slug || (matchedCategory ? p.category.toLowerCase() === matchedCategory.name.toLowerCase() : false);
    });
  }, [initialProducts, slug, matchedCategory, initialQuery, initialTag]);

  const allSizes = useMemo(
    () => Array.from(new Set(baseProducts.flatMap((p) => p.sizes))),
    [baseProducts]
  );
  const allColors = useMemo(
    () => Array.from(new Set(baseProducts.flatMap((p) => p.colors))),
    [baseProducts]
  );

  const filtered = useMemo(() => {
    const list = baseProducts.filter((p) => {
      if (inStockOnly && p.stock <= 0) return false;
      if (selectedSizes.length && !selectedSizes.some((s) => p.sizes.includes(s))) return false;
      if (selectedColors.length && !selectedColors.some((c) => p.colors.includes(c))) return false;
      if (selectedPrice) {
        const range = PRICE_RANGES.find((r) => r.id === selectedPrice);
        if (range && (p.price < range.min || p.price > range.max)) return false;
      }
      return true;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') return [...list].reverse();
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [baseProducts, inStockOnly, selectedSizes, selectedColors, selectedPrice, sortBy]);

  const reviewStatsMap = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const r of initialReviews) {
      const prev = map.get(r.productId) || { sum: 0, count: 0 };
      map.set(r.productId, { sum: prev.sum + r.rating, count: prev.count + 1 });
    }
    return map;
  }, [initialReviews]);

  const clearFilters = () => {
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedPrice('');
    setInStockOnly(false);
  };

  const toggleArr = (arr: string[], val: string, setFn: (v: string[]) => void) => {
    setFn(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const filterPanel = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <b style={{ fontSize: 14 }}>Filters</b>
        <button
          type="button"
          onClick={clearFilters}
          style={{ border: 0, background: 'none', fontSize: 12, textDecoration: 'underline', color: '#8A8A8A' }}
        >
          Clear all
        </button>
      </div>

      <div className="fk-filter-group">
        <h4>Price</h4>
        {PRICE_RANGES.map((r) => (
          <label className="fk-check-row" key={r.id}>
            <input
              type="radio"
              name="price-filter"
              checked={selectedPrice === r.id}
              onChange={() => setSelectedPrice(selectedPrice === r.id ? '' : r.id)}
            />
            <span>{r.label}</span>
          </label>
        ))}
      </div>

      {allSizes.length > 0 && (
        <div className="fk-filter-group">
          <h4>Size</h4>
          {allSizes.map((s) => (
            <label className="fk-check-row" key={s}>
              <input
                type="checkbox"
                checked={selectedSizes.includes(s)}
                onChange={() => toggleArr(selectedSizes, s, setSelectedSizes)}
              />
              <span>{s}</span>
            </label>
          ))}
        </div>
      )}

      {allColors.length > 0 && (
        <div className="fk-filter-group">
          <h4>Color</h4>
          {allColors.map((c) => (
            <label className="fk-check-row" key={c}>
              <input
                type="checkbox"
                checked={selectedColors.includes(c)}
                onChange={() => toggleArr(selectedColors, c, setSelectedColors)}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      )}

      <div className="fk-filter-group">
        <h4>Availability</h4>
        <label className="fk-check-row">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
          <span>In stock only</span>
        </label>
      </div>
    </>
  );

  return (
    <StoreShell initialProducts={initialProducts} initialCategories={initialCategories}>
      <div className="fk-breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>{initialQuery ? `Search: "${initialQuery}"` : meta.title}</span>
      </div>

      <section className="fk-col-hero" style={{ marginTop: 14 }}>
        <div className="fk-col-hero-inner">
          <span className="fk-kicker">FASIONIK® COLLECTION</span>
          <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 4vw, 44px)' }}>
            {initialQuery ? `Results for "${initialQuery}"` : meta.title}
          </h1>
          <p style={{ margin: 0, color: 'rgba(244,242,236,0.8)', fontSize: 14 }}>
            {meta.desc} ({filtered.length} {filtered.length === 1 ? 'item' : 'items'})
          </p>
        </div>
      </section>

      <div className="fk-col-layout">
        <aside className="fk-filter-sidebar fk-ann-desktop">{filterPanel}</aside>

        <div>
          <div className="fk-col-toolbar">
            <button
              type="button"
              className="button button-light mobile-only"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <SlidersHorizontal size={15} /> Filters
            </button>

            <span style={{ fontSize: 13, color: '#8A8A8A' }}>
              Showing {filtered.length} of {baseProducts.length} pieces
            </span>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'newest' | 'price-asc' | 'price-desc')
              }
              style={{
                padding: '9px 12px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                background: '#FFFFFF',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Sort: Price Low to High</option>
              <option value="price-desc">Sort: Price High to Low</option>
            </select>
          </div>

          {filtered.length > 0 ? (
            <div className="fk-grid-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
              {filtered.map((p) => {
                const s = reviewStatsMap.get(p.id);
                return (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wished={wishlist.includes(p.id)}
                    reviewSummary={s ? { avg: s.sum / s.count, count: s.count } : null}
                    onNotify={notify}
                  />
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '56px 20px', background: '#F4F2EC', borderRadius: 12 }}>
              <h3 style={{ margin: '0 0 8px' }}>No matching pieces found</h3>
              <p style={{ margin: '0 0 18px', fontSize: 13, color: '#8A8A8A' }}>
                Try clearing one of your active filters or browsing all drops.
              </p>
              <button type="button" className="button button-dark" onClick={clearFilters}>
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="drawer-backdrop left" onClick={() => setMobileFiltersOpen(false)}>
          <aside className="cart-drawer left-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Filter Collection</h2>
              <button type="button" className="icon-btn" onClick={() => setMobileFiltersOpen(false)}>
                <X />
              </button>
            </div>
            <div style={{ overflowY: 'auto', flex: 1, paddingTop: 12 }}>{filterPanel}</div>
            <button
              type="button"
              className="button button-dark"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {filtered.length} Results
            </button>
          </aside>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check size={16} /> {toast}
        </div>
      )}
    </StoreShell>
  );
}
