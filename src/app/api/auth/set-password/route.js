import { route } from '@/lib/http';
import { setPasswordWithCode } from '@/lib/account';
import { startEmployeeSession } from '@/lib/session';

export const POST = route(async ({ body }) => {
  const { emp, firstTime } = await setPasswordWithCode(body.email, body.code, body.password);
  await startEmployeeSession(emp);
  return { ok: true, firstTime, empId: emp.empId };
});
