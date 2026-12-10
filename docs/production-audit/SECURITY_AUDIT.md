# FASIONIK® V1.0 — Security Audit

## 1. Authentication & Authorization

### SEC-01: Unauthenticated Admin Signup Allowed
- **Severity:** **CRITICAL**
- **Location:** `app/api/auth/signup/route.ts` (line 11)
- **Evidence:** `const role: UserRole = body.role === 'admin' ? 'admin' : 'customer';`
- **Risk:** Any external caller can register an `admin` account and immediately receive a signed `fasionik_session` cookie with `role: "admin"`, bypassing `/admin` access controls.
- **Fix:** Hardcode `role: 'customer'` in `/api/auth/signup`. Require an existing admin session (or server-side CLI/Supabase dashboard) to provision new admin accounts.

### SEC-02: Hardcoded Default Admin Password & Fallback Session Secret
- **Severity:** **HIGH**
- **Location:** `lib/storage.ts` (`DEFAULT_ADMIN`, lines 69–74), `lib/auth.ts` (`SECRET`, line 7)
- **Evidence:**
  - `password: process.env.ADMIN_PASSWORD || 'admin123'`
  - `const SECRET = process.env.SESSION_SECRET || 'fasionik-local-dev-secret-change-in-prod';`
- **Risk:** Missing env vars in any environment expose default credentials and allow HMAC cookie forgery.
- **Fix:** Fail closed in production if `SESSION_SECRET` is missing; remove the hardcoded `'admin123'` fallback in production; add `secure: process.env.NODE_ENV === 'production'` on `res.cookies.set(SESSION_COOKIE, ...)` in `login/route.ts` and `signup/route.ts`.

### SEC-03: Unprotected Direct Order Creation Endpoint (`/api/orders` `POST`)
- **Severity:** **HIGH**
- **Location:** `app/api/orders/route.ts` (`POST`, lines 14–45)
- **Evidence:** `POST /api/orders` creates an order and decrements stock without payment or authentication, bypassing `/api/payments/create-order`.
- **Risk:** Attackers can spam `POST /api/orders` to drain all product inventory to `0` without paying.
- **Fix:** Deprecate/remove public `POST /api/orders` (route all checkouts through `/api/payments/create-order` with rate limiting and payment verification).

---

## 2. Payment & Webhook Security

### SEC-04: Missing Webhook Idempotency & Amount Verification
- **Severity:** **HIGH**
- **Location:** `app/api/payments/webhook/route.ts` (lines 12–23), `app/api/payments/verify/route.ts`
- **Evidence:**
  - `verifyRazorpayWebhookSignature` correctly uses `crypto.timingSafeEqual`.
  - However, `webhook/route.ts` does not check if the order is already `'paid'`, does not verify `payment.amount === order.total * 100` or `payment.currency === 'INR'`, and does not log event IDs for idempotency.
- **Risk:** Duplicate or replayed webhooks could trigger duplicate fulfilment/emails; mismatched amounts wouldn't be caught.
- **Fix:** Store `razorpay_event_id` in a `payments` table (`unique`), verify `payment.amount === order.total * 100`, and ignore already-captured events.

---

## 3. API, Input Validation & Rate Limiting

### SEC-05: No Rate Limiting on Auth, Checkout, or Upload Endpoints
- **Severity:** **MEDIUM**
- **Location:** `app/api/auth/*`, `app/api/payments/*`, `app/api/upload/route.ts`
- **Risk:** Brute-force password guessing on `/api/auth/login`, inventory-exhaustion spam on checkout, or storage abuse.
- **Fix:** Add IP/email rate limiting (e.g., Upstash Redis / Netlify Edge Middleware) and enforce file size limits (e.g., 5 MB images, 25 MB videos) in `/api/upload`.

### SEC-06: Missing Input Schema Validation
- **Severity:** **MEDIUM**
- **Location:** `app/api/products/route.ts`, `app/api/categories/route.ts`, `app/api/payments/create-order/route.ts`
- **Evidence:** Request bodies are cast with `as Product[]` / `as CategoryItem[]` without runtime schema validation (e.g., Zod).
- **Fix:** Validate all API payloads with strict schemas (URLs, positive integers, valid email/phone/PIN code formats).
