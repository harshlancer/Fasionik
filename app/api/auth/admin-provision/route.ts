import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { createUser } from '@/lib/storage';

// Controlled server-side admin provisioning: requires an active admin session.
export async function POST(req: Request) {
  const caller = await getSessionUser();
  if (!caller || caller.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || !email.includes('@') || password.length < 8) {
      return NextResponse.json(
        { error: 'Name, valid email, and strong password (min 8 chars) are required.' },
        { status: 400 }
      );
    }

    const admin = await createUser({ name, email, password, role: 'admin' });
    return NextResponse.json({ user: admin }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Admin provisioning failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
