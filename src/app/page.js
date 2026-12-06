import AuthScreen from '@/components/AuthScreen';
import EmployeeApp from '@/components/EmployeeApp';
import { getEmployee } from '@/lib/session';
import { buildMe } from '@/lib/me';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const emp = await getEmployee();
  if (!emp) return <AuthScreen />;
  return <EmployeeApp initial={await buildMe(emp)} />;
}
