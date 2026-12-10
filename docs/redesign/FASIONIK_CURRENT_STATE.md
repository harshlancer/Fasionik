# FASIONIK Current State Audit

## 1. Existing Architecture & Stack
- **Framework**: Next.js `15.5.29` (App Router) with React `19.3.1` and TypeScript `5.7.3`.
- **Styling**: Custom CSS in `app/globals.css` (`Space Grotesk`, `Inter`, `Figtree`, `DM Mono` loaded from Google Fonts). No Tailwind CSS dependency in `package.json`.
- **Backend / Persistence**:
  - `lib/storage.ts` + `lib/supabase.ts`: Hybrid Supabase Postgres (`users`, `products`, `orders`, `order_items`, `categories`, `site_settings`, `payment_events`, `webhook_events`) with local JSON fallback for local dev/tests.
  - `lib/auth.ts`: HMAC-SHA256 signed `HttpOnly` session cookies (`fasionik_session`) with customer/admin role enforcement and fail-closed production secret checks.
  - `lib/razorpay.ts`: Server-side Razorpay order creation, HMAC signature verification, and webhook deduplication.
  - `lib/products.ts`, `lib/categories.ts`, `lib/ad-strip.ts`, `lib/cart.ts`.
- **Deployment**: Netlify (`netlify.toml`) + Supabase Storage (`product-images` bucket via `/api/upload`).

## 2. Existing Pages & Components
- `app/page.tsx` → `components/store.tsx`: Single-page storefront with inline catalog switching (`viewMode: 'home' | 'catalog'`), slide-out cart drawer, checkout modal (Razorpay + COD), customer auth modal, and dual-side `side-ad-strip`.
- `app/product/[slug]/page.tsx` → `components/product-detail.tsx`: Product detail page with image/video gallery, zoom, color/size selection, size chart toggle, PIN-code checker, related products, cart drawer, and mobile sticky bag bar.
- `app/admin/page.tsx` → `components/admin-panel.tsx`: Protected admin studio for Overview, Products (multi-image/video upload + inline stock), Categories (CRUD + image upload), Orders (status updates), Ad Strip settings, and POD workflow notes.
- `app/template.tsx`: Page-wise zoom-out transition wrapper (`.nb-page-transition`).

## 3. Existing API Routes
- Auth: `POST /api/auth/login`, `POST /api/auth/signup`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/admin-provision`
- Catalog & Media: `GET/POST/PUT/DELETE /api/products`, `GET/POST/PUT/DELETE /api/categories`, `GET/POST /api/ad-strip`, `POST /api/upload`
- Orders & Payments: `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/webhook`, `GET/PUT /api/orders`

## 4. Design & Functional Gaps Relative to FASIONIK 2.0 Target
1. **Brand System Drift**: The previous quick Nobero pass adopted Nobero's `#242F66` navy / `#505985` indigo palette instead of FASIONIK's `#101010` primary black, `#F4F2EC` bone, `#C8FF00` acid lime, and `#8A8A8A` concrete identity.
2. **Header & Mega-Menu**: No multi-level mega-menu with category columns, featured collections, promo image, and featured products; no Wishlist icon/counter in header.
3. **Search Experience**: Inline header search has a basic dropdown, but lacks trending searches, recent searches (`localStorage`), suggested categories, keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), and a dedicated polished search overlay.
4. **Homepage Content Integrity & Missing Sections**:
   - Currently has hardcoded review counts (`10,000+`, `4.9 ★`), fictional buyer testimonials, and hardcoded `"Lowest price in last 30 days"` / `"Free Shipping Above ₹999"` promises.
   - Missing **Continue browsing** (recently viewed history), **Discover collections**, **Newsletter subscription**, and CMS-backed **Announcement bar** & **Offers**.
5. **Dedicated Routes Missing**:
   - No `/collections/[slug]` pages with sidebar/drawer filters (price, color, size, availability), sorting, and URL-routable categories (`all`, `new-arrivals`, `men`, `women`, `oversized`, `sale`, dynamic categories).
   - No `/cart` page, `/wishlist` (or drawer), `/pages/faqs`, or legal/policy pages (`/pages/shipping`, `/pages/returns`, `/pages/privacy`, `/pages/terms`).
6. **PDP Gaps**: Missing sticky left gallery column on desktop, structured `Key Highlights` 2-column grid, 4 expandable accordions (Description/Care, Shipping, Returns, Reviews), `Inches`/`Cms` size guide modal, and real customer review submission.

## 5. Components & Logic Worth Retaining (Do Not Break)
- All Phase 1 security & payment logic (`lib/auth.ts`, `lib/storage.ts`, `lib/razorpay.ts`, `/api/payments/*`, `/api/auth/*`, `tests/phase1-security.test.ts`).
- `isVideoUrl` video support on product cards, gallery, and admin uploader.
- Dynamic categories (`/api/categories`) and dual-side `side-ad-strip` (`/api/ad-strip`).
- `/admin` product, category, order, and ad-strip management.
