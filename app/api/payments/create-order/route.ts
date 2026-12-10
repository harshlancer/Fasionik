import { NextResponse } from 'next/server';
import { commitOrderInventory, createOrder, markOrderPayment } from '@/lib/storage';
import { createRazorpayOrder, isRazorpayConfigured } from '@/lib/razorpay';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const customerName = String(body.customerName || '').trim();
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const customerPhone = String(body.customerPhone || '').trim();
    const shippingAddress = String(body.shippingAddress || '').trim();
    const paymentMethod = String(body.paymentMethod || 'UPI / Card');
    const idempotencyKey =
      req.headers.get('x-idempotency-key') ||
      (body.idempotencyKey ? String(body.idempotencyKey) : undefined);
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail || !customerEmail.includes('@') || !shippingAddress || !items.length) {
      return NextResponse.json(
        { error: 'Please fill in your name, valid email, shipping address, and at least one item.' },
        { status: 400 }
      );
    }

    const order = await createOrder({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      paymentMethod,
      idempotencyKey,
      items,
    });

    if (paymentMethod === 'Cash on Delivery') {
      if (order.paymentStatus !== 'cod') {
        await commitOrderInventory(order.id);
        await markOrderPayment(order.id, 'cod');
      }
      return NextResponse.json(
        { mode: 'direct', order: { ...order, paymentStatus: 'cod' } },
        { status: 201 }
      );
    }

    if (!isRazorpayConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Online payment gateway is not configured. Please choose Cash on Delivery.' },
          { status: 503 }
        );
      }
      return NextResponse.json({ mode: 'direct', order }, { status: 201 });
    }

    const rzpOrder = await createRazorpayOrder({
      amountInRupees: order.total,
      receipt: order.id,
    });
    await markOrderPayment(order.id, 'pending', rzpOrder.id);

    return NextResponse.json(
      {
        mode: 'razorpay',
        keyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        order,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment initialization failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
