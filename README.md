# AFTERHOURS® streetwear storefront

A Next.js 15 starter for a global, Gen-Z streetwear storefront with a product admin desk.

## Run locally
1. Install Node.js 20+.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Included
- Responsive storefront with editorial hero, product grid, category filters and search.
- Product quick view, size selection and demo cart.
- Admin product CRUD: name, slug, USD price, compare-at price, category, SKU, description, image URLs, colors, sizes, tags, featured flag, draft/published status, POD provider and source product URL.
- Provider-agnostic manual POD workflow.
- Four editable sample products.

## Important prototype limitations
This is a frontend starter, not a live commerce backend. Products and cart are saved in the current browser's localStorage. Admin is not password protected. Data does not sync across devices or customers. Checkout is a placeholder and does not charge money. Do not launch or collect customer data until you add:
- Database (e.g. Supabase/Postgres) and authenticated admin role.
- Server-side product APIs and image storage.
- Payment provider and verified webhook flow (Stripe, or region-appropriate provider).
- Shipping, taxes, returns and privacy/terms pages.
- POD integration or a reliable manual order-forwarding workflow.
- Currency/locale handling and product inventory/variant availability.

## Manual POD workflow
Create a product and mockups with your POD provider, then add it in Manage. Paste public image URLs, set the selling price and variants, note the provider and its source product URL, then publish. The provider field is metadata only; it does not place orders automatically.

## Brand
AFTERHOURS is a temporary working name. Check trademarks, domains and social handles before using it commercially.
# Fasionik
