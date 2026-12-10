import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getOrders, updateOrderStatus, type OrderStatus } from '@/lib/storage';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }
  const orders = await getOrders();
  return NextResponse.json({ orders });
}

// Security (SEC-03): Direct unauthenticated order creation is disabled.
// All checkouts must go through /api/payments/create-order.
export async function POST() {
  return NextResponse.json(
    { error: 'Direct order creation is disabled. Use /api/payments/create-order.' },
    { status: 405 }
  );
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '');
    const status = body.status as OrderStatus;
    if (!id || !['pending', 'processing', 'shipped', 'delivered'].includes(status)) {
      return NextResponse.json({ error: 'Invalid order update.' }, { status: 400 });
    }
    const orders = await updateOrderStatus(id, status);
    return NextResponse.json({ orders });
  } catch {
    return NextResponse.json({ error: 'Failed to update order.' }, { status: 500 });
  }
}
