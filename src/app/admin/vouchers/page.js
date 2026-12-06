import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import VouchersAdmin from '@/components/admin/VouchersAdmin';
import { allVouchers } from '@/lib/vouchers';
import { getSettings } from '@/lib/settings';

export default async function VouchersPage() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const [v, s] = await Promise.all([allVouchers(), getSettings()]);
  return (<><Top title="Vouchers" sub="Approve, reject, mark paid or print" /><VouchersAdmin vouchers={v} company={s.companyName} /></>);
}
