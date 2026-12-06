import { route, HttpError } from '@/lib/http';
import { saveSettings, addHoliday, removeHoliday } from '@/lib/settings';

export const POST = route(async ({ body }) => {
  if (body.action === 'save') { await saveSettings(body); return { ok: true }; }
  if (body.action === 'addHoliday') { await addHoliday(body.date, body.name); return { ok: true }; }
  if (body.action === 'removeHoliday') { await removeHoliday(body.date); return { ok: true }; }
  throw new HttpError('Invalid request.');
}, { role: 'admin' });
