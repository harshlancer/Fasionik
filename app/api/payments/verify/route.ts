import { NextResponse } from 'next/server';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { confirmOrderPayment, recordFailedPayment } from '@/lib/storage';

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
      await recordFailedPayment({ orderId, razorpayOrderId, razorpayPaymentId });
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    const { alreadyPaid } = await confirmOrderPayment({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      currency: 'INR',
    });

    return NextResponse.json({ ok: true, orderId, alreadyPaid });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment verification failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
