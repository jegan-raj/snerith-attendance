
import { route, HttpError } from '@/lib/http';
import { saveEmployee, removeEmployee, resetPassword } from '@/lib/employees';

export const POST = route(async ({ body }) => {
  if (body.action === 'save') {
    return {
      ok: true,
      ...(await saveEmployee(body))
    };
  }

  if (body.action === 'remove') {
    await removeEmployee(body.empId);
    return { ok: true };
  }

  if (body.action === 'reset') {
    await resetPassword(body.empId, body.birthYear);
    return { ok: true };
  }

  throw new HttpError('Invalid request.');
}, { role: 'admin' });
