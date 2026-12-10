# FASIONIK 2.0 Redesign Implementation Plan

## 1. Design System (FASIONIK Identity)
- **Primary Black**: `#101010` (primary buttons, text, announcement bar, footer, active pills)
- **Bone**: `#F4F2EC` (offers band, warm surfaces, secondary cards, side ad strip default)
- **Acid Lime**: `#C8FF00` (high-contrast badges, active highlights, subtle CTA accents)
- **Concrete**: `#8A8A8A` (muted labels, MRP strikethrough, secondary metadata)
- **Crisp Paper**: `#FFFFFF` (cards, sticky header, clean product grid canvas)
- **Typography**: `Space Grotesk` (display headings, section titles, buttons) + `Inter` (body, UI, pricing) + `DM Mono` (tags, SKUs, micro-labels)
- **Motion**: Page-wise zoom-out transitions (`app/template.tsx` + `.nb-view-zoom`), smooth hover image swaps, slide-over drawers, and keyboard-accessible overlays.

## 2. Backend & Storage Extensions (`lib/` + `app/api/`)
- `lib/storefront.ts` + `/api/storefront-config`: Admin-manageable **Announcement Bar** (desktop text, mobile text, CTA label/href, enabled, dismissible) and **Offers / Promotions** (title, tag, description, code, link). Persisted via `site_settings` in Supabase with local JSON fallback.
- `lib/reviews.ts` + `/api/reviews`: Real stored customer reviews per product (or general), allowing genuine buyers to submit reviews without inventing fake totals.
- `app/api/newsletter/route.ts`: Persists newsletter email subscriptions to `site_settings` / local JSON and lists them for admin.

## 3. Shared Frontend Architecture (`components/`)
- `components/SiteHeader.tsx`:
  - Admin-managed dismissible Announcement Bar (scrolls away naturally; header sticks at `top: 0`).
  - Sticky single-row header: Left FASIONIK logo; Center (`Shop`, `New Arrivals`, `Men`, `Women`, `Oversized`, `Collections`, `Sale`) with hover/click **Desktop Mega-Menus** (no cursor flicker); Right (`Search` overlay trigger, `Account` auth modal, `Wishlist` drawer/count, `Bag` drawer/count).
  - Mobile hamburger drawer + mobile top category strip + full-width mobile Search overlay.
- `components/SearchOverlay.tsx`:
  - Large search input, live catalogue search (name, description, category, tags, colors, SKU), trending searches, recent searches (`localStorage`), suggested categories, keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), loading/empty/error states.
- `components/ProductCard.tsx`:
  - Portrait `2:3` media with hover secondary image/video swap, `BESTSELLER` / `NEW` / `SOLD OUT` badges, Wishlist heart toggle, real review badge (when reviews exist), color swatches, selling price, MRP strikethrough, `% OFF` savings, and quick-add size popover.
- `components/SiteFooter.tsx`:
  - Detailed 4-column footer (desktop) / collapsible accordion footer (mobile) with Shop Categories, Help & Support (`/pages/faqs`, `/pages/shipping`, `/pages/returns`), About & Policies (`/pages/privacy`, `/pages/terms`), Socials, Newsletter form, Payment badges, and Back-to-Top button.
- `components/CartDrawer.tsx` + `components/WishlistDrawer.tsx`:
  - Slide-over drawers + shared `lib/wishlist.ts` & `lib/recently-viewed.ts` persistence.

## 4. Routes (`app/`)
- `/` (`components/store.tsx`): Complete 12-section homepage (Hero -> Continue Browsing -> Discover Collections -> Shop by Category -> New Arrivals Carousel -> Offers & Promotions -> Bestsellers Carousel -> Featured Collections -> Honest Social Proof / Reviews -> Brand Story -> Newsletter -> Footer).
- `/collections/[slug]` (`components/collection-view.tsx`): Dedicated collection pages (`all`, `new-arrivals`, `men`, `women`, `oversized`, `sale`, and any category slug) with desktop filter sidebar / mobile filter drawer, sort menu, 3-col desktop / 2-col mobile grid, and breadcrumbs.
- `/product/[slug]` (`components/product-detail.tsx`): Sticky desktop gallery, variant selectors, `Inches`/`Cms` Size Guide modal, Key Highlights, 4 accordions, PIN-code checker, real customer reviews + submit form, Recently Viewed & Similar Products, sticky mobile CTA bar.
- `/cart` (`components/cart-page.tsx`): Full Nobero-style 2-column cart & Razorpay/COD checkout page + empty state quick-links + sticky mobile checkout bar.
- `/pages/faqs` & `/pages/shipping`, `/pages/returns`, `/pages/privacy`, `/pages/terms`.
- `/admin` (`components/admin-panel.tsx`): Extended with **Storefront CMS** tab (Announcement Bar + Offers + Newsletter subscribers) alongside Products, Categories, Orders, Ad Strip, and POD workflow.
