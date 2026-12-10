import { Suspense } from 'react';
import { getCategories, getProducts, getReviews } from '@/lib/storage';
import CollectionView from '@/components/CollectionView';

export const dynamic = 'force-dynamic';

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [products, categories, reviews] = await Promise.all([
    getProducts(),
    getCategories(),
    getReviews(),
  ]);

  return (
    <Suspense fallback={null}>
      <CollectionView
        slug={slug}
        initialProducts={products}
        initialCategories={categories}
        initialReviews={reviews}
      />
    </Suspense>
  );
}
