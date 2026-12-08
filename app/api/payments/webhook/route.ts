import { NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';
import { markOrderPayment } from '@/lib/storage';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const payment = event?.payload?.payment?.entity;
    const receiptOrderId = payment?.notes?.orderId || event?.payload?.order?.entity?.receipt;

    if (event.event === 'payment.captured' && receiptOrderId) {
      await markOrderPayment(receiptOrderId, 'paid', payment?.order_id, payment?.id);
    } else if (event.event === 'payment.failed' && receiptOrderId) {
      await markOrderPayment(receiptOrderId, 'failed', payment?.order_id, payment?.id);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 });
  }
}
