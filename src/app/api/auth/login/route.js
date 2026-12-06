
import { route } from '@/lib/http';
import { login } from '@/lib/account';
import { startEmployeeSession } from '@/lib/session';

export const POST = route(async ({ body }) => {
  const emp = await login(body.ident, body.pin);
  await startEmployeeSession(emp);
  return { ok: true };
});
