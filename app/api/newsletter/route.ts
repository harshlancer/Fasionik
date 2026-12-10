import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { addNewsletterSubscriber, getNewsletterSubscribers } from '@/lib/storage';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }
  const subscribers = await getNewsletterSubscribers();
  return NextResponse.json({ subscribers });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const result = await addNewsletterSubscriber(email);
    return NextResponse.json(result, { status: result.alreadySubscribed ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to subscribe right now.' }, { status: 500 });
  }
}
