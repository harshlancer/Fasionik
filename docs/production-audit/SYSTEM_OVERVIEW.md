# FASIONIK® V1.0 — System Overview

## 1. High-Level Architecture

FASIONIK® is a Next.js 15 App Router e-commerce application deployed on Netlify (`@netlify/plugin-nextjs`) with Supabase (Postgres + Storage) as the primary backend and Razorpay scaffolded for India-first INR payments.

- **Framework:** Next.js `^15.5.29`, React `^19.3.1`, TypeScript `^5.7.3` (`strict: true`)
- **Styling:** Custom CSS design system in `app/globals.css` (`#101010` Black, `#F4F2EC` Bone, `#C8FF00` Acid Lime, `#8A8A8A` Concrete, Space Grotesk + DM Sans + DM Mono)
- **Hosting:** Netlify (`netlify.toml` with `command = "npm run build"`, `publish = ".next"`, `@netlify/plugin-nextjs`)
- **Database & Media:** Supabase Postgres + Supabase Storage (`product-images` public bucket) via `@supabase/supabase-js` (`^2.120.0`), with `/tmp/fasionik-data` JSON fallback when Supabase tables or env vars are absent.
- **Payments:** Razorpay REST API + Checkout.js scaffolded in `lib/razorpay.ts` and `app/api/payments/*` (currently running in direct/COD fallback mode when `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are unset).

---

## 2. Directory & Route Inventory

### App Routes (`app/`)
| Route | Type | Purpose | Source |
|---|---|---|---|
| `/` | Static/Client | Editorial storefront, category grid, product listing, quick view, cart drawer, guest checkout, customer auth modal | `app/page.tsx`, `components/store.tsx` |
| `/product/[slug]` | Dynamic SSR | Dedicated product detail page with zoomable gallery, colour/size selectors, size guide, PIN-code delivery check, mobile sticky bag bar | `app/product/[slug]/page.tsx`, `components/product-detail.tsx` |
| `/admin` | Dynamic SSR | Server-authenticated admin portal (`Overview`, `Products`, `Categories`, `Orders`, `Ad strip`, `POD & workflow`) | `app/admin/page.tsx`, `components/admin-panel.tsx` |
| `/icon.png` | Static Asset | 256×256 Fasionik monogram favicon | `app/icon.png` |

### API Routes (`app/api/`)
| Endpoint | Methods | Auth Required | Purpose | Source |
|---|---|---|---|---|
| `/api/products` | `GET`, `PUT` | `GET` public (`?all=1` admin); `PUT` admin | Read active/all products; replace/upsert full product list | `app/api/products/route.ts` |
| `/api/categories` | `GET`, `PUT` | `GET` public; `PUT` admin | Read/save storefront categories and cover images | `app/api/categories/route.ts` |
| `/api/ad-strip` | `GET`, `PUT` | `GET` public; `PUT` admin | Read/save dual-side vertical moving ad strip config | `app/api/ad-strip/route.ts` |
| `/api/orders` | `GET`, `POST`, `PATCH` | `GET`/`PATCH` admin; `POST` public | List orders, create order (legacy/direct), update fulfillment status | `app/api/orders/route.ts` |
| `/api/payments/create-order` | `POST` | Public | Validate stock, create order, initialize Razorpay order if configured | `app/api/payments/create-order/route.ts` |
| `/api/payments/verify` | `POST` | Public | Verify Razorpay HMAC-SHA256 payment signature and mark order `paid` | `app/api/payments/verify/route.ts` |
| `/api/payments/webhook` | `POST` | Razorpay signature | Handle `payment.captured` / `payment.failed` webhooks | `app/api/payments/webhook/route.ts` |
| `/api/upload` | `POST` | Admin | Upload images/videos to Supabase Storage `product-images` (or base64/local fallback) | `app/api/upload/route.ts` |
| `/api/auth/login` | `POST` | Public | Verify credentials and set HMAC-signed `fasionik_session` cookie | `app/api/auth/login/route.ts` |
| `/api/auth/signup` | `POST` | Public | Register `customer` or `admin` account and set session cookie | `app/api/auth/signup/route.ts` |
| `/api/auth/logout` | `POST` | Public | Clear `fasionik_session` cookie | `app/api/auth/logout/route.ts` |
| `/api/auth/me` | `GET` | Cookie | Return current session user or `null` | `app/api/auth/me/route.ts` |

### Shared Libraries (`lib/`)
- `lib/storage.ts`: Unified data access layer for Supabase Postgres with `/tmp` JSON fallback (`getProducts`, `saveProducts`, `createUser`, `verifyUser`, `getOrders`, `createOrder`, `updateOrderStatus`, `markOrderPayment`, `getCategories`, `saveCategories`, `getAdStrip`, `saveAdStrip`).
- `lib/auth.ts`: HMAC-SHA256 signed HTTP-only cookie (`fasionik_session`, 7-day expiry) using `crypto.timingSafeEqual`.
- `lib/supabase.ts`: Singleton `@supabase/supabase-js` server client using `SUPABASE_SERVICE_ROLE_KEY`.
- `lib/razorpay.ts`: Razorpay REST order creation and HMAC-SHA256 signature verification for checkout and webhooks.
- `lib/products.ts`: `Product` type, `starterProducts` seed data, and `isVideoUrl()` media helper.
- `lib/categories.ts`: `CategoryItem` type, `starterCategories`, `DEFAULT_CATEGORY_NAME`, and `inferCategoryFromName()`.
- `lib/ad-strip.ts`: `AdStripConfig` type and `DEFAULT_AD_STRIP`.
- `lib/cart.ts`: Browser `localStorage` cart (`fasionik_cart_v1`) and INR `money()` formatter.

---

## 3. Feature Implementation Matrix

| Feature | Status | Notes |
|---|---|---|
| Editorial Storefront & Brand Identity | **Fully implemented** | Preserves `#101010` / `#F4F2EC` / `#C8FF00` aesthetic, logo, favicon, dual moving ad strips |
| Product Listing, Filters, Search & Sort | **Partially implemented** | Client-side filtering/sorting works; homepage `app/page.tsx` hydrates from `starterProducts` before `/api/products` fetch completes |
| Product Detail Page (`/product/[slug]`) | **Fully implemented** | SSR metadata, zoomable gallery, video playback, colour/size selection, size guide, PIN-code check, mobile sticky bar |
| Cart Persistence | **Partially implemented** | Persisted in browser `localStorage` (`fasionik_cart_v1`); no server-side `carts` table sync for logged-in users |
| Guest Checkout & Order Creation | **Partially implemented** | Creates orders in Supabase `orders` + `order_items`; lacks atomic stock locking and payment-abandonment rollback |
| Razorpay Payments | **Partially implemented** | Server-side create/verify/webhook routes implemented; awaiting live/test `RAZORPAY_*` env vars and webhook idempotency hardening |
| Admin Authentication & RBAC | **Partially implemented** | Protected APIs check `role === 'admin'`, but `/api/auth/signup` allows open `admin` registration |
| Product & Media Management | **Fully implemented** | 4+ image/video slots, Supabase Storage upload, name-based category inference, mandatory category selection |
| Variant-Level Inventory | **Not implemented** | Stock is a single integer per product, not per `(size, color)` SKU |
| Customer Account Portal | **UI only / Minimal** | Customers can sign up/sign in, but have no order history, saved addresses, or profile page |
| POD Supplier Fulfilment | **UI only** | `provider` and `providerUrl` metadata fields exist; no fulfilment records, tracking numbers, or status workflow |
| SEO Sitemap & Robots | **Not implemented** | Missing `app/sitemap.ts` and `app/robots.ts` |
