import { q } from './db';
import { HttpError } from './http';

/** Wrong-password lock: 5 wrong tries lock that key for 15 minutes. */
export async function checkLock(key) {
  const [r] = await q(`select extract(epoch from (locked_until - now()))::int as wait from throttle where key = $1 and locked_until > now()`, [key]);
  if (r) throw new HttpError(`Too many wrong tries. Please wait ${Math.max(1, Math.ceil(r.wait / 60))} minutes, or use "Forgot password".`, 429);
}
export async function failLogin(key) {
  const [r] = await q(`select n, locked_until from throttle where key = $1`, [key]);
  const expired = r && r.locked_until && new Date(r.locked_until) < new Date();
  const n = (r && !expired ? r.n : 0) + 1;
  if (n >= 5) await q(`insert into throttle (key, n, locked_until) values ($1, 0, now() + interval '15 minutes') on conflict (key) do update set n = 0, locked_until = now() + interval '15 minutes'`, [key]);
  else await q(`insert into throttle (key, n, locked_until) values ($1, $2, null) on conflict (key) do update set n = $2, locked_until = null`, [key, n]);
}
export const clearLock = key => q(`delete from throttle where key = $1`, [key]);

/** Allow at most `max` calls per `windowSec` seconds for a key. Returns true if allowed. */
export async function rateOk(key, max, windowSec) {
  const [r] = await q(`insert into throttle (key, n, window_start) values ($1, 1, now())
    on conflict (key) do update set
      n = case when throttle.window_start < now() - make_interval(secs => $2) then 1 else throttle.n + 1 end,
      window_start = case when throttle.window_start < now() - make_interval(secs => $2) then now() else throttle.window_start end
    returning n`, [key, windowSec]);
  return r.n <= max;
}
