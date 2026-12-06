import AdminShell from '@/components/admin/AdminShell';
import AdminLogin from '@/components/admin/AdminLogin';
import { isAdmin } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { pendingVoucherCount } from '@/lib/vouchers';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin | SNERITH ENGINEERS' };

export default async function AdminLayout({ children }) {
  if (!(await isAdmin())) return <AdminLogin />;
  const [s, pending] = await Promise.all([getSettings(), pendingVoucherCount()]);
  return <AdminShell company={s.companyName} pending={pending}>{children}</AdminShell>;
}
