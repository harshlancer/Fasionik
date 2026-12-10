import AdminPanel from '@/components/admin-panel';
import { getSessionUser } from '@/lib/auth';
import { getCategories, getOrders, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  const isAdmin = user?.role === 'admin';
  const [products, orders, categories] = isAdmin
    ? await Promise.all([getProducts(), getOrders(), getCategories()])
    : [[], [], []];

  return (
    <AdminPanel
      initialUser={isAdmin ? user : null}
      initialProducts={products}
      initialOrders={orders}
      initialCategories={categories}
    />
  );
}
