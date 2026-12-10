# FASIONIK® V1.0 — Production Implementation Roadmap

> **Constraint:** Preserve existing brand identity (`#101010`, `#F4F2EC`, `#C8FF00`, `#8A8A8A`), layout, animations, and working features across all phases.

---

### Phase 1: Fix Critical Architecture & Security Issues
- **Scope:** Close open admin signup (`SEC-01`), enforce `SESSION_SECRET` & remove hardcoded prod admin fallback (`SEC-02`), add `secure` cookie flag, disable unauthenticated `POST /api/orders` (`SEC-03`), add rate limiting & Zod input validation (`SEC-05`, `SEC-06`).
- **Files to Modify:** `app/api/auth/signup/route.ts`, `app/api/auth/login/route.ts`, `lib/auth.ts`, `lib/storage.ts`, `app/api/orders/route.ts`, `components/admin-panel.tsx`.
- **Migrations:** None.
- **Dependencies:** `zod` (optional, or lightweight type guards).
- **Testing:** Verify `POST /api/auth/signup` with `role: "admin"` cannot create an admin; verify unauthenticated `PUT /api/products` returns `403`.
- **Acceptance Criteria:** Zero unauthenticated admin escalation paths; production fails closed if `SESSION_SECRET` is missing.

### Phase 2: Complete Supabase Database & Authentication
- **Scope:** Execute `categories` and `site_settings` SQL in Supabase; add `payments`, `fulfilments`, `addresses`, and `carts` tables; add `ON DELETE RESTRICT` / product archiving (`status = 'archived'`).
- **Files to Modify:** `supabase/schema.sql`, `lib/storage.ts`, `app/page.tsx` (SSR initial data).
- **Migrations:** Run `categories`, `site_settings`, `payments`, `fulfilments`, `addresses` SQL in Supabase.
- **Dependencies:** Existing `@supabase/supabase-js`.
- **Testing:** Confirm `/`, `/admin`, and `/api/products` read/write directly to Supabase with zero `/tmp` fallback in production.
- **Acceptance Criteria:** Homepage SSR renders live Supabase products on first byte; all 6+ tables active in Supabase.

### Phase 3: Product & Variant Management
- **Scope:** Add `product_variants` table (size, color, SKU, stock) and per-variant stock editor in `/admin`; add structured `fit`, `material`, `model_info` fields; add `supabase.co` to `next.config.ts` `remotePatterns`.
- **Files to Modify:** `supabase/schema.sql`, `lib/products.ts`, `lib/storage.ts`, `components/admin-panel.tsx`, `components/product-detail.tsx`, `next.config.ts`.
- **Migrations:** `create table public.product_variants (...)` + backfill from existing `products`.
- **Dependencies:** Phase 2.
- **Testing:** Set size `S` stock to `0` and `M` to `5`; verify `S` is disabled on `/product/[slug]` while `M` can be added to bag.
- **Acceptance Criteria:** Variant-level SKU uniqueness and accurate per-size/color availability.

### Phase 4: Cart & Checkout Hardening
- **Scope:** Server-side cart sync for signed-in customers; Indian address validation (6-digit PIN, state, phone); coupon/discount code support (`coupons` table).
- **Files to Modify:** `components/store.tsx`, `components/product-detail.tsx`, `lib/cart.ts`, `app/api/coupons/route.ts` (new).
- **Migrations:** `create table public.carts (...)`, `create table public.coupons (...)`.
- **Dependencies:** Phase 3.
- **Testing:** Apply valid/expired coupon, verify server-side total recalculation.
- **Acceptance Criteria:** Full payable breakdown (subtotal, discount, shipping, GST note) verified server-side before payment.

### Phase 5: Integrate Razorpay Securely
- **Scope:** Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` in Netlify; move stock decrement to atomic Postgres RPC on `verify` / `webhook` (`payment.captured`); add idempotency check (`payments` table) and amount verification; add admin refund action.
- **Files to Modify:** `lib/razorpay.ts`, `lib/storage.ts`, `app/api/payments/create-order/route.ts`, `app/api/payments/verify/route.ts`, `app/api/payments/webhook/route.ts`.
- **Migrations:** `create table public.payments (...)` + `reserve_stock` Postgres RPC.
- **Dependencies:** Razorpay Test/Live API keys.
- **Testing:** Test successful payment, failed payment, abandoned modal (stock unchanged), and duplicate webhook replay.
- **Acceptance Criteria:** Orders only marked `paid` after verified HMAC signature + amount match; zero duplicate webhook side effects.

### Phase 6: Order & POD Fulfilment Management
- **Scope:** Add `fulfilments` workflow in `/admin` → **Orders** (supplier name, supplier order reference, production status, courier, tracking number/URL, CSV export).
- **Files to Modify:** `supabase/schema.sql`, `lib/storage.ts`, `app/api/orders/route.ts`, `components/admin-panel.tsx`.
- **Migrations:** `create table public.fulfilments (...)`.
- **Dependencies:** Phase 5.
- **Testing:** Place order, assign POD supplier ref + tracking number in `/admin`, verify persistence.
- **Acceptance Criteria:** End-to-end manual POD fulfilment tracking without coupling to a fictional supplier API.

### Phase 7: Complete Customer Experience
- **Scope:** Add `/account` page for signed-in customers (order history, payment status, tracking link, saved addresses) and transactional order confirmation emails (e.g., Resend).
- **Files to Modify:** `app/account/page.tsx` (new), `app/api/account/orders/route.ts` (new), `components/store.tsx`.
- **Migrations:** `create table public.addresses (...)`.
- **Dependencies:** Email provider key (optional, e.g., `RESEND_API_KEY`).
- **Testing:** Sign in as customer, place order, view order & tracking status on `/account`.
- **Acceptance Criteria:** Customers can track orders and manage addresses independently.

### Phase 8: Testing, Optimization & Deployment
- **Scope:** Add `app/sitemap.ts` and `app/robots.ts`; migrate product images to `next/image`; run Lighthouse mobile & accessibility audit; configure error monitoring.
- **Files to Modify:** `app/sitemap.ts` (new), `app/robots.ts` (new), `components/store.tsx`, `components/product-detail.tsx`.
- **Migrations:** None.
- **Dependencies:** Phases 1–7.
- **Testing:** `npx tsc --noEmit`, `npm run build`, mobile viewport check (`375px`), checkout smoke test on Netlify preview deploy.
- **Acceptance Criteria:** Zero console/network errors, `200 OK` on `/sitemap.xml` and `/robots.txt`, verified end-to-end live checkout.
