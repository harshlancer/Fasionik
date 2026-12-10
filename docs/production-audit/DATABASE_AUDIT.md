# FASIONIK® V1.0 — Database Audit

## 1. Existing Schema Inspection (`supabase/schema.sql`)

| Table | Columns & Constraints | RLS Enabled | RLS Policies | Status |
|---|---|---|---|---|
| `public.users` | `id` (uuid PK), `name`, `email`, `role` (`customer`/`admin`), `password_hash`, `created_at`, `unique(email, role)` | Yes | None | Active (accessed via `SUPABASE_SERVICE_ROLE_KEY`) |
| `public.products` | `id` (text PK), `name`, `slug` (unique), `price` (>=0), `compare_at`, `category`, `description`, `images` (jsonb), `colors` (jsonb), `sizes` (jsonb), `tags` (jsonb), `featured`, `status` (`active`/`draft`), `sku`, `provider`, `provider_url`, `stock` (>=0), `created_at` | Yes | None | Active |
| `public.orders` | `id` (text PK), `customer_name`, `customer_email`, `customer_phone`, `shipping_address`, `payment_method`, `payment_status` (`pending`/`paid`/`failed`/`cod`), `razorpay_order_id`, `razorpay_payment_id`, `subtotal`, `shipping_fee`, `total`, `status`, `created_at` | Yes | None | Active |
| `public.order_items` | `id` (uuid PK), `order_id` (FK -> `orders.id`), `product_id` (FK -> `products.id`), `name`, `size`, `color`, `qty` (>0), `price`, `image` | Yes | None | Active |
| `public.categories` | `id` (text PK), `name` (unique), `slug` (unique), `image`, `sort_order`, `created_at` | Yes | None | Defined in `schema.sql`; must be executed in Supabase SQL Editor |
| `public.site_settings` | `key` (text PK), `value` (jsonb), `updated_at` | Yes | None | Defined in `schema.sql`; must be executed in Supabase SQL Editor |

---

## 2. Database Findings

### DB-01: Missing `product_variants` & Per-Variant Inventory
- **Severity:** **HIGH**
- **Location:** `supabase/schema.sql` (`products` table, lines 16–35)
- **Issue:** `colors` and `sizes` are stored as `jsonb` arrays on `products`, with a single `stock` integer. There is no `variants` table tracking stock or SKU per `(product_id, size, color)`.
- **Recommended Fix:** Add `public.product_variants (id, product_id, size, color, sku unique, stock >= 0, price_override)` and an atomic Postgres RPC `reserve_variant_stock(variant_id, qty)`.

### DB-02: Missing `payments`, `fulfilments`, `addresses`, and `carts` Tables
- **Severity:** **HIGH**
- **Location:** `supabase/schema.sql`
- **Issue:**
  - Payment webhook events and refunds have no `payments` audit table (needed for idempotent webhook processing).
  - POD supplier orders, production status, and courier tracking have no `fulfilments` / `shipments` table.
  - Logged-in customers have no `addresses` or persistent `carts` table.
- **Recommended Fix:** Add `payments`, `fulfilments`, `returns`, `addresses`, and `carts` tables in Phase 2–6 migrations.

### DB-03: `order_items.product_id` Foreign Key Blocks Product Deletion
- **Severity:** **MEDIUM**
- **Location:** `supabase/schema.sql` (line 57)
- **Issue:** `product_id text not null references public.products(id)` has no `ON DELETE` clause. Once a product has been ordered, deleting it from `/admin` will fail at the Postgres FK constraint (while `saveProducts` silently ignores the error!).
- **Recommended Fix:** Archive products (`status = 'archived'`) instead of hard-deleting ordered products, or set `ON DELETE RESTRICT` with explicit error handling in the UI.

### DB-04: Supabase Client & Secret Usage
- **Severity:** **MEDIUM**
- **Location:** `lib/supabase.ts` (lines 11–18), `lib/storage.ts`
- **Observation:** `getSupabaseAdmin()` correctly runs only on the server using `SUPABASE_SERVICE_ROLE_KEY`. Because RLS is enabled with zero public policies, the `anon` / publishable key cannot read or mutate any table directly from the browser.
- **Gap:** If Supabase Auth is adopted later for customer accounts, explicit RLS policies (`auth.uid() = user_id`) will be needed for customer-scoped reads (`orders`, `addresses`, `carts`).

### DB-05: Storage Bucket (`product-images`) Policies
- **Severity:** **LOW**
- **Location:** `app/api/upload/route.ts` (lines 41–48)
- **Observation:** Uploads are performed server-side by authenticated admins into the public `product-images` bucket.
- **Recommendation:** Ensure `product-images` bucket policies deny anonymous `INSERT`/`UPDATE`/`DELETE` while allowing public `SELECT` for storefront media.
