
import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { q } from './db';
import { HttpError } from './http';
import { findByIdent } from './employees';
import { checkLock, failLogin, clearLock } from './throttle';

const sha = s =>
  createHash('sha256').update(s).digest('hex');

/** Employee login using Employee ID + 4-digit birth year. */
export async function login(ident, pin) {
  const employeeId = String(ident || '').trim();
  const birthYear = String(pin || '').trim();

  if (!employeeId) {
    throw new HttpError('Enter your Employee ID.');
  }

  if (!/^\d{4}$/.test(birthYear)) {
    throw new HttpError('Enter your 4-digit birth year.');
  }

  const key = 'lf:' + sha(employeeId.toLowerCase());

  await checkLock(key);

  const emp = await findByIdent(employeeId);

  const validEmployee =
    emp &&
    emp.status === 'Active' &&
    emp.empId.toLowerCase() === employeeId.toLowerCase() &&
    emp.passwordHash;

  const ok = validEmployee &&
    await bcrypt.compare(birthYear, emp.passwordHash);

  if (!ok) {
    await failLogin(key);
    throw new HttpError('Employee ID or birth year is incorrect.', 401);
  }

  await clearLock(key);

  return emp;
}

/** Email activation and OTP login are disabled. */
export async function sendCode() {
  throw new HttpError('Email verification is disabled.', 410);
}

/** Email password reset is disabled. */
export async function setPasswordWithCode() {
  throw new HttpError('Email password reset is disabled. Contact your admin.', 410);
}
