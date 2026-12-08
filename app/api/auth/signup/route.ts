import { NextResponse } from 'next/server';
import { createUser, type UserRole } from '@/lib/storage';
import { SESSION_COOKIE, signSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const role: UserRole = body.role === 'admin' ? 'admin' : 'customer';

    if (!name || !email || password.length < 4) {
      return NextResponse.json(
        { error: 'Name, valid email, and password (min 4 chars) are required.' },
        { status: 400 }
      );
    }

    const user = await createUser({ name, email, password, role });
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, signSession(user), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Signup failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
