
import { route, HttpError } from '@/lib/http';
import { getEmployee } from '@/lib/session';
import {
  createLeaveRequest,
  listMyLeaveRequests
} from '@/lib/leaves';

export const GET = route(async () => {
  const emp = await getEmployee();

  if (!emp) {
    throw new HttpError('Please sign in.', 401);
  }

  const requests = await listMyLeaveRequests(emp.empId);

  return { ok: true, requests };
});

export const POST = route(async ({ body }) => {
  const emp = await getEmployee();

  if (!emp) {
    throw new HttpError('Please sign in.', 401);
  }

  await createLeaveRequest(emp.empId, body);

  return { ok: true, message: 'Leave application submitted successfully.' };
});
