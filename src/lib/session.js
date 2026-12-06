import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { createHash, timingSafeEqual } from 'node:crypto';
import { getEmployee as loadEmployee } from './employees';

const EMP_COOKIE = 'emp_session', ADM_COOKIE = 'adm_session';

function secret() {
  const s = process.env.SESSION_SECRET || (process.env.USE_PGLITE === '1' ? 'local-test-secret-local-test-secret' : '');
  if (s.length < 24) throw new Error('SESSION_SECRET is missing or too short. Add a long random text in the Vercel environment variables.');
  return new TextEncoder().encode(s);
}
const fingerprint = hash => createHash('sha256').update(String(hash || '')).digest('hex').slice(0, 12);
const secure = () => process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1';

async function setCookie(name, payload, days) {
  const token = await new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${days}d`).sign(secret());
  cookies().set(name, token, { httpOnly: true, secure: secure(), sameSite: 'lax', path: '/', maxAge: days * 86400 });
}
async function readCookie(name) {
  const t = cookies().get(name)?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, secret())).payload; } catch { return null; }
}

export const startEmployeeSession = emp => setCookie(EMP_COOKIE, { sub: emp.empId, pv: fingerprint(emp.passwordHash) }, 90);
export const endEmployeeSession = () => cookies().delete(EMP_COOKIE);

/** The signed-in employee, or null. Signing out happens automatically if the password changed or the account was removed. */
export async function getEmployee() {
  const p = await readCookie(EMP_COOKIE);
  if (!p) return null;
  const emp = await loadEmployee(p.sub);
  if (!emp || emp.status !== 'Active' || !emp.passwordHash || fingerprint(emp.passwordHash) !== p.pv) return null;
  return emp;
}

const same = (a, b) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };
export function checkAdminPasscode(pass) {
  const real = process.env.ADMIN_PASSCODE || (process.env.USE_PGLITE === '1' ? 'admin-test-1' : '');
  return real.length >= 6 && same(String(pass || ''), real);
}
export const startAdminSession = () => setCookie(ADM_COOKIE, { role: 'admin', pc: fingerprint(process.env.ADMIN_PASSCODE || 'admin-test-1') }, 30);
export const endAdminSession = () => cookies().delete(ADM_COOKIE);
export async function isAdmin() {
  const p = await readCookie(ADM_COOKIE);
  return !!p && p.role === 'admin' && p.pc === fingerprint(process.env.ADMIN_PASSCODE || 'admin-test-1');   // changing the passcode signs the admin out
}
