import StoreShell from '@/components/StoreShell';
import { getCategories, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <section className="fk-section" style={{ maxWidth: 820 }}>
        <span className="fk-kicker">LEGAL</span>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', margin: '0 0 18px' }}>Terms of Service</h1>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          All prices on FASIONIK® are listed in Indian Rupees (INR) and are inclusive of applicable
          taxes. Orders are confirmed only upon successful payment verification (or COD
          confirmation) and available stock validation.
        </p>
        <p style={{ lineHeight: 1.8, color: '#333' }}>
          Questions regarding these terms may be directed to{' '}
          <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline' }}>
            support@fasionik.com
          </a>.
        </p>
      </section>
    </StoreShell>
  );
}
