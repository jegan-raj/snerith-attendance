import { route, HttpError } from '@/lib/http';
import { addLeave, removeLeave, reviewLeaveRequest } from '@/lib/leaves';

export const POST = route(async ({ body }) => {
  if (body.action === 'add') {
    await addLeave(body);
    return { ok: true };
  }

  if (body.action === 'remove') {
    await removeLeave(body.id);
    return { ok: true };
  }

  if (body.action === 'review') {
    await reviewLeaveRequest(body.id, body.status, body.adminNote);
    return { ok: true };
  }

  throw new HttpError('Invalid request.');
}, { role: 'admin' });
