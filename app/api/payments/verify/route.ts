import { NextResponse } from 'next/server';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { markOrderPayment } from '@/lib/storage';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || '');
    const razorpayOrderId = String(body.razorpayOrderId || '');
    const razorpayPaymentId = String(body.razorpayPaymentId || '');
    const razorpaySignature = String(body.razorpaySignature || '');

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
    }

    const valid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!valid) {
      await markOrderPayment(orderId, 'failed', razorpayOrderId, razorpayPaymentId);
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    await markOrderPayment(orderId, 'paid', razorpayOrderId, razorpayPaymentId);
    return NextResponse.json({ ok: true, orderId });
  } catch {
    return NextResponse.json({ error: 'Payment verification failed.' }, { status: 500 });
  }
}
