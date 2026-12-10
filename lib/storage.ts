import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { starterProducts, type Product } from './products';
import {
  DEFAULT_CATEGORY_NAME,
  inferCategoryFromName,
  starterCategories,
  type CategoryItem,
} from './categories';
import { DEFAULT_AD_STRIP, type AdStripConfig } from './ad-strip';
import { getSupabaseAdmin } from './supabase';

export type UserRole = 'customer' | 'admin';

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type OrderItem = {
  id: string;
  name: string;
  size: string;
  color: string;
  qty: number;
  price: number;
  image?: string;
};

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cod';

export type Order = {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus?: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
};

const SEED_DATA_DIR = path.join(process.cwd(), 'data');
const DATA_DIR =
  process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    ? path.join(os.tmpdir(), 'fasionik-data')
    : SEED_DATA_DIR;
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

export const DEFAULT_ADMIN = {
  id: 'default-admin-1',
  name: 'Fasionik Admin',
  email: (process.env.ADMIN_EMAIL || 'admin@fasionik.com').trim().toLowerCase(),
  password: process.env.ADMIN_PASSWORD || 'admin123',
  role: 'admin' as const,
};

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function mapDbProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    price: Number(row.price || 0),
    compareAt: row.compare_at ? Number(row.compare_at) : undefined,
    category: String(row.category || ''),
    description: String(row.description || ''),
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    colors: Array.isArray(row.colors) ? (row.colors as string[]) : [],
    sizes: Array.isArray(row.sizes) ? (row.sizes as string[]) : [],
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    featured: Boolean(row.featured),
    status: row.status === 'active' ? 'active' : 'draft',
    sku: String(row.sku || ''),
    provider: String(row.provider || 'Manual / TBD'),
    providerUrl: String(row.provider_url || ''),
    stock: Number(row.stock || 0),
  };
}

function toDbProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Math.round(Number(p.price) || 0),
    compare_at: p.compareAt ? Math.round(Number(p.compareAt)) : null,
    category: p.category,
    description: p.description,
    images: p.images,
    colors: p.colors,
    sizes: p.sizes,
    tags: p.tags,
    featured: p.featured,
    status: p.status,
    sku: p.sku,
    provider: p.provider,
    provider_url: p.providerUrl,
    stock: Math.max(0, Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0),
  };
}

export async function getProducts(): Promise<Product[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && data) {
      if (data.length === 0) {
        await sb.from('products').upsert(starterProducts.map(toDbProduct));
        return starterProducts;
      }
      return data.map((row) => mapDbProduct(row as Record<string, unknown>));
    }
  }

  await ensureDataDir();
  try {
    const raw = await fs.readFile(PRODUCTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Product[];
    return parsed.map((p) => ({ ...p, stock: typeof p.stock === 'number' ? p.stock : 0 }));
  } catch {
    try {
      const seedRaw = await fs.readFile(path.join(SEED_DATA_DIR, 'products.json'), 'utf8');
      const parsed = JSON.parse(seedRaw) as Product[];
      await fs.writeFile(PRODUCTS_FILE, JSON.stringify(parsed, null, 2), 'utf8');
      return parsed;
    } catch {
      await fs.writeFile(PRODUCTS_FILE, JSON.stringify(starterProducts, null, 2), 'utf8');
      return starterProducts;
    }
  }
}

export async function saveProducts(products: Product[]): Promise<Product[]> {
  const categories = await getCategories();
  const normalized = products.map((p) => {
    const rawCat = (p.category || '').trim();
    const resolvedCat =
      rawCat || inferCategoryFromName(p.name, categories) || DEFAULT_CATEGORY_NAME;
    return {
      ...p,
      category: resolvedCat,
      stock: Math.max(0, Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0),
    };
  });

  const sb = getSupabaseAdmin();
  if (sb) {
    const ids = normalized.map((p) => p.id);
    if (ids.length) {
      await sb.from('products').upsert(normalized.map(toDbProduct));
      await sb.from('products').delete().not('id', 'in', `(${ids.map((id) => `"${id}"`).join(',')})`);
    }
    return normalized;
  }

  await ensureDataDir();
  await fs.writeFile(PRODUCTS_FILE, JSON.stringify(normalized, null, 2), 'utf8');
  return normalized;
}

export async function getUsers(): Promise<StoredUser[]> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    return JSON.parse(raw) as StoredUser[];
  } catch {
    await fs.writeFile(USERS_FILE, '[]', 'utf8');
    return [];
  }
}

function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<PublicUser> {
  const email = input.email.trim().toLowerCase();
  if (input.role === 'admin' && email === DEFAULT_ADMIN.email) {
    throw new Error('An account with this email already exists.');
  }

  const passwordHash = hashPassword(input.password);
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: existing } = await sb
      .from('users')
      .select('id')
      .eq('email', email)
      .eq('role', input.role)
      .maybeSingle();
    if (existing) throw new Error('An account with this email already exists.');

    const { data, error } = await sb
      .from('users')
      .insert({
        name: input.name.trim(),
        email,
        role: input.role,
        password_hash: passwordHash,
      })
      .select('id, name, email, role')
      .single();
    if (error || !data) throw new Error(error?.message || 'Signup failed.');
    return data as PublicUser;
  }

  const users = await getUsers();
  if (users.some((u) => u.email === email && u.role === input.role)) {
    throw new Error('An account with this email already exists.');
  }
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    role: input.role,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function verifyUser(
  email: string,
  password: string,
  role: UserRole
): Promise<PublicUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  if (
    role === 'admin' &&
    normalizedEmail === DEFAULT_ADMIN.email &&
    password === DEFAULT_ADMIN.password
  ) {
    return {
      id: DEFAULT_ADMIN.id,
      name: DEFAULT_ADMIN.name,
      email: DEFAULT_ADMIN.email,
      role: DEFAULT_ADMIN.role,
    };
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from('users')
      .select('id, name, email, role, password_hash')
      .eq('email', normalizedEmail)
      .eq('role', role)
      .maybeSingle();
    if (!data) return null;
    if (!verifyPassword(password, String(data.password_hash))) return null;
    return {
      id: String(data.id),
      name: String(data.name),
      email: String(data.email),
      role: data.role as UserRole,
    };
  }

  const users = await getUsers();
  const found = users.find((u) => u.email === normalizedEmail && u.role === role);
  if (!found) return null;
  if (!verifyPassword(password, found.passwordHash)) return null;
  return { id: found.id, name: found.name, email: found.email, role: found.role };
}

export async function getOrders(): Promise<Order[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: String(row.id),
        customerName: String(row.customer_name),
        customerEmail: String(row.customer_email),
        customerPhone: String(row.customer_phone || ''),
        shippingAddress: String(row.shipping_address),
        paymentMethod: String(row.payment_method),
        paymentStatus: (row.payment_status as PaymentStatus) || 'pending',
        razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : undefined,
        razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : undefined,
        subtotal: Number(row.subtotal),
        shippingFee: Number(row.shipping_fee),
        total: Number(row.total),
        status: row.status as OrderStatus,
        createdAt: String(row.created_at),
        items: Array.isArray(row.order_items)
          ? row.order_items.map((it: Record<string, unknown>) => ({
              id: String(it.product_id),
              name: String(it.name),
              size: String(it.size),
              color: String(it.color),
              qty: Number(it.qty),
              price: Number(it.price),
              image: it.image ? String(it.image) : undefined,
            }))
          : [],
      }));
    }
  }

  await ensureDataDir();
  try {
    const raw = await fs.readFile(ORDERS_FILE, 'utf8');
    return JSON.parse(raw) as Order[];
  } catch {
    await fs.writeFile(ORDERS_FILE, '[]', 'utf8');
    return [];
  }
}

export async function createOrder(input: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  items: { id: string; size: string; color: string; qty: number }[];
}): Promise<Order> {
  const products = await getProducts();
  const resolvedItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of input.items) {
    const prod = products.find((p) => p.id === item.id && p.status === 'active');
    if (!prod) throw new Error('One or more items are no longer available.');
    if (prod.stock < item.qty) {
      throw new Error(`Insufficient stock for ${prod.name} (${prod.stock} left).`);
    }
    prod.stock = Math.max(0, prod.stock - item.qty);
    subtotal += prod.price * item.qty;
    resolvedItems.push({
      id: prod.id,
      name: prod.name,
      size: item.size,
      color: item.color || prod.colors[0] || 'Default',
      qty: item.qty,
      price: prod.price,
      image: prod.images[0] || '',
    });
  }

  await saveProducts(products);

  const shippingFee = subtotal >= 999 ? 0 : 149;
  const order: Order = {
    id: `FK-${Date.now().toString(36).toUpperCase()}`,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    customerPhone: input.customerPhone.trim(),
    shippingAddress: input.shippingAddress.trim(),
    paymentMethod: input.paymentMethod || 'UPI / Card',
    paymentStatus: 'pending',
    items: resolvedItems,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('orders').insert({
      id: order.id,
      customer_name: order.customerName,
      customer_email: order.customerEmail,
      customer_phone: order.customerPhone,
      shipping_address: order.shippingAddress,
      payment_method: order.paymentMethod,
      payment_status: order.paymentStatus,
      subtotal: order.subtotal,
      shipping_fee: order.shippingFee,
      total: order.total,
      status: order.status,
    });
    await sb.from('order_items').insert(
      resolvedItems.map((it) => ({
        order_id: order.id,
        product_id: it.id,
        name: it.name,
        size: it.size,
        color: it.color,
        qty: it.qty,
        price: it.price,
        image: it.image || null,
      }))
    );
    return order;
  }

  const orders = await getOrders();
  orders.unshift(order);
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('orders').update({ status }).eq('id', id);
    return getOrders();
  }

  const orders = await getOrders();
  const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
  await fs.writeFile(ORDERS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

export async function markOrderPayment(
  id: string,
  paymentStatus: PaymentStatus,
  razorpayOrderId?: string,
  razorpayPaymentId?: string
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb
      .from('orders')
      .update({
        payment_status: paymentStatus,
        ...(razorpayOrderId ? { razorpay_order_id: razorpayOrderId } : {}),
        ...(razorpayPaymentId ? { razorpay_payment_id: razorpayPaymentId } : {}),
      })
      .eq('id', id);
    return;
  }

  const orders = await getOrders();
  const next = orders.map((o) =>
    o.id === id
      ? {
          ...o,
          paymentStatus,
          ...(razorpayOrderId ? { razorpayOrderId } : {}),
          ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
        }
      : o
  );
  await fs.writeFile(ORDERS_FILE, JSON.stringify(next, null, 2), 'utf8');
}

const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');

export async function getCategories(): Promise<CategoryItem[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data) {
      if (data.length === 0) {
        await sb.from('categories').upsert(
          starterCategories.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            image: c.image,
            sort_order: c.sortOrder,
          }))
        );
        return starterCategories;
      }
      return data.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
        image: String(row.image || ''),
        sortOrder: Number(row.sort_order || 0),
      }));
    }
  }

  await ensureDataDir();
  try {
    const raw = await fs.readFile(CATEGORIES_FILE, 'utf8');
    return JSON.parse(raw) as CategoryItem[];
  } catch {
    await fs.writeFile(CATEGORIES_FILE, JSON.stringify(starterCategories, null, 2), 'utf8');
    return starterCategories;
  }
}

export async function saveCategories(categories: CategoryItem[]): Promise<CategoryItem[]> {
  const normalized = categories.map((c, idx) => ({
    id: c.id || `cat-${Date.now()}-${idx}`,
    name: c.name.trim(),
    slug:
      (c.slug || c.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `cat-${idx}`,
    image: (c.image || '').trim(),
    sortOrder: idx + 1,
  }));

  const sb = getSupabaseAdmin();
  if (sb) {
    const ids = normalized.map((c) => c.id);
    if (ids.length) {
      const { error } = await sb.from('categories').upsert(
        normalized.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          image: c.image,
          sort_order: c.sortOrder,
        }))
      );
      if (!error) {
        await sb.from('categories').delete().not('id', 'in', `(${ids.map((id) => `"${id}"`).join(',')})`);
        return normalized;
      }
    }
  }

  await ensureDataDir();
  await fs.writeFile(CATEGORIES_FILE, JSON.stringify(normalized, null, 2), 'utf8');
  return normalized;
}

const AD_STRIP_FILE = path.join(DATA_DIR, 'ad-strip.json');

export async function getAdStrip(): Promise<AdStripConfig> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('site_settings')
      .select('value')
      .eq('key', 'ad_strip')
      .maybeSingle();
    if (!error && data?.value) {
      return { ...DEFAULT_AD_STRIP, ...(data.value as Partial<AdStripConfig>) };
    }
  }

  await ensureDataDir();
  try {
    const raw = await fs.readFile(AD_STRIP_FILE, 'utf8');
    return { ...DEFAULT_AD_STRIP, ...(JSON.parse(raw) as Partial<AdStripConfig>) };
  } catch {
    await fs.writeFile(AD_STRIP_FILE, JSON.stringify(DEFAULT_AD_STRIP, null, 2), 'utf8');
    return DEFAULT_AD_STRIP;
  }
}

export async function saveAdStrip(config: AdStripConfig): Promise<AdStripConfig> {
  const normalized: AdStripConfig = {
    enabled: Boolean(config.enabled),
    mode: ['logo', 'text', 'image'].includes(config.mode) ? config.mode : 'logo',
    text: String(config.text || DEFAULT_AD_STRIP.text).trim(),
    image: String(config.image || DEFAULT_AD_STRIP.image).trim(),
    link: String(config.link || '#shop').trim(),
    theme: ['bone', 'black', 'lime'].includes(config.theme) ? config.theme : 'bone',
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('site_settings').upsert({
      key: 'ad_strip',
      value: normalized,
      updated_at: new Date().toISOString(),
    });
    if (!error) return normalized;
  }

  await ensureDataDir();
  await fs.writeFile(AD_STRIP_FILE, JSON.stringify(normalized, null, 2), 'utf8');
  return normalized;
}
