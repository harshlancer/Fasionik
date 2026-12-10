import { NextResponse } from 'next/server';
import { createUser } from '@/lib/storage';
import { getSessionCookieOptions, SESSION_COOKIE, signSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || !email.includes('@') || password.length < 6) {
      return NextResponse.json(
        { error: 'Name, valid email, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    // Security (F-01 / SEC-01): Public signup ALWAYS provisions customer accounts.
    // Any role field in the request body is strictly ignored.
    const user = await createUser({ name, email, password, role: 'customer' });
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, signSession(user), getSessionCookieOptions());
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Signup failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
