import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { addReview, getOrders, getProducts, getReviews } from '@/lib/storage';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId') || undefined;
  const reviews = await getReviews(productId);
  return NextResponse.json({ reviews });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const productId = String(body.productId || '').trim();
    const authorName = String(body.authorName || '').trim();
    const city = String(body.city || '').trim();
    const comment = String(body.comment || '').trim();
    const rating = Number(body.rating);

    if (!productId || !authorName || comment.length < 6 || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Please provide your name, a rating (1-5), and a short review.' },
        { status: 400 }
      );
    }

    const products = await getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    const sessionUser = await getSessionUser();
    let verifiedBuyer = false;
    if (sessionUser?.email) {
      const orders = await getOrders();
      verifiedBuyer = orders.some(
        (o) =>
          o.customerEmail.toLowerCase() === sessionUser.email.toLowerCase() &&
          (o.paymentStatus === 'paid' || o.paymentStatus === 'cod') &&
          o.items.some((item) => item.id === productId)
      );
    }

    const review = await addReview({
      productId,
      productName: product.name,
      authorName,
      city,
      rating,
      comment,
      verifiedBuyer,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
  }
}
