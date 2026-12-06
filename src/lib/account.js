import bcrypt from 'bcryptjs';
import { createHash, randomInt } from 'node:crypto';
import { q } from './db';
import { HttpError } from './http';
import { findByIdent } from './employees';
import { checkLock, failLogin, clearLock, rateOk } from './throttle';
import { sendMail } from './mail';
import { getSettings } from './settings';

export const PW_MIN = 6;
const sha = s => createHash('sha256').update(s).digest('hex');
const codeHash = (code, email) => sha(`${code}|${email}|${process.env.SESSION_SECRET || 'dev'}`);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Sign in with Employee ID or email + password. */
export async function login(ident, password) {
  const key = 'lf:' + sha(String(ident || '').trim().toLowerCase());
  await checkLock(key);
  const emp = await findByIdent(ident);
  if (emp && emp.status === 'Active' && !emp.passwordHash) throw new HttpError('This account is not activated yet. Tap "First time? Activate account".');
  const ok = emp && emp.status === 'Active' && (await bcrypt.compare(String(password || ''), emp.passwordHash));
  if (!ok) { await failLogin(key); throw new HttpError('Employee ID/email or password is not correct.', 401); }
  await clearLock(key);
  return emp;
}

/** Step 1 of "Activate account" and "Forgot password": email a 6-digit code to the registered work email. */
export async function sendCode(email) {
  const em = String(email || '').trim().toLowerCase();
  if (!EMAIL.test(em)) throw new HttpError('Enter a valid email address.');
  const reply = { ok: true, message: `If this email is registered, a 6-digit code has been sent. It works for 10 minutes.` };
  const emp = await findByIdent(em);
  if (!emp || emp.status !== 'Active' || emp.email.toLowerCase() !== em) return reply;   // same answer, so nobody can guess which emails exist
  if (!(await rateOk('code:' + sha(em), 5, 3600))) throw new HttpError('Too many codes requested. Please try again in an hour.', 429);
  const code = String(randomInt(100000, 1000000));
  await q(`insert into otp_codes (email, code_hash, expires_at, tries) values ($1, $2, now() + interval '10 minutes', 0)
           on conflict (email) do update set code_hash = $2, expires_at = now() + interval '10 minutes', tries = 0`, [em, codeHash(code, em)]);
  const co = (await getSettings()).companyName;
  await sendMail({
    to: em, subject: `${co}: your verification code`,
    text: `Hello ${emp.name},\n\nYour verification code is ${code}\n\nIt works for 10 minutes. Use it to create or reset your attendance password.\nYour Employee ID is ${emp.empId}.\n\nIf you did not ask for this, ignore this email.\n\n${co}`,
    html: `<div style="font-family:Arial,sans-serif;color:#232D73"><h2 style="margin:0 0 8px">${co}</h2><p>Hello ${emp.name},</p><p>Your verification code is</p>
      <p style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:8px 0">${code}</p>
      <p>It works for 10 minutes. Use it to create or reset your attendance password.<br>Your Employee ID is <b>${emp.empId}</b>.</p>
      <p style="color:#667">If you did not ask for this, ignore this email.</p></div>`
  });
  return reply;
}

/** Step 2: check the code, save the new password (hashed) and return the employee. */
export async function setPasswordWithCode(email, code, password) {
  const em = String(email || '').trim().toLowerCase(), pw = String(password || '');
  if (pw.length < PW_MIN) throw new HttpError(`Password must be at least ${PW_MIN} characters.`);
  if (pw.length > 64) throw new HttpError('Password is too long (64 characters maximum).');
  const [row] = await q(`select code_hash, tries, expires_at > now() as valid from otp_codes where email = $1`, [em]);
  if (!row || !row.valid || row.tries >= 5) { await q(`delete from otp_codes where email = $1`, [em]); throw new HttpError('This code has expired. Please request a new one.'); }
  if (row.code_hash !== codeHash(String(code || '').trim(), em)) {
    await q(`update otp_codes set tries = tries + 1 where email = $1`, [em]);
    throw new HttpError('That code is not correct.');
  }
  const emp = await findByIdent(em);
  if (!emp || emp.status !== 'Active' || emp.email.toLowerCase() !== em) throw new HttpError('This account cannot be activated. Please contact the admin.');
  const hash = await bcrypt.hash(pw, 10);
  await q(`update employees set password_hash = $2 where emp_id = $1`, [emp.empId, hash]);
  await q(`delete from otp_codes where email = $1`, [em]);
  await clearLock('lf:' + sha(em)); await clearLock('lf:' + sha(emp.empId.toLowerCase()));
  return { emp: { ...emp, passwordHash: hash }, firstTime: !emp.passwordHash };
}
