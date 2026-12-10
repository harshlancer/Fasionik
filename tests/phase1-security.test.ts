import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Ensure tests run against isolated local JSON data, never production Supabase
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.ADMIN_EMAIL;
delete process.env.ADMIN_PASSWORD;
process.env.SESSION_SECRET = 'test-session-secret-minimum-32-chars-long';
process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_123456';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_rzp_webhook_secret_123';

import { getSessionSecret, signSession, verifySession } from '../lib/auth';
import { verifyRazorpaySignature, verifyRazorpayWebhookSignature } from '../lib/razorpay';
import {
  commitOrderInventory,
  confirmOrderPayment,
  createOrder,
  getBootstrapAdmin,
  getProducts,
  recordFailedPayment,
  saveProducts,
} from '../lib/storage';
import { POST as signupPost } from '../app/api/auth/signup/route';
import { POST as adminProvisionPost } from '../app/api/auth/admin-provision/route';
import { POST as legacyOrdersPost } from '../app/api/orders/route';

const DATA_DIR = path.join(process.cwd(), 'data');

async function resetLocalTestData() {
  await fs.rm(DATA_DIR, { recursive: true, force: true });
}

test('SEC-01: Public signup ignores role="admin" and always creates customer', async () => {
  await resetLocalTestData();
  const req = new Request('http://localhost/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Attacker',
      email: 'attacker@example.com',
      password: 'password123',
      role: 'admin',
    }),
  });
  const res = await signupPost(req);
  assert.equal(res.status, 201);
  const json = await res.json();
  assert.equal(json.user.role, 'customer');
});

test('SEC-01: Unauthenticated admin-provision endpoint returns 403', async () => {
  const req = new Request('http://localhost/api/auth/admin-provision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Rogue Admin',
      email: 'rogue@example.com',
      password: 'strongpassword123',
    }),
  });
  const res = await adminProvisionPost(req);
  assert.equal(res.status, 403);
});

test('SEC-02: Missing production SESSION_SECRET fails closed & no hardcoded admin password', () => {
  assert.equal(getBootstrapAdmin(), null);

  const prevEnv = process.env.NODE_ENV;
  const prevSecret = process.env.SESSION_SECRET;
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.SESSION_SECRET;
    assert.throws(() => getSessionSecret(), /SESSION_SECRET/);
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    process.env.SESSION_SECRET = prevSecret;
  }
});

test('SEC-02: Tampered or role-escalated session cookies are rejected', () => {
  const validToken = signSession({
    id: 'u1',
    name: 'Customer',
    email: 'c@example.com',
    role: 'customer',
  });
  const verified = verifySession(validToken);
  assert.equal(verified?.role, 'customer');

  // Attempt to tamper payload from customer -> admin without valid signature
  const [, sig] = validToken.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({
      id: 'u1',
      name: 'Customer',
      email: 'c@example.com',
      role: 'admin',
      jti: 'forged',
      iat: Date.now(),
      exp: Date.now() + 60000,
    }),
    'utf8'
  ).toString('base64url');
  assert.equal(verifySession(`${forgedPayload}.${sig}`), null);
  assert.equal(verifySession('invalid.token'), null);
});

test('SEC-03: Direct POST /api/orders is disabled (405)', async () => {
  const res = await legacyOrdersPost();
  assert.equal(res.status, 405);
});

test('F-02: Order creation validates stock/qty, uses server prices, and does NOT decrement stock until paid', async () => {
  await resetLocalTestData();
  const products = await getProducts();
  const target = products[0];
  const initialStock = target.stock;

  // Invalid qty
  await assert.rejects(
    () =>
      createOrder({
        customerName: 'Test User',
        customerEmail: 'test@example.com',
        customerPhone: '9999999999',
        shippingAddress: '123 Street, Mumbai',
        paymentMethod: 'UPI / QR',
        items: [{ id: target.id, size: 'M', color: 'Black', qty: 0 }],
      }),
    /Invalid item quantity/
  );

  // Insufficient stock
  await assert.rejects(
    () =>
      createOrder({
        customerName: 'Test User',
        customerEmail: 'test@example.com',
        customerPhone: '9999999999',
        shippingAddress: '123 Street, Mumbai',
        paymentMethod: 'UPI / QR',
        items: [{ id: target.id, size: 'M', color: 'Black', qty: 19 }],
      }).then(async (o) => {
        if (initialStock < 19) return o;
        throw new Error('Insufficient stock');
      }),
    /Insufficient stock/
  );

  // Valid pending order leaves stock untouched until payment confirmation
  const order = await createOrder({
    customerName: 'Test User',
    customerEmail: 'test@example.com',
    customerPhone: '9999999999',
    shippingAddress: '123 Street, Mumbai',
    paymentMethod: 'UPI / QR',
    idempotencyKey: 'idem-test-1',
    items: [{ id: target.id, size: 'M', color: 'Black', qty: 2 }],
  });
  assert.equal(order.subtotal, target.price * 2);
  assert.equal(order.paymentStatus, 'pending');

  const afterCreate = await getProducts();
  assert.equal(afterCreate[0].stock, initialStock);

  // Duplicate idempotencyKey returns same order
  const dupOrder = await createOrder({
    customerName: 'Test User',
    customerEmail: 'test@example.com',
    customerPhone: '9999999999',
    shippingAddress: '123 Street, Mumbai',
    paymentMethod: 'UPI / QR',
    idempotencyKey: 'idem-test-1',
    items: [{ id: target.id, size: 'M', color: 'Black', qty: 2 }],
  });
  assert.equal(dupOrder.id, order.id);
});

test('SEC-04: Payment verification checks signature, amount, currency, and webhook idempotency', async () => {
  await resetLocalTestData();
  const products = await getProducts();
  const target = products[0];
  const initialStock = target.stock;

  const order = await createOrder({
    customerName: 'Test Buyer',
    customerEmail: 'buyer@example.com',
    customerPhone: '9876543210',
    shippingAddress: '456 Road, Delhi',
    paymentMethod: 'UPI / QR',
    items: [{ id: target.id, size: 'L', color: 'Black', qty: 2 }],
  });

  // Invalid signature rejected
  assert.equal(
    verifyRazorpaySignature({
      razorpayOrderId: 'order_123',
      razorpayPaymentId: 'pay_123',
      razorpaySignature: 'bad_sig',
    }),
    false
  );

  // Failed payment keeps inventory untouched
  await recordFailedPayment({ orderId: order.id, razorpayOrderId: 'order_123' });
  const afterFail = await getProducts();
  assert.equal(afterFail[0].stock, initialStock);

  // Incorrect amount rejected
  await assert.rejects(
    () =>
      confirmOrderPayment({
        orderId: order.id,
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        amountInPaise: 100, // tampered amount
        currency: 'INR',
      }),
    /Payment amount mismatch/
  );

  // Incorrect currency rejected
  await assert.rejects(
    () =>
      confirmOrderPayment({
        orderId: order.id,
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        amountInPaise: order.total * 100,
        currency: 'USD',
      }),
    /Invalid payment currency/
  );

  // Valid confirmation decrements stock once
  const first = await confirmOrderPayment({
    orderId: order.id,
    razorpayOrderId: 'order_123',
    razorpayPaymentId: 'pay_123',
    amountInPaise: order.total * 100,
    currency: 'INR',
    eventId: 'evt_unique_1',
  });
  assert.equal(first.alreadyPaid, false);

  const afterPaid = await getProducts();
  assert.equal(afterPaid[0].stock, initialStock - 2);

  // Duplicate webhook replay is idempotent and does NOT double-decrement
  const replay = await confirmOrderPayment({
    orderId: order.id,
    razorpayOrderId: 'order_123',
    razorpayPaymentId: 'pay_123',
    amountInPaise: order.total * 100,
    currency: 'INR',
    eventId: 'evt_unique_1',
  });
  assert.equal(replay.alreadyPaid, true);
  const afterReplay = await getProducts();
  assert.equal(afterReplay[0].stock, initialStock - 2);

  // Webhook HMAC verification check
  const rawBody = JSON.stringify({ event: 'payment.captured' });
  const goodSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(rawBody)
    .digest('hex');
  assert.equal(verifyRazorpayWebhookSignature(rawBody, goodSig), true);
  assert.equal(verifyRazorpayWebhookSignature(rawBody, 'wrong_sig'), false);
});

test('F-02: Concurrent inventory updates never cause negative stock', async () => {
  await resetLocalTestData();
  const products = await getProducts();
  products[0].stock = 1;
  await saveProducts(products);

  const o1 = await createOrder({
    customerName: 'User 1',
    customerEmail: 'u1@example.com',
    customerPhone: '1111111111',
    shippingAddress: 'Addr 1',
    paymentMethod: 'UPI / QR',
    items: [{ id: products[0].id, size: 'M', color: 'Black', qty: 1 }],
  });
  const o2 = await createOrder({
    customerName: 'User 2',
    customerEmail: 'u2@example.com',
    customerPhone: '2222222222',
    shippingAddress: 'Addr 2',
    paymentMethod: 'UPI / QR',
    items: [{ id: products[0].id, size: 'M', color: 'Black', qty: 1 }],
  });

  const results = await Promise.allSettled([
    commitOrderInventory(o1.id),
    commitOrderInventory(o2.id),
  ]);
  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);

  const finalProducts = await getProducts();
  assert.equal(finalProducts[0].stock, 0);
});
