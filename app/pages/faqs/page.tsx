import StoreShell from '@/components/StoreShell';
import FaqAccordion, { type FaqItem } from '@/components/FaqAccordion';
import { getCategories, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const FAQS: FaqItem[] = [
  {
    q: 'How do FASIONIK oversized fits run?',
    a: 'Our Graphic Tees and Heavyweight Hoodies are cut with a boxy, drop-shoulder silhouette. Order your usual size for an intentional oversized drape, or size down once for a closer fit. Check the Size Guide (Inches / Cms) on every product page.',
  },
  {
    q: 'What fabric weights do you use?',
    a: 'Tees are cut from 240–260 GSM combed cotton jersey, while hoodies use 420 GSM French terry fleece. Exact GSM and care instructions are listed on each product detail page.',
  },
  {
    q: 'How long does shipping take across India?',
    a: 'Orders dispatch within 48 business hours. Metro deliveries typically arrive in 2–3 business days, and rest-of-India deliveries take 3–5 business days.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We support UPI, Credit & Debit Cards, Netbanking, and Wallets via Razorpay, as well as Cash on Delivery (COD) where serviceable.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'Unused, unwashed items with original tags intact are eligible for 7-day easy exchanges or returns from the date of delivery. Contact support@fasionik.com with your Order ID.',
  },
  {
    q: 'How do I track or modify an order?',
    a: 'Once your order is dispatched, tracking details are sent to the email address used at checkout. For address changes before dispatch, email support@fasionik.com immediately.',
  },
  {
    q: 'Do I need an account to place an order?',
    a: 'No. Guest checkout is supported, though creating an account saves your name and email for faster repeat orders.',
  },
];

export default async function FaqsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  return (
    <StoreShell initialProducts={products} initialCategories={categories}>
      <section className="fk-faq-layout">
        <div>
          <span className="fk-kicker">HELP CENTER</span>
          <h1 style={{ fontSize: 'clamp(42px, 6vw, 72px)', margin: '0 0 12px', lineHeight: 0.95 }}>
            FAQs
          </h1>
          <p style={{ fontSize: 14, color: '#8A8A8A', lineHeight: 1.65 }}>
            Everything you need to know about sizing, fabric GSM, shipping timelines, Razorpay
            payments, and returns. Still stuck? Email{' '}
            <a href="mailto:support@fasionik.com" style={{ textDecoration: 'underline', color: '#101010' }}>
              support@fasionik.com
            </a>.
          </p>
        </div>
        <FaqAccordion items={FAQS} />
      </section>
    </StoreShell>
  );
}
