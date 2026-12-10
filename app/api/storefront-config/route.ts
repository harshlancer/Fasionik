import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getStorefrontCms, saveStorefrontCms } from '@/lib/storage';
import type { StorefrontCmsConfig } from '@/lib/storefront';

export async function GET() {
  const cms = await getStorefrontCms();
  return NextResponse.json({ cms });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const saved = await saveStorefrontCms(body.cms as StorefrontCmsConfig);
    return NextResponse.json({ cms: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to save storefront settings.' }, { status: 500 });
  }
}
