import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import LeaveAdmin from '@/components/admin/LeaveAdmin';
import { listLeaves } from '@/lib/leaves';
import { listEmployees } from '@/lib/employees';

export default async function LeavePage() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const [leaves, emps] = await Promise.all([listLeaves(), listEmployees()]);
  return (<><Top title="Leave" sub="Approved leave counts as On Leave, not Absent" /><LeaveAdmin leaves={leaves} employees={emps.filter(e => e.status === 'Active')} /></>);
}
