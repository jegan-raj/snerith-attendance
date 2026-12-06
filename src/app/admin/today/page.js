import { isAdmin } from '@/lib/session';
import { Top, AutoRefresh } from '@/components/admin/AdminShell';
import TodayTable from '@/components/admin/TodayTable';
import { dayRecords } from '@/lib/attendance';
import { ymdOf, longDate } from '@/lib/time';

export default async function Today() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const today = ymdOf(new Date());
  return (<><AutoRefresh seconds={30} /><Top title="Today" sub={longDate(today)} /><TodayTable rows={await dayRecords(today)} /></>);
}
