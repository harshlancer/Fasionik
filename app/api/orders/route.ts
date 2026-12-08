import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { createOrder, getOrders, updateOrderStatus, type OrderStatus } from '@/lib/storage';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }
  const orders = await getOrders();
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const customerName = String(body.customerName || '').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const shippingAddress = String(body.shippingAddress || '').trim();
    const paymentMethod = String(body.paymentMethod || 'UPI / Card');
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail || !shippingAddress || !items.length) {
      return NextResponse.json(
        { error: 'Please fill in your name, email, shipping address, and at least one item.' },
        { status: 400 }
      );
    }

    const order = await createOrder({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      paymentMethod,
      items,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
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
