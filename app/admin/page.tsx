import AdminPanel from '@/components/admin-panel';
import { getSessionUser } from '@/lib/auth';
import { getOrders, getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  const isAdmin = user?.role === 'admin';
  const [products, orders] = isAdmin ? await Promise.all([getProducts(), getOrders()]) : [[], []];

  return (
    <AdminPanel
      initialUser={isAdmin ? user : null}
      initialProducts={products}
      initialOrders={orders}
    />
  );
}
