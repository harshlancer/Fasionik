import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { starterProducts, type Product } from './products';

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

const SEED_DATA_DIR = path.join(process.cwd(), 'data');
const DATA_DIR =
  process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    ? path.join(os.tmpdir(), 'fasionik-data')
    : SEED_DATA_DIR;
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function getProducts(): Promise<Product[]> {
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
  await ensureDataDir();
  const normalized = products.map((p) => ({
    ...p,
    stock: Math.max(0, Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0),
  }));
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

export const DEFAULT_ADMIN = {
  id: 'default-admin-1',
  name: 'Fasionik Admin',
  email: 'admin@fasionik.com',
  password: 'admin123',
  role: 'admin' as const,
};

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<PublicUser> {
  const users = await getUsers();
  const email = input.email.trim().toLowerCase();
  if (
    (input.role === 'admin' && email === DEFAULT_ADMIN.email) ||
    users.some((u) => u.email === email && u.role === input.role)
  ) {
    throw new Error('An account with this email already exists.');
  }
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    role: input.role,
    passwordHash: hashPassword(input.password),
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
  const users = await getUsers();
  const found = users.find((u) => u.email === normalizedEmail && u.role === role);
  if (!found) return null;
  if (!verifyPassword(password, found.passwordHash)) return null;
  return { id: found.id, name: found.name, email: found.email, role: found.role };
}
