import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getCategories, saveCategories } from '@/lib/storage';
import type { CategoryItem } from '@/lib/categories';

export async function GET() {
  const categories = await getCategories();
  return NextResponse.json({ categories });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!Array.isArray(body.categories)) {
      return NextResponse.json({ error: 'Invalid categories payload.' }, { status: 400 });
    }
    const saved = await saveCategories(body.categories as CategoryItem[]);
    return NextResponse.json({ categories: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to save categories.' }, { status: 500 });
  }
}
