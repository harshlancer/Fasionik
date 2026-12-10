# Nobero Reference UX & Layout Audit (`https://nobero.com/`)

Inspected via live browser across Desktop (`1440×900`) and Mobile (`390×844`) viewports on `https://nobero.com/`, `/collections/all`, `/collections/t-shirts`, `/products/classic-polo-t-shirt-pack-of-87`, `/cart`, and `/pages/faqs`.

## 1. Header, Announcement Bar & Navigation
- **Announcement Bar (`32px`)**: Full-width strip above the header. Scrolls out of view when the page scrolls down (not sticky).
- **Main Header (`80px` desktop / `56px` mobile)**: Sticky (`top: 0`) on scroll with no layout shift.
  - **Desktop**: Logo left; category nav center (`Men`, `Women`, `Oversized`, `Collections`, etc.); Search, Account (with `"New"` pill), and Cart right.
  - **Mega-Menu**: Hover/click opens a 2-zone panel without cursor flicker — left side shows visual category/subcategory tiles; right side shows featured collection / promotional links + View All CTA.
  - **Search**: Combobox / overlay with instant product & collection suggestions, style counts/prices, and "See all results".
  - **Mobile**: Hamburger drawer left, centered logo, search/cart triggers right, plus a horizontally scrollable category thumbnail strip directly under the header.

## 2. Homepage Merchandising Sequence
1. **Mobile-only Top Category Strip** (`118px` horizontal scroll).
2. **Primary Hero Carousel**: Full-width editorial banner (`476px` desktop / `314px` mobile) with diamond/pill indicators and prev/next arrows.
3. **New Arrivals**: Split header ("New Arrivals" + "View all") with swipe/arrow product cards showing discount %, MRP strikethrough, and selling price.
4. **Trust Strip**: Clean 4-item horizontal bar.
5. **Most Bought / Bestsellers**: Horizontal product carousel with portrait `2:3` imagery, `BESTSELLER` badge, and rating pill.
6. **Offers For You**: 3-card promotional band on warm neutral background.
7. **Shop By Category**: Multi-column visual tile grid (collapsible "Show All" on mobile).
8. **Match The Mood / Featured Collections**: 4-column editorial video/photo cards.
9. **Brand Story & Social Proof**: Metrics + expandable customer review cards.
10. **Multi-Column Footer**: 4 columns on desktop (`Categories`, `Need Help`, `Company`, `Get in touch`); collapsible accordions on mobile + floating Back-to-Top button.

## 3. Collection Pages (`/collections/*`)
- **Desktop**: Breadcrumbs at top, optional promo hero banner, H1 + item count + `Sort` dropdown on right, **left filter sidebar** (`Price`, `Color`, `Size`, `Availability`, `Clear All`) beside a **3-column product grid**.
- **Mobile**: PIN-code check bar, H1 + item count, sticky/inline `Filter` drawer trigger + `Sort` trigger above a **2-column product grid**, breadcrumbs moved above footer.

## 4. Product Detail Page (`/products/*`)
- **Desktop**: 2-column layout where the **left image gallery (`516px`) is `position: sticky`** while scrolling the right info column.
- **Right Column**: Title + Share, price/MRP/savings, color image/chip swatches, size chips + `Size Guide` modal (`Inches` / `Cms` table), dual CTAs (`Add to Cart` + `Buy Now`), 2-column `Key Highlights` grid, **4 expandable accordions** (`Product Description & Care`, `Shipping`, `Returns & Exchange`, `Reviews`), and PIN-code delivery check.
- **Mobile**: Full-width gallery, **sticky bottom dual-CTA bar** (`Add to Cart` | `Buy Now`), and mobile social proof block above footer.

## 5. Cart (`/cart`) & FAQs (`/pages/faqs`)
- **Cart**: Minimal header (`100% Secure Payment` badge). Empty state shows centered message + 3 quick-shop collection cards. Filled state uses a **2-column split** (left: item cards with `[- qty +]` stepper & remove; right: PIN check, price breakdown, `Proceed to Buy`), with a sticky mobile bottom bar (`Total payable` + `Proceed to Buy`).
- **FAQs**: 2-column layout on desktop (large uppercase `FAQs` heading on left ~30%, independent multi-open accordion list on right); stacked vertically on mobile.

## 6. Reachability Notes
- All 6 target pages on `nobero.com` returned HTTP 200. Embedded third-party frames (`gokwik`, `logisy`) were blocked by cross-origin/X-Frame-Options restrictions and are replaced by FASIONIK's native Razorpay + COD checkout.
