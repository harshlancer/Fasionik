import { NextResponse } from 'next/server';
import { getProducts, saveProducts } from '@/lib/storage';
import { getSessionUser } from '@/lib/auth';
import type { Product } from '@/lib/products';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const wantAll = searchParams.get('all') === '1';
  const products = await getProducts();

  if (wantAll) {
    const user = await getSessionUser();
    if (user?.role === 'admin') {
      return NextResponse.json({ products });
    }
  }

  return NextResponse.json({
    products: products.filter((p) => p.status === 'active'),
  });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: 'Invalid products payload.' }, { status: 400 });
    }
    const saved = await saveProducts(body.products as Product[]);
    return NextResponse.json({ products: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to save products.' }, { status: 500 });
  }
}
