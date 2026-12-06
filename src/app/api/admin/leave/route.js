import { route, HttpError } from '@/lib/http';
import { addLeave, removeLeave } from '@/lib/leaves';

export const POST = route(async ({ body }) => {
  if (body.action === 'add') { await addLeave(body); return { ok: true }; }
  if (body.action === 'remove') { await removeLeave(body.id); return { ok: true }; }
  throw new HttpError('Invalid request.');
}, { role: 'admin' });
