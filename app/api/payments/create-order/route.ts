import { NextResponse } from 'next/server';
import { createOrder, markOrderPayment } from '@/lib/storage';
import { createRazorpayOrder, isRazorpayConfigured } from '@/lib/razorpay';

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

    if (paymentMethod === 'Cash on Delivery' || !isRazorpayConfigured()) {
      await markOrderPayment(
        order.id,
        paymentMethod === 'Cash on Delivery' ? 'cod' : 'pending'
      );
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
