import { route, HttpError } from '@/lib/http';
import { sendMonthly } from '@/lib/reports';
import { isYm } from '@/lib/time';

export const maxDuration = 60;
// Admin: send the monthly sheets now (each employee gets only their own). empId = one person; force = send again.
export const POST = route(async ({ body }) => {
  if (!isYm(body.month)) throw new HttpError('Choose a valid month.');
  return { ok: true, ...(await sendMonthly(body.month, { empId: body.empId || undefined, force: !!body.force })) };
}, { role: 'admin' });
