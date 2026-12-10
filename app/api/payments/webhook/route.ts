import { NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';
import { confirmOrderPayment, recordFailedPayment } from '@/lib/storage';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const eventId = req.headers.get('x-razorpay-event-id') || (event.id ? String(event.id) : undefined);
    const payment = event?.payload?.payment?.entity;
    const receiptOrderId = payment?.notes?.orderId || event?.payload?.order?.entity?.receipt;

    if (event.event === 'payment.captured' && receiptOrderId) {
      await confirmOrderPayment({
        orderId: String(receiptOrderId),
        razorpayOrderId: String(payment?.order_id || ''),
        razorpayPaymentId: String(payment?.id || ''),
        amountInPaise: typeof payment?.amount === 'number' ? payment.amount : undefined,
        currency: payment?.currency ? String(payment.currency) : 'INR',
        eventId,
      });
    } else if (event.event === 'payment.failed' && receiptOrderId) {
      await recordFailedPayment({
        orderId: String(receiptOrderId),
        razorpayOrderId: payment?.order_id ? String(payment.order_id) : undefined,
        razorpayPaymentId: payment?.id ? String(payment.id) : undefined,
        amountInPaise: typeof payment?.amount === 'number' ? payment.amount : undefined,
        eventId,
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook processing error.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
