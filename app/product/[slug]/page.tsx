import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetail from '@/components/product-detail';
import { getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const products = await getProducts();
  const product = products.find((p) => p.slug === slug && p.status === 'active');
  if (!product) return { title: 'Product Not Found — FASIONIK®' };
  return {
    title: `${product.name} — FASIONIK®`,
    description: product.description,
    openGraph: {
      title: `${product.name} — FASIONIK®`,
      description: product.description,
      images: product.images[0] ? [{ url: product.images[0] }] : ['/og-image.png'],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getProducts();
  const active = products.filter((p) => p.status === 'active');
  const product = active.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = active.filter((p) => p.id !== product.id).slice(0, 4);
  return <ProductDetail product={product} related={related} />;
}
