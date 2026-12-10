import StoreShell from '@/components/StoreShell';
import { getCategories, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <section className="fk-section" style={{ maxWidth: 820 }}>
        <span className="fk-kicker">LEGAL</span>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', margin: '0 0 18px' }}>Privacy Policy</h1>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          FASIONIK® collects only the contact, shipping, and order details required to process your
          purchases and deliver drop notifications you opt into. Payment credentials are handled
          directly by Razorpay and are never stored on FASIONIK servers.
        </p>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          For data access or deletion requests, contact{' '}
          <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline' }}>
            support@fasionik.com
          </a>.
        </p>
      </section>
    </StoreShell>
  );
}
