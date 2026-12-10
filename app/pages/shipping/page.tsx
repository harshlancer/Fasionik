import StoreShell from '@/components/StoreShell';
import { getCategories, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function ShippingPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <section className="fk-section" style={{ maxWidth: 820 }}>
        <span className="fk-kicker">POLICY</span>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', margin: '0 0 18px' }}>Shipping Policy</h1>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          All FASIONIK® orders are dispatched within 48 business hours from order confirmation.
        </p>
        <ul style={{ lineHeight: 1.9, color: '#333' }}>
          <li>Orders ₹999 and above qualify for complimentary standard shipping across India.</li>
          <li>Orders below ₹999 carry a flat ₹149 shipping fee.</li>
          <li>Estimated transit times: 2–3 business days for metro cities; 3–5 business days for other serviceable PIN codes.</li>
        </ul>
      </section>
    </StoreShell>
  );
}
