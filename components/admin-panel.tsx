'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, LogOut, Plus, Upload, X } from 'lucide-react';
import { isVideoUrl, type Product } from '@/lib/products';
import {
  DEFAULT_CATEGORY_NAME,
  inferCategoryFromName,
  starterCategories,
  type CategoryItem,
} from '@/lib/categories';
import { DEFAULT_AD_STRIP, type AdStripConfig } from '@/lib/ad-strip';
import { DEFAULT_STOREFRONT_CMS, type StorefrontCmsConfig } from '@/lib/storefront';
import type { NewsletterSubscriber, Order, OrderStatus } from '@/lib/storage';

type AdminUser = { id: string; name: string; email: string; role: 'customer' | 'admin' };

const blankProduct: Product = {
  id: '',
  name: '',
  slug: '',
  price: 0,
  category: 'Graphic tees',
  description: '',
  images: [],
  colors: ['Black'],
  sizes: ['S', 'M', 'L', 'XL'],
  tags: [],
  featured: false,
  status: 'active',
  sku: '',
  provider: 'Manual / TBD',
  providerUrl: '',
  stock: 10,
};

export default function AdminPanel({
  initialUser = null,
  initialProducts = [],
  initialOrders = [],
  initialCategories = starterCategories,
  initialAdStrip = DEFAULT_AD_STRIP,
}: {
  initialUser?: AdminUser | null;
  initialProducts?: Product[];
  initialOrders?: Order[];
  initialCategories?: CategoryItem[];
  initialAdStrip?: AdStripConfig;
}) {
  const [user, setUser] = useState<AdminUser | null>(initialUser);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [categories, setCategories] = useState<CategoryItem[]>(
    initialCategories.length ? initialCategories : starterCategories
  );
  const [adStrip, setAdStrip] = useState<AdStripConfig>(initialAdStrip);
  const [cms, setCms] = useState<StorefrontCmsConfig>(DEFAULT_STOREFRONT_CMS);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [tab, setTab] = useState<
    'overview' | 'products' | 'categories' | 'orders' | 'adstrip' | 'cms' | 'settings'
  >('products');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Product>(blankProduct);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const loadProducts = async () => {
    const [prodRes, ordRes, catRes, adRes, cmsRes, newsRes] = await Promise.all([
      fetch('/api/products?all=1', { cache: 'no-store' }),
      fetch('/api/orders', { cache: 'no-store' }),
      fetch('/api/categories', { cache: 'no-store' }),
      fetch('/api/ad-strip', { cache: 'no-store' }),
      fetch('/api/storefront-config', { cache: 'no-store' }),
      fetch('/api/newsletter', { cache: 'no-store' }),
    ]);
    if (cmsRes.ok) {
      const cmsData = await cmsRes.json();
      if (cmsData.cms) setCms(cmsData.cms);
    }
    if (newsRes.ok) {
      const newsData = await newsRes.json();
      if (Array.isArray(newsData.subscribers)) setSubscribers(newsData.subscribers);
    }
    if (prodRes.ok) {
      const data = await prodRes.json();
      setProducts(data.products || []);
    }
    if (ordRes.ok) {
      const ordData = await ordRes.json();
      setOrders(ordData.orders || []);
    }
    if (catRes.ok) {
      const catData = await catRes.json();
      if (Array.isArray(catData.categories) && catData.categories.length) {
        setCategories(catData.categories);
      }
    }
    if (adRes.ok) {
      const adData = await adRes.json();
      if (adData.adStrip) setAdStrip(adData.adStrip);
    }
  };

  const persistAdStrip = async (next: AdStripConfig, msg = 'Sidebar ad strip saved') => {
    setAdStrip(next);
    const res = await fetch('/api/ad-strip', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adStrip: next }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.adStrip) setAdStrip(data.adStrip);
      notify(msg);
    } else {
      notify('Failed to save ad strip');
    }
  };

  const persistCategories = async (next: CategoryItem[], msg = 'Categories updated') => {
    setCategories(next);
    const res = await fetch('/api/categories', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categories: next }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.categories)) setCategories(data.categories);
      notify(msg);
    } else {
      notify('Failed to save categories');
    }
  };

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      notify(`Order ${id} marked ${status}`);
    }
  };

  const persistProducts = async (next: Product[], msg = 'Changes saved') => {
    setProducts(next);
    const res = await fetch('/api/products', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: next }),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products);
      notify(msg);
    } else {
      notify('Failed to save changes');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword, role: 'admin' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setUser(data.user);
      setAuthPassword('');
      await loadProducts();
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setProducts([]);
  };

  const padSlots = (imgs: string[]) => {
    const next = [...imgs];
    while (next.length < 4) next.push('');
    return next;
  };

  const startForm = (p?: Product) => {
    setCategoryTouched(Boolean(p));
    if (p) {
      setEditing(p);
      setForm({
        ...p,
        images: padSlots(p.images),
        colors: [...p.colors],
        sizes: [...p.sizes],
        tags: [...p.tags],
      });
    } else {
      setEditing(null);
      setForm({ ...blankProduct, id: crypto.randomUUID(), images: ['', '', '', ''] });
    }
    setImageUrlInput('');
    setFormOpen(true);
  };

  const updateField = <K extends keyof Product>(key: K, val: Product[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const uploadFiles = async (files: FileList): Promise<string[] | null> => {
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Upload failed');
        return null;
      }
      return (data.urls || []) as string[];
    } catch {
      notify('Upload failed');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const urls = await uploadFiles(files);
    e.target.value = '';
    if (!urls) return;
    const next = [...form.images];
    let u = 0;
    for (let i = 0; i < next.length && u < urls.length; i++) {
      if (!next[i].trim()) {
        next[i] = urls[u++];
      }
    }
    while (u < urls.length) {
      next.push(urls[u++]);
    }
    updateField('images', next);
    notify(`${urls.length} image${urls.length === 1 ? '' : 's'} uploaded`);
  };

  const handleSlotUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const urls = await uploadFiles(files);
    e.target.value = '';
    if (!urls || !urls[0]) return;
    const next = [...form.images];
    next[idx] = urls[0];
    updateField('images', next);
    notify(`Photo ${idx + 1} updated`);
  };

  const updateSlotUrl = (idx: number, val: string) => {
    const next = [...form.images];
    next[idx] = val;
    updateField('images', next);
  };

  const addImageSlot = () => {
    updateField('images', [...form.images, '']);
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    const next = [...form.images];
    const emptyIdx = next.findIndex((x) => !x.trim());
    if (emptyIdx >= 0) next[emptyIdx] = trimmed;
    else next.push(trimmed);
    updateField('images', next);
    setImageUrlInput('');
  };

  const removeImageAt = (idx: number) => {
    if (form.images.length > 4) {
      updateField(
        'images',
        form.images.filter((_, i) => i !== idx)
      );
    } else {
      const next = [...form.images];
      next[idx] = '';
      updateField('images', next);
    }
  };

  const makeMainImage = (idx: number) => {
    if (idx === 0 || !form.images[idx]) return;
    const next = [...form.images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    updateField('images', next);
  };

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      form.slug.trim() ||
      form.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const product: Product = {
      ...form,
      slug,
      images: form.images.map((x) => x.trim()).filter(Boolean),
      stock: Math.max(0, Number(form.stock) || 0),
    };
    const next = editing
      ? products.map((x) => (x.id === product.id ? product : x))
      : [product, ...products];
    setFormOpen(false);
    setEditing(null);
    await persistProducts(next, editing ? 'Product updated' : 'Product added');
  };

  const removeProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    await persistProducts(
      products.filter((p) => p.id !== id),
      'Product deleted'
    );
  };

  const updateStock = async (id: string, stock: number) => {
    const clamped = Math.max(0, Math.floor(stock));
    const next = products.map((p) => (p.id === id ? { ...p, stock: clamped } : p));
    await persistProducts(next, 'Stock updated');
  };

  if (!user) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div className="auth-top">
            <Link className="wordmark" href="/">
              <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
            </Link>
            <Link href="/" className="admin-link">
              Back to store
            </Link>
          </div>

          <p className="eyebrow">FASIONIK STUDIO / ADMIN ACCESS</p>
          <h1>Admin sign in.</h1>
          <p className="auth-sub">
            Sign in with an authorized admin account to manage inventory, orders, and media.
          </p>

          <form className="auth-form" onSubmit={handleAuth}>
            <label>
              Admin email
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@fasionik.com"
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
              {authLoading ? 'Please wait...' : 'Enter control room'}
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className="fk-announcement">
        FASIONIK® STUDIO · Live Inventory, Orders &amp; Storefront Control
      </div>
      <header className="fk-header">
        <Link href="/">
          <img src="/fasionik-logo.png" alt="FASIONIK" className="brand-logo" />
        </Link>
        <div className="fk-header-right">
          <span className="admin-user-tag">Admin: {user.name}</span>
          <Link href="/" className="admin-link">
            View storefront
          </Link>
          <button className="admin-link" onClick={handleLogout}>
            <LogOut size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Sign out
          </button>
        </div>
      </header>

      <section className="admin">
        <div className="admin-head">
          <div>
            <p className="eyebrow">FASIONIK STUDIO / CONTROL ROOM</p>
            <h1>
              Product <em>desk.</em>
            </h1>
            <p>Update stock, upload product images, and publish to the storefront.</p>
          </div>
          <Link className="button button-dark" href="/">
            View storefront <ArrowRight size={16} />
          </Link>
        </div>

        <div className="admin-tabs">
          <button
            className={tab === 'overview' ? 'selected' : ''}
            onClick={() => setTab('overview')}
          >
            Overview
          </button>
          <button
            className={tab === 'products' ? 'selected' : ''}
            onClick={() => setTab('products')}
          >
            Products ({products.length})
          </button>
          <button
            className={tab === 'categories' ? 'selected' : ''}
            onClick={() => setTab('categories')}
          >
            Categories ({categories.length})
          </button>
          <button
            className={tab === 'orders' ? 'selected' : ''}
            onClick={() => setTab('orders')}
          >
            Orders ({orders.length})
          </button>
          <button
            className={tab === 'adstrip' ? 'selected' : ''}
            onClick={() => setTab('adstrip')}
          >
            Ad strip
          </button>
          <button
            className={tab === 'cms' ? 'selected' : ''}
            onClick={() => {
              setTab('cms');
              void loadProducts();
            }}
          >
            Storefront CMS
          </button>
          <button
            className={tab === 'settings' ? 'selected' : ''}
            onClick={() => setTab('settings')}
          >
            POD &amp; workflow
          </button>
        </div>

        {tab === 'overview' ? (
          <div className="admin-overview">
            <div className="overview-grid">
              <div className="stat-card">
                <span className="eyebrow">TOTAL REVENUE</span>
                <strong>
                  ₹{orders.reduce((sum, o) => sum + o.total, 0).toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="stat-card">
                <span className="eyebrow">ORDERS</span>
                <strong>{orders.length}</strong>
              </div>
              <div className="stat-card">
                <span className="eyebrow">ACTIVE PRODUCTS</span>
                <strong>{products.filter((p) => p.status === 'active').length}</strong>
              </div>
              <div className="stat-card">
                <span className="eyebrow">LOW STOCK (≤ 5)</span>
                <strong>{products.filter((p) => p.stock <= 5).length}</strong>
              </div>
            </div>
          </div>
        ) : tab === 'products' ? (
          <>
            <div className="admin-toolbar">
              <div>
                <h2>Inventory &amp; catalogue</h2>
                <p>Adjust stock inline or edit product photos and details.</p>
              </div>
              <button className="button button-dark" onClick={() => startForm()}>
                <Plus size={16} /> Add product
              </button>
            </div>

            {formOpen && (
              <form className="product-form" onSubmit={saveForm}>
                <div className="form-head">
                  <h3>{editing ? 'Edit product' : 'New product'}</h3>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      setFormOpen(false);
                      setEditing(null);
                    }}
                  >
                    <X />
                  </button>
                </div>

                <div className="form-grid">
                  <label>
                    Product name
                    <input
                      required
                      value={form.name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          name: nextName,
                          category:
                            !editing && !categoryTouched
                              ? inferCategoryFromName(nextName, categories)
                              : prev.category,
                        }));
                      }}
                      placeholder="e.g. Heavyweight Hoodie"
                    />
                  </label>
                  <label>
                    Slug
                    <input
                      value={form.slug}
                      onChange={(e) => updateField('slug', e.target.value)}
                      placeholder="auto-generated if blank"
                    />
                  </label>
                  <label>
                    Price (INR ₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.price}
                      onChange={(e) => updateField('price', Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Stock quantity
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={form.stock}
                      onChange={(e) => updateField('stock', Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Compare-at price
                    <input
                      type="number"
                      min="0"
                      value={form.compareAt || ''}
                      onChange={(e) =>
                        updateField(
                          'compareAt',
                          e.target.value ? Number(e.target.value) : undefined
                        )
                      }
                    />
                  </label>
                  <label>
                    Category <small>(auto-detected from name or select)</small>
                    <select
                      required
                      value={form.category}
                      onChange={(e) => {
                        setCategoryTouched(true);
                        updateField('category', e.target.value);
                      }}
                    >
                      <option value="" disabled>
                        Select a category...
                      </option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      <option value={DEFAULT_CATEGORY_NAME}>{DEFAULT_CATEGORY_NAME}</option>
                    </select>
                  </label>
                  <label>
                    SKU
                    <input
                      value={form.sku}
                      onChange={(e) => updateField('sku', e.target.value)}
                    />
                  </label>
                  <label>
                    Status
                    <select
                      value={form.status}
                      onChange={(e) =>
                        updateField('status', e.target.value as 'active' | 'draft')
                      }
                    >
                      <option value="draft">Draft</option>
                      <option value="active">Published</option>
                    </select>
                  </label>
                  <label className="wide">
                    Description
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) => updateField('description', e.target.value)}
                    />
                  </label>

                  <div className="wide image-manager">
                    <div className="image-manager-head">
                      <div>
                        <span className="field-label">
                          Product gallery ({form.images.filter((x) => x.trim()).length} /{' '}
                          {form.images.length} photos)
                        </span>
                        <small>
                          Upload 4 or more product photos or videos (MP4/WebM) — main, alternate, detail, lifestyle.
                        </small>
                      </div>
                      <div className="image-head-btns">
                        <label className="upload-btn">
                          <Upload size={14} />
                          {uploading ? 'Uploading...' : 'Bulk upload media'}
                          <input
                            type="file"
                            accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg"
                            multiple
                            hidden
                            disabled={uploading}
                            onChange={handleFileUpload}
                          />
                        </label>
                        <button
                          type="button"
                          className="button button-light add-slot-btn"
                          onClick={addImageSlot}
                        >
                          <Plus size={14} /> Add more media
                        </button>
                      </div>
                    </div>

                    <div className="image-slots-grid">
                      {form.images.map((src, idx) => {
                        const slotLabels = [
                          '01 · Main photo',
                          '02 · Back / Alt',
                          '03 · Detail shot',
                          '04 · Lifestyle / Fit',
                        ];
                        const label = slotLabels[idx] || `0${idx + 1} · Extra photo`;
                        return (
                          <div className="image-slot-card" key={idx}>
                            <div className="slot-head">
                              <span>{label}</span>
                              <div className="slot-head-actions">
                                {idx > 0 && src.trim() && (
                                  <button
                                    type="button"
                                    className="slot-link"
                                    onClick={() => makeMainImage(idx)}
                                  >
                                    Make main
                                  </button>
                                )}
                                {(src.trim() || form.images.length > 4) && (
                                  <button
                                    type="button"
                                    className="slot-remove"
                                    aria-label="Remove image"
                                    onClick={() => removeImageAt(idx)}
                                  >
                                    <X size={12} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {src.trim() ? (
                              <div className="slot-preview">
                                {isVideoUrl(src) ? (
                                  <video src={src} muted loop playsInline autoPlay />
                                ) : (
                                  <img src={src} alt={label} />
                                )}
                                <label className="slot-replace">
                                  Replace
                                  <input
                                    type="file"
                                    accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg"
                                    hidden
                                    disabled={uploading}
                                    onChange={(e) => handleSlotUpload(idx, e)}
                                  />
                                </label>
                              </div>
                            ) : (
                              <label className="slot-dropzone">
                                <Upload size={18} />
                                <span>{uploading ? 'Uploading...' : 'Upload photo / video'}</span>
                                <input
                                  type="file"
                                  accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg"
                                  hidden
                                  disabled={uploading}
                                  onChange={(e) => handleSlotUpload(idx, e)}
                                />
                              </label>
                            )}

                            <input
                              type="url"
                              className="slot-url-input"
                              value={src}
                              onChange={(e) => updateSlotUrl(idx, e.target.value)}
                              placeholder="Or paste image / video URL..."
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <label>
                    Colors <small>Comma separated</small>
                    <input
                      value={form.colors.join(', ')}
                      onChange={(e) =>
                        updateField(
                          'colors',
                          e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean)
                        )
                      }
                    />
                  </label>
                  <label>
                    Sizes <small>Comma separated</small>
                    <input
                      value={form.sizes.join(', ')}
                      onChange={(e) =>
                        updateField(
                          'sizes',
                          e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean)
                        )
                      }
                    />
                  </label>
                  <label>
                    Tags <small>Comma separated</small>
                    <input
                      value={form.tags.join(', ')}
                      onChange={(e) =>
                        updateField(
                          'tags',
                          e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean)
                        )
                      }
                    />
                  </label>
                  <label>
                    POD provider
                    <input
                      value={form.provider}
                      onChange={(e) => updateField('provider', e.target.value)}
                    />
                  </label>
                  <label className="wide">
                    POD product URL
                    <input
                      value={form.providerUrl}
                      onChange={(e) => updateField('providerUrl', e.target.value)}
                      placeholder="https://..."
                    />
                  </label>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => updateField('featured', e.target.checked)}
                    />
                    Featured on storefront
                  </label>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="button button-light"
                    onClick={() => {
                      setFormOpen(false);
                      setEditing(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button className="button button-dark" type="submit">
                    Save product <Check size={16} />
                  </button>
                </div>
              </form>
            )}

            <div className="admin-list">
              {products.map((p) => (
                <div className="admin-row" key={p.id}>
                  {isVideoUrl(p.images[0] || '') ? (
                    <video src={p.images[0]} muted loop playsInline autoPlay />
                  ) : (
                    <img src={p.images[0] || ''} alt="" />
                  )}
                  <div className="admin-product">
                    <b>{p.name}</b>
                    <small>
                      {p.sku || 'No SKU'} · {p.category} · {p.images.length} photo
                      {p.images.length === 1 ? '' : 's'}
                    </small>
                  </div>
                  <div className="stock-control" title="Update stock">
                    <span>Stock</span>
                    <button
                      type="button"
                      onClick={() => updateStock(p.id, p.stock - 1)}
                      aria-label="Decrease stock"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={p.stock}
                      onChange={(e) => updateStock(p.id, Number(e.target.value))}
                    />
                    <button
                      type="button"
                      onClick={() => updateStock(p.id, p.stock + 1)}
                      aria-label="Increase stock"
                    >
                      +
                    </button>
                  </div>
                  <strong>₹{p.price.toLocaleString('en-IN')}</strong>
                  <button
                    type="button"
                    className={p.status === 'active' ? 'status live' : 'status'}
                    title="Click to toggle Published / Draft"
                    onClick={() =>
                      persistProducts(
                        products.map((x) =>
                          x.id === p.id
                            ? { ...x, status: x.status === 'active' ? 'draft' : 'active' }
                            : x
                        ),
                        p.status === 'active' ? 'Moved to Draft' : 'Published to storefront'
                      )
                    }
                  >
                    {p.status === 'active' ? 'Published' : 'Draft (click to publish)'}
                  </button>
                  <button onClick={() => startForm(p)}>Edit</button>
                  <button className="delete" onClick={() => removeProduct(p.id)}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : tab === 'categories' ? (
          <div className="admin-categories">
            <div className="admin-toolbar">
              <div>
                <h2>Manage categories</h2>
                <p>Add or remove storefront categories and update their cover photos.</p>
              </div>
            </div>

            <form
              className="product-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmed = newCatName.trim();
                if (!trimmed) return;
                if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
                  notify('Category already exists');
                  return;
                }
                const next: CategoryItem[] = [
                  ...categories,
                  {
                    id: `cat-${Date.now()}`,
                    name: trimmed,
                    slug: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    image:
                      newCatImage.trim() ||
                      'https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=900',
                    sortOrder: categories.length + 1,
                  },
                ];
                setNewCatName('');
                setNewCatImage('');
                await persistCategories(next, `Added "${trimmed}" category`);
              }}
            >
              <div className="form-grid">
                <label>
                  New category name
                  <input
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Oversized Tees, Cargo Pants"
                  />
                </label>
                <label>
                  Category image URL (or upload below)
                  <div className="url-adder">
                    <input
                      value={newCatImage}
                      onChange={(e) => setNewCatImage(e.target.value)}
                      placeholder="https://..."
                    />
                    <label className="upload-btn" style={{ whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={uploading}
                        onChange={async (e) => {
                          if (!e.target.files?.length) return;
                          const urls = await uploadFiles(e.target.files);
                          e.target.value = '';
                          if (urls?.[0]) setNewCatImage(urls[0]);
                        }}
                      />
                    </label>
                  </div>
                </label>
              </div>
              <div className="form-actions">
                <button className="button button-dark" type="submit">
                  <Plus size={16} /> Add category
                </button>
              </div>
            </form>

            <div className="admin-list">
              {categories.map((c) => (
                <div className="admin-row" key={c.id}>
                  <img src={c.image || ''} alt={c.name} />
                  <div className="admin-product">
                    <b>{c.name}</b>
                    <small>
                      {products.filter((p) => p.category.toLowerCase() === c.name.toLowerCase()).length}{' '}
                      product(s)
                    </small>
                  </div>
                  <label className="upload-btn" style={{ padding: '7px 11px', fontSize: 10 }}>
                    <Upload size={12} /> Change image
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={uploading}
                      onChange={async (e) => {
                        if (!e.target.files?.length) return;
                        const urls = await uploadFiles(e.target.files);
                        e.target.value = '';
                        if (urls?.[0]) {
                          await persistCategories(
                            categories.map((x) => (x.id === c.id ? { ...x, image: urls[0] } : x)),
                            `Updated ${c.name} image`
                          );
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="delete"
                    onClick={async () => {
                      if (!confirm(`Delete category "${c.name}"?`)) return;
                      await persistCategories(
                        categories.filter((x) => x.id !== c.id),
                        `Removed "${c.name}"`
                      );
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'orders' ? (
          <div className="admin-orders">
            <div className="admin-toolbar">
              <div>
                <h2>Customer orders</h2>
                <p>Track orders placed via guest checkout and update fulfillment status.</p>
              </div>
            </div>
            {orders.length ? (
              <div className="admin-list">
                {orders.map((o) => (
                  <div className="admin-row order-row" key={o.id}>
                    <div className="admin-product">
                      <b>
                        {o.id} · {o.customerName}
                      </b>
                      <small>
                        {o.customerEmail} · {o.customerPhone} · {o.paymentMethod}
                      </small>
                      <small>
                        {o.items.map((it) => `${it.qty}× ${it.name} (${it.size})`).join(', ')}
                      </small>
                      <small>{o.shippingAddress}</small>
                    </div>
                    <strong>₹{o.total.toLocaleString('en-IN')}</strong>
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="order-status-select"
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </div>
                ))}
              </div>
            ) : (
              <div className="workflow">
                <p>No orders yet. Orders placed from storefront checkout will appear here.</p>
              </div>
            )}
          </div>
        ) : tab === 'adstrip' ? (
          <div className="admin-adstrip">
            <div className="admin-toolbar">
              <div>
                <h2>Sidebar moving ad strip</h2>
                <p>
                  Customize the vertical moving strip on the storefront. Defaults to your website
                  logo.
                </p>
              </div>
              <button
                type="button"
                className="button button-light"
                onClick={() => persistAdStrip(DEFAULT_AD_STRIP, 'Reset to default logo strip')}
              >
                Reset to logo default
              </button>
            </div>

            <form
              className="product-form"
              onSubmit={async (e) => {
                e.preventDefault();
                await persistAdStrip(adStrip);
              }}
            >
              <div className="form-grid">
                <label className="check-label wide">
                  <input
                    type="checkbox"
                    checked={adStrip.enabled}
                    onChange={(e) => setAdStrip({ ...adStrip, enabled: e.target.checked })}
                  />
                  Show moving sidebar strip on storefront
                </label>
                <label>
                  Display mode
                  <select
                    value={adStrip.mode}
                    onChange={(e) =>
                      setAdStrip({
                        ...adStrip,
                        mode: e.target.value as AdStripConfig['mode'],
                      })
                    }
                  >
                    <option value="logo">Website Logo (Default)</option>
                    <option value="text">Sale / Promo Text</option>
                    <option value="image">Custom Ad Image</option>
                  </select>
                </label>
                <label>
                  Strip theme
                  <select
                    value={adStrip.theme}
                    onChange={(e) =>
                      setAdStrip({
                        ...adStrip,
                        theme: e.target.value as AdStripConfig['theme'],
                      })
                    }
                  >
                    <option value="bone">Bone (#F4F2EC)</option>
                    <option value="black">Jet Black (#101010)</option>
                    <option value="lime">Acid Lime (#C8FF00)</option>
                  </select>
                </label>
                <label className="wide">
                  Promo / Sale text <small>(shown when mode is Sale / Promo Text)</small>
                  <input
                    value={adStrip.text}
                    onChange={(e) => setAdStrip({ ...adStrip, text: e.target.value })}
                    placeholder="e.g. FLAT 20% OFF · WINTER DROP SALE"
                  />
                </label>
                <label>
                  Click destination link
                  <input
                    value={adStrip.link}
                    onChange={(e) => setAdStrip({ ...adStrip, link: e.target.value })}
                    placeholder="#shop or /product/..."
                  />
                </label>
                <label>
                  Custom image / logo URL
                  <div className="url-adder">
                    <input
                      value={adStrip.image}
                      onChange={(e) => setAdStrip({ ...adStrip, image: e.target.value })}
                      placeholder="/fasionik-logo.png"
                    />
                    <label className="upload-btn" style={{ whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={uploading}
                        onChange={async (e) => {
                          if (!e.target.files?.length) return;
                          const urls = await uploadFiles(e.target.files);
                          e.target.value = '';
                          if (urls?.[0]) {
                            setAdStrip({ ...adStrip, mode: 'image', image: urls[0] });
                          }
                        }}
                      />
                    </label>
                  </div>
                </label>
              </div>
              <div className="form-actions">
                <button className="button button-dark" type="submit">
                  Save ad strip <Check size={16} />
                </button>
              </div>
            </form>
          </div>
        ) : tab === 'cms' ? (
          <div>
            <div className="admin-toolbar">
              <div>
                <h2>Announcement Bar &amp; Offers CMS</h2>
                <p>Control the top promotional bar, live drop offers, and newsletter signups.</p>
              </div>
            </div>
            <form
              className="product-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/storefront-config', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cms }),
                });
                if (res.ok) {
                  const data = await res.json();
                  setCms(data.cms);
                  notify('Storefront CMS saved');
                } else {
                  notify('Failed to save Storefront CMS');
                }
              }}
            >
              <div className="form-head">
                <h3>Announcement Bar</h3>
              </div>
              <div className="form-grid">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={cms.announcement.enabled}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, enabled: e.target.checked },
                      })
                    }
                  />
                  Show announcement bar
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={cms.announcement.dismissible}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, dismissible: e.target.checked },
                      })
                    }
                  />
                  Allow customers to dismiss
                </label>
                <label className="wide">
                  Desktop announcement text
                  <input
                    value={cms.announcement.desktopText}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, desktopText: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="wide">
                  Mobile announcement text
                  <input
                    value={cms.announcement.mobileText}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, mobileText: e.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  CTA button label
                  <input
                    value={cms.announcement.ctaLabel}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, ctaLabel: e.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  CTA link
                  <input
                    value={cms.announcement.ctaHref}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        announcement: { ...cms.announcement, ctaHref: e.target.value },
                      })
                    }
                  />
                </label>
              </div>

              <div className="form-head" style={{ marginTop: 24 }}>
                <h3>Active Offers ({cms.offers.length})</h3>
                <button
                  type="button"
                  className="button button-light"
                  onClick={() =>
                    setCms({
                      ...cms,
                      offers: [
                        ...cms.offers,
                        {
                          id: `offer-${Date.now()}`,
                          tag: 'DROP OFFER',
                          title: '',
                          description: '',
                          code: '',
                          ctaLabel: 'Shop collection',
                          ctaHref: '/collections/all',
                        },
                      ],
                    })
                  }
                >
                  <Plus size={14} /> Add offer
                </button>
              </div>

              {cms.offers.map((offer, idx) => (
                <div
                  key={offer.id}
                  style={{
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: 14,
                    marginBottom: 12,
                  }}
                >
                  <div className="form-grid">
                    <label>
                      Tag
                      <input
                        value={offer.tag}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, tag: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Coupon code (optional)
                      <input
                        value={offer.code || ''}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, code: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="wide">
                      Offer title
                      <input
                        required
                        value={offer.title}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, title: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="wide">
                      Description
                      <input
                        value={offer.description}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, description: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      CTA label
                      <input
                        value={offer.ctaLabel}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, ctaLabel: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      CTA link
                      <input
                        value={offer.ctaHref}
                        onChange={(e) =>
                          setCms({
                            ...cms,
                            offers: cms.offers.map((o, i) =>
                              i === idx ? { ...o, ctaHref: e.target.value } : o
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="admin-link"
                    style={{ color: '#C62828', marginTop: 8 }}
                    onClick={() =>
                      setCms({
                        ...cms,
                        offers: cms.offers.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    Remove offer
                  </button>
                </div>
              ))}

              <div className="form-actions">
                <button className="button button-dark" type="submit">
                  Save Storefront CMS <Check size={16} />
                </button>
              </div>
            </form>

            <div className="admin-list" style={{ padding: 20 }}>
              <h3 style={{ margin: '0 0 10px' }}>Newsletter Subscribers ({subscribers.length})</h3>
              {subscribers.length > 0 ? (
                subscribers.map((s) => (
                  <div className="admin-row" key={s.email}>
                    <b>{s.email}</b>
                    <small style={{ color: '#8A8A8A' }}>
                      {new Date(s.subscribedAt).toLocaleDateString('en-IN')}
                    </small>
                  </div>
                ))
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#8A8A8A' }}>
                  No newsletter subscribers yet.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="workflow">
            <h2>Print-on-demand, without the lock-in.</h2>
            <p>
              This store is provider-agnostic. Upload product photos directly or paste hosted
              mockup URLs from whichever POD supplier you choose.
            </p>
            <div className="workflow-steps">
              <div>
                <span>01</span>
                <h3>Choose a fulfiller</h3>
                <p>
                  Compare product blanks, print quality, shipping destinations and base costs before
                  committing.
                </p>
              </div>
              <div>
                <span>02</span>
                <h3>Create your design</h3>
                <p>
                  Upload artwork to the POD dashboard and generate mockups for each garment color
                  and angle.
                </p>
              </div>
              <div>
                <span>03</span>
                <h3>Add it here</h3>
                <p>
                  Upload product images, set stock levels, retail price, sizes, and publish to the
                  storefront.
                </p>
              </div>
              <div>
                <span>04</span>
                <h3>Connect checkout + orders</h3>
                <p>
                  Before launch, connect payments, shipping/tax rules and order forwarding or
                  provider API automation.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </main>
  );
}
