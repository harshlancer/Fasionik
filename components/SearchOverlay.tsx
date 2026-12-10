'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Clock, Search, TrendingUp, X } from 'lucide-react';
import { isVideoUrl, type Product } from '@/lib/products';
import type { CategoryItem } from '@/lib/categories';
import { money } from '@/lib/cart';

const RECENT_SEARCH_KEY = 'fasionik_recent_searches_v1';
const TRENDING_TERMS = ['Oversized', 'Hoodie', 'Graphic Tee', 'Long Sleeve', 'Tote'];

export default function SearchOverlay({
  open,
  onClose,
  products,
  categories,
  loadingCatalog = false,
  catalogError = '',
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  categories: CategoryItem[];
  loadingCatalog?: boolean;
  catalogError?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setActiveIdx(-1);
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, [open]);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.status === 'active')
      .filter((p) => {
        const haystack = `${p.name} ${p.description} ${p.category} ${p.tags.join(' ')} ${p.colors.join(' ')} ${p.sku}`.toLowerCase();
        return haystack.includes(q);
      });
  }, [products, query]);

  const visibleResults = results.slice(0, 6);

  const submitSearch = (term = query) => {
    const clean = term.trim();
    if (!clean) return;
    saveRecent(clean);
    onClose();
    router.push(`/collections/all?q=${encodeURIComponent(clean)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (visibleResults.length ? (i + 1) % visibleResults.length : -1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) =>
        visibleResults.length ? (i <= 0 ? visibleResults.length - 1 : i - 1) : -1
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0 && visibleResults[activeIdx]) {
        saveRecent(query || visibleResults[activeIdx].name);
        onClose();
        router.push(`/product/${visibleResults[activeIdx].slug}`);
      } else {
        submitSearch();
      }
    }
  };

  if (!open) return null;

  return (
    <div className="fk-search-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Search FASIONIK">
      <div className="fk-search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="fk-search-input-row">
          <Search size={18} color="#8A8A8A" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search tees, 420 GSM hoodies, oversized, bone, black..."
            aria-label="Search products"
          />
          {query && (
            <button
              type="button"
              className="icon-btn"
              aria-label="Clear search"
              onClick={() => setQuery('')}
            >
              <X size={16} />
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="fk-search-body">
          {catalogError && (
            <p style={{ color: '#C62828', fontSize: 13, margin: 0 }}>{catalogError}</p>
          )}

          {loadingCatalog && (
            <p style={{ color: '#8A8A8A', fontSize: 13, margin: 0 }}>Searching catalog...</p>
          )}

          {!query.trim() ? (
            <>
              {recent.length > 0 && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <p className="eyebrow" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={12} /> Recent Searches
                    </p>
                    <button
                      type="button"
                      style={{ border: 0, background: 'none', fontSize: 11, textDecoration: 'underline', color: '#8A8A8A' }}
                      onClick={() => {
                        setRecent([]);
                        localStorage.removeItem(RECENT_SEARCH_KEY);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="fk-chip-row">
                    {recent.map((term) => (
                      <button key={term} type="button" className="fk-chip" onClick={() => setQuery(term)}>
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <TrendingUp size={12} /> Trending Searches
                </p>
                <div className="fk-chip-row">
                  {TRENDING_TERMS.map((term) => (
                    <button key={term} type="button" className="fk-chip" onClick={() => setQuery(term)}>
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow">Suggested Categories</p>
                <div className="fk-chip-row">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/collections/${cat.slug}`}
                      className="fk-chip"
                      onClick={onClose}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            </>
          ) : visibleResults.length > 0 ? (
            <>
              <div className="fk-search-results">
                {visibleResults.map((p, idx) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    className={idx === activeIdx ? 'fk-search-row active' : 'fk-search-row'}
                    onClick={() => {
                      saveRecent(query);
                      onClose();
                    }}
                  >
                    {isVideoUrl(p.images[0] || '') ? (
                      <video src={p.images[0]} muted playsInline />
                    ) : (
                      <img src={p.images[0] || ''} alt={p.name} />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: 'block', fontSize: 14 }}>{p.name}</b>
                      <span style={{ fontSize: 12, color: '#8A8A8A' }}>
                        {p.category} · {money(p.price)}
                      </span>
                    </div>
                    <ArrowRight size={15} color="#8A8A8A" />
                  </Link>
                ))}
              </div>
              <button
                type="button"
                className="button button-dark"
                onClick={() => submitSearch()}
              >
                View all {results.length} result{results.length === 1 ? '' : 's'} <ArrowRight size={15} />
              </button>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 10px' }}>
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#8A8A8A' }}>
                No pieces matched &ldquo;{query.trim()}&rdquo;.
              </p>
              <Link href="/collections/all" className="button button-light" onClick={onClose}>
                Browse all products
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
