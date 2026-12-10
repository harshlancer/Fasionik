# FASIONIK® V1.0 — Codebase Audit

Every finding below is verified directly against the repository source files.

---

### F-01: Open Admin Self-Registration
- **Category:** Security / Authorization
- **Severity:** **CRITICAL**
- **Exact File & Function:** `app/api/auth/signup/route.ts` (`POST`, line 11) and `components/admin-panel.tsx` (`handleAuth`, lines 124–166)
- **Current Implementation:** `const role: UserRole = body.role === 'admin' ? 'admin' : 'customer';`
- **Problem Identified:** Any unauthenticated user on the internet can send `POST /api/auth/signup` with `role: "admin"` (or use the "Sign up" tab on `/admin`) and obtain a valid `admin` session cookie.
- **Impact:** Complete compromise of the admin dashboard, product catalog, pricing, orders, and storage uploads.
- **Recommended Solution:** Restrict `/api/auth/signup` to always assign `role: 'customer'`. Remove public admin self-registration from `/admin` (or gate admin creation behind an existing admin session or a server-only invite/bootstrap token).
- **Dependencies:** `app/api/auth/signup/route.ts`, `components/admin-panel.tsx`
- **Estimated Complexity:** Low

---

### F-02: Non-Atomic Stock Decrement & Full-Table Upsert/Delete in `saveProducts`
- **Category:** E-commerce / Data Integrity
- **Severity:** **CRITICAL**
- **Exact File & Function:** `lib/storage.ts` (`saveProducts`, lines 156–176; `createOrder`, lines 340–410)
- **Current Implementation:** `createOrder` reads all products, mutates `prod.stock` in memory, and calls `saveProducts(products)`, which executes `sb.from('products').upsert(...)` followed by `sb.from('products').delete().not('id', 'in', ...)` without checking `error`.
- **Problem Identified:**
  1. Concurrent checkouts can read the same stock value and oversell (race condition).
  2. If `upsert` fails (e.g., duplicate `slug` constraint), `saveProducts` ignores the error and still runs `.delete()`.
  3. Calling `createOrder` before Razorpay payment completes decrements stock even if the customer closes the payment modal.
- **Impact:** Overselling, phantom stock depletion from abandoned checkouts, or silent data loss on failed upserts.
- **Recommended Solution:** Use a Postgres RPC (`decrement_variant_stock`) with `WHERE stock >= qty` inside a transaction, check all Supabase `error` responses, and only decrement stock on confirmed payment (`verify` / `webhook`) or COD confirmation.
- **Dependencies:** `supabase/schema.sql`, `lib/storage.ts`, `app/api/payments/*`
- **Estimated Complexity:** Medium

---

### F-03: Hardcoded Demo Credentials & Weak Session Secret Fallback
- **Category:** Security / Configuration
- **Severity:** **HIGH**
- **Exact File & Function:** `lib/storage.ts` (`DEFAULT_ADMIN`, lines 69–74) and `lib/auth.ts` (`SECRET`, line 7)
- **Current Implementation:** `DEFAULT_ADMIN` falls back to `'admin@fasionik.com'` / `'admin123'` if `ADMIN_EMAIL` / `ADMIN_PASSWORD` are unset. `lib/auth.ts` falls back to `'fasionik-local-dev-secret-change-in-prod'`.
- **Problem Identified:** If deployed without `ADMIN_PASSWORD` or `SESSION_SECRET`, anyone can log in with `admin123` or forge session cookies using the public repo's fallback secret.
- **Impact:** Unauthorized admin access and session forgery.
- **Recommended Solution:** Require `SESSION_SECRET` in production (`NODE_ENV === 'production'`), remove hardcoded password fallbacks in production, and migrate admin authentication to Supabase Auth or env-configured hashed credentials.
- **Dependencies:** `lib/auth.ts`, `lib/storage.ts`, Netlify Environment Variables
- **Estimated Complexity:** Low

---

### F-04: Homepage SSR Flash of `starterProducts`
- **Category:** Frontend / SEO / Performance
- **Severity:** **MEDIUM**
- **Exact File & Function:** `app/page.tsx` (lines 1–2) and `components/store.tsx` (`useEffect`, lines 92–125)
- **Current Implementation:** `app/page.tsx` renders `<Store />` with no props. `Store` initializes `products` to `starterProducts` (old sample items) and fetches `/api/products` client-side in `useEffect`.
- **Problem Identified:** Search crawlers and first-paint users briefly see `starterProducts` instead of the live Supabase catalog.
- **Impact:** Poor SEO indexing and visual flash of wrong products before client hydration completes.
- **Recommended Solution:** Make `app/page.tsx` an `async` Server Component (`export const dynamic = 'force-dynamic'`) that fetches `getProducts()`, `getCategories()`, and `getAdStrip()` server-side and passes them as initial props to `<Store />`.
- **Dependencies:** `app/page.tsx`, `components/store.tsx`
- **Estimated Complexity:** Low

---

### F-05: Unoptimized `<img>` Tags & Missing `supabase.co` Image Pattern
- **Category:** Frontend / Performance
- **Severity:** **MEDIUM**
- **Exact File & Function:** `next.config.ts` (line 2), `components/store.tsx`, `components/product-detail.tsx`
- **Current Implementation:** Standard HTML `<img>` tags are used across all components; `next.config.ts` only lists `images.unsplash.com` and `images.pexels.com`.
- **Problem Identified:** Uploaded Supabase Storage images (`*.supabase.co`) and large product photos are served unoptimized without responsive `srcset` or WebP/AVIF conversion.
- **Impact:** Slower mobile LCP and higher bandwidth usage.
- **Recommended Solution:** Add `*.supabase.co` to `images.remotePatterns` in `next.config.ts` and progressively adopt `next/image` for product cards and galleries.
- **Dependencies:** `next.config.ts`, `components/store.tsx`, `components/product-detail.tsx`
- **Estimated Complexity:** Medium

---

### F-06: Missing `sitemap.ts` and `robots.ts`
- **Category:** Production & Deployment / SEO
- **Severity:** **LOW**
- **Exact File & Function:** `app/` directory
- **Current Implementation:** No `app/sitemap.ts` or `app/robots.ts` exists.
- **Problem Identified:** Search engines cannot automatically discover dynamic `/product/[slug]` URLs or crawl rules (`/admin`, `/api/*` disallow).
- **Impact:** Reduced organic search discoverability and potential indexing of `/admin`.
- **Recommended Solution:** Add `app/sitemap.ts` (dynamically listing active `/product/[slug]` routes) and `app/robots.ts` (disallowing `/admin` and `/api/`).
- **Dependencies:** `lib/storage.ts`
- **Estimated Complexity:** Low

---

### F-07: Monolithic Client Components (`store.tsx` & `admin-panel.tsx`)
- **Category:** Architecture & Code Quality
- **Severity:** **LOW**
- **Exact File & Function:** `components/store.tsx` (~1,350 lines), `components/admin-panel.tsx` (~1,150 lines)
- **Current Implementation:** Single large client files handle header, search, hero, catalog, modals, cart, checkout, and auth.
- **Problem Identified:** Large client bundles and harder maintenance as checkout, customer accounts, and fulfilment grow.
- **Impact:** Slower iteration and larger JS payloads on initial load.
- **Recommended Solution:** Split into focused subcomponents (`Header`, `CartDrawer`, `CheckoutModal`, `AuthModal`, `AdminOrdersTab`, `AdminProductsTab`) without changing UI or styling.
- **Dependencies:** `components/*`
- **Estimated Complexity:** Medium
