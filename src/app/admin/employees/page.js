import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import EmployeesEditor from '@/components/admin/EmployeesEditor';
import { listEmployees } from '@/lib/employees';

export default async function EmployeesPage() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  return (<><Top title="Employees" sub="Add people, edit details, reset a password or remove someone" /><EmployeesEditor employees={await listEmployees()} /></>);
}
