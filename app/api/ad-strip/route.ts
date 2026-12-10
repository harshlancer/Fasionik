import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getAdStrip, saveAdStrip } from '@/lib/storage';
import type { AdStripConfig } from '@/lib/ad-strip';

export async function GET() {
  const adStrip = await getAdStrip();
  return NextResponse.json({ adStrip });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const saved = await saveAdStrip(body.adStrip as AdStripConfig);
    return NextResponse.json({ adStrip: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to save ad strip settings.' }, { status: 500 });
  }
}
