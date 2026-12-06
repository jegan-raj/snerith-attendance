import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import AttendanceEditor from '@/components/admin/AttendanceEditor';
import { adminDay } from '@/lib/attendance';
import { ymdOf, isYmd, longDate } from '@/lib/time';

export default async function AttendancePage({ searchParams }) {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const date = isYmd(searchParams?.date) ? searchParams.date : ymdOf(new Date());
  const d = await adminDay(date);
  return (<><Top title="Attendance records" sub={longDate(date)} /><AttendanceEditor date={date} recs={d.recs} missing={d.missing} /></>);
}
