import { createHash } from 'node:crypto';
import { route, HttpError } from '@/lib/http';
import { checkAdminPasscode, startAdminSession } from '@/lib/session';
import { checkLock, failLogin, clearLock } from '@/lib/throttle';

export const POST = route(async ({ req, body }) => {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const key = 'adm:' + createHash('sha256').update(ip).digest('hex').slice(0, 24);
  await checkLock(key);
  if (!checkAdminPasscode(body.passcode)) { await failLogin(key); throw new HttpError('Wrong passcode.', 401); }
  await clearLock(key);
  await startAdminSession();
  return { ok: true };
});
