import AdminPanel from '@/components/admin-panel';
import { getSessionUser } from '@/lib/auth';
import { getProducts } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  const isAdmin = user?.role === 'admin';
  const products = isAdmin ? await getProducts() : [];

  return (
    <AdminPanel
      initialUser={isAdmin ? user : null}
      initialProducts={products}
    />
  );
}
