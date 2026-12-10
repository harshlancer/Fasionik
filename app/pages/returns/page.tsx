import StoreShell from '@/components/StoreShell';
import { getCategories, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function ReturnsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <section className="fk-section" style={{ maxWidth: 820 }}>
        <span className="fk-kicker">POLICY</span>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', margin: '0 0 18px' }}>
          Returns &amp; Exchanges
        </h1>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          FASIONIK® offers a 7-day easy exchange and return window from the date of delivery.
        </p>
        <ul style={{ lineHeight: 1.9, color: '#333' }}>
          <li>Items must be unworn, unwashed, and returned with original tags and packaging intact.</li>
          <li>Prepaid orders are refunded to the original payment source within 5–7 business days of quality inspection.</li>
          <li>To initiate a return or size exchange, email <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline' }}>support@fasionik.com</a> with your Order ID.</li>
        </ul>
      </section>
    </StoreShell>
  );
}
