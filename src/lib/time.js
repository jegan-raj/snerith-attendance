// All attendance times are worked out in Indian Standard Time.
export const TZ = 'Asia/Kolkata';

const F = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const CLOCK = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true });

export function parts(date = new Date()) {
  const o = {};
  for (const p of F.formatToParts(date)) o[p.type] = p.value;
  return { ymd: `${o.year}-${o.month}-${o.day}`, y: +o.year, m: +o.month, d: +o.day, mins: +o.hour * 60 + +o.minute };
}
export const ymdOf = d => parts(d).ymd;
export const minsOf = d => parts(d).mins;
export const clock = d => (d ? CLOCK.format(new Date(d)).toUpperCase() : '');
export const hhmmOf = d => { if (!d) return ''; const m = minsOf(new Date(d)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

export function toMin(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}
export const isYmd = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(new Date(s + 'T00:00:00Z'));
export const isYm = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ''));

export function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const dowOf = ymd => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number), days = daysInMonth(y, m);
  return { y, m, days, first: `${ym}-01`, last: `${ym}-${String(days).padStart(2, '0')}` };
}
export function prevMonth(ymd) {
  let [y, m] = ymd.split('-').map(Number);
  m -= 1; if (m === 0) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}
export const monthName = ym => new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const longDate = ymd => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shortDate = ymd => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const istDate = (ymd, hhmm) => new Date(`${ymd}T${String(hhmm).padStart(5, '0')}:00+05:30`);
