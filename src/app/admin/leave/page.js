import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import LeaveAdmin from '@/components/admin/LeaveAdmin';
import { listLeaves, listLeaveRequests } from '@/lib/leaves';
import { listEmployees } from '@/lib/employees';

export default async function LeavePage() {
  if (!(await isAdmin())) return null;

  const [leaves, requests, emps] = await Promise.all([
    listLeaves(),
    listLeaveRequests(),
    listEmployees()
  ]);

  return (
    <>
      <Top
        title="Leave"
        sub="Review employee applications or add leave manually. Approved leave counts as On Leave, not Absent."
      />
      <LeaveAdmin
        leaves={leaves}
        requests={requests}
        employees={emps.filter(e => e.status === 'Active')}
      />
    </>
  );
}
