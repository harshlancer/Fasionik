# FASIONIK® V1.0 — Commerce Audit

## 1. End-to-End Customer Journey Trace

| Stage | Current Implementation | Gap / Finding |
|---|---|---|
| **1. Discovery (`/`)** | `app/page.tsx` -> `components/store.tsx`: Sticky header, search overlay, dual-side moving ad strip, category grid (`#collections`), product grid (`#shop`) with category/size filters and sorting. | `app/page.tsx` does not SSR-fetch products/categories from Supabase; initial paint shows `starterProducts` until client `fetch('/api/products')` finishes. |
| **2. Product Detail (`/product/[slug]`)** | `app/product/[slug]/page.tsx` -> `components/product-detail.tsx`: SSR product lookup, multi-image/video gallery with zoom, colour & size pills, size guide table, PIN-code checker, mobile sticky Add to Bag bar. | Stock is product-wide (`product.stock`), not per `(size, color)` variant. Fit/Material/Model specs are currently static text rather than per-product fields. PIN-code checker validates 6-digit format only (not connected to a courier serviceability API). |
| **3. Shopping Cart** | `lib/cart.ts`: Stored in browser `localStorage` (`fasionik_cart_v1`), synced between `/` and `/product/[slug]`. Slide-out drawer with qty `-`/`+`, remove, subtotal, and ₹999 free-shipping progress. | No server-side `carts` table sync for signed-in users; no server-side coupon/discount code support. |
| **4. Checkout** | `components/store.tsx` (`handleCheckout`) -> `POST /api/payments/create-order`: Collects name, email, phone, address, payment method (`UPI / QR`, `Credit / Debit Card`, `Cash on Delivery`). | When Razorpay env vars are unset, falls back to direct order creation without charging. When Razorpay is enabled, stock is decremented *before* payment succeeds (abandoned payments leave stock reduced). |
| **5. Customer Account** | Modal in `components/store.tsx`: Sign up / Sign in / Sign out (`customer` role). | No `/account` page for customers to view order history, track shipments, manage saved addresses, or request returns. |
| **6. Order & POD Fulfilment (`/admin`)** | `components/admin-panel.tsx`: Overview KPIs, Product CRUD + 4+ image/video upload, Category manager, Ad strip editor, Orders list with status dropdown (`pending` -> `processing` -> `shipped` -> `delivered`). | No POD supplier order reference (`supplier_order_ref`), production status, courier name, tracking number/URL, or order export (CSV) for manual POD fulfilment. |

---

## 2. Priority Commerce Recommendations

1. **Per-Variant Stock & SKU (`product_variants`):** Track stock and SKU for every `(product_id, size, color)` combination and disable out-of-stock sizes on `/product/[slug]`.
2. **Reserve Stock Only on Confirmed Payment / COD:** Move stock decrement into a Postgres transaction executed on Razorpay signature/webhook verification (or COD confirmation).
3. **Structured Product Specs:** Add `fit`, `material`, and `model_info` fields to `products` so each garment displays accurate fabric/care data instead of shared copy.
4. **Manual POD Fulfilment Fields:** Add `fulfilment_status`, `supplier_name`, `supplier_order_ref`, `tracking_number`, and `tracking_url` to `orders` / `fulfilments` in `/admin` → **Orders**, plus CSV export.
5. **Customer Order Tracking:** Add `/account` (protected by customer session) showing the user's orders, payment status, and tracking links.
