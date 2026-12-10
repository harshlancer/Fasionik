import { getCategories, getProducts } from '@/lib/storage';
import CartPage from '@/components/CartPage';

export const dynamic = 'force-dynamic';

export default async function CartRoute() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return <CartPage initialProducts={products} initialCategories={categories} />;
}
