import AdminPanel from '@/components/admin-panel';
import { getSessionUser } from '@/lib/auth';
import { getAdStrip, getCategories, getOrders, getProducts } from '@/lib/storage';
import { DEFAULT_AD_STRIP } from '@/lib/ad-strip';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  const isAdmin = user?.role === 'admin';
  const [products, orders, categories, adStrip] = isAdmin
    ? await Promise.all([getProducts(), getOrders(), getCategories(), getAdStrip()])
    : [[], [], [], DEFAULT_AD_STRIP];

  return (
    <AdminPanel
      initialUser={isAdmin ? user : null}
      initialProducts={products}
      initialOrders={orders}
      initialCategories={categories}
      initialAdStrip={adStrip}
    />
  );
}
