import { q } from './db';
import { HttpError } from './http';
import { toMin, isYmd } from './time';

let cache = null;
const SQL = `select company_name as "companyName", weekly_off as "weeklyOff", od_before as "odBefore", present_until as "presentUntil",
  night_after as "nightAfter", present_min_hours::float8 as "presentMinHours", half_min_hours::float8 as "halfMinHours" from settings where id = 1`;

export async function getSettings(fresh = false) {
  if (!fresh && cache && Date.now() - cache.t < 15000) return cache.v;
  const [row] = await q(SQL);
  cache = { t: Date.now(), v: row };
  return row;
}
export const rulesOf = s => ({ odBefore: s.odBefore, presentUntil: s.presentUntil, nightAfter: s.nightAfter, presentMinHours: s.presentMinHours, halfMinHours: s.halfMinHours });

export async function saveSettings(b) {
  const name = String(b.companyName || '').trim();
  if (!name) throw new HttpError('Company name is required.');
  const off = Number(b.weeklyOff);
  if (!(off >= 0 && off <= 6)) throw new HttpError('Choose the weekly off day.');
  for (const k of ['odBefore', 'presentUntil', 'nightAfter']) if (toMin(b[k]) == null) throw new HttpError('Use times like 09:30.');
  if (toMin(b.odBefore) >= toMin(b.presentUntil)) throw new HttpError('"OD before" must be earlier than "Half Day after".');
  const full = Number(b.presentMinHours), half = Number(b.halfMinHours);
  if (!(full > 0 && full <= 16) || !(half > 0 && half < full)) throw new HttpError('Hours must be: half-day hours smaller than full-day hours.');
  await q(`update settings set company_name=$1, weekly_off=$2, od_before=$3, present_until=$4, night_after=$5, present_min_hours=$6, half_min_hours=$7 where id=1`,
    [name, off, b.odBefore, b.presentUntil, b.nightAfter, full, half]);
  cache = null;
  return getSettings(true);
}

export async function listHolidays() {
  return q(`select holiday_date::text as date, name from holidays order by holiday_date`);
}
export async function addHoliday(date, name) {
  if (!isYmd(date)) throw new HttpError('Choose a valid date.');
  await q(`insert into holidays (holiday_date, name) values ($1::date, $2) on conflict (holiday_date) do update set name = excluded.name`, [date, String(name || '').trim().slice(0, 80)]);
}
export async function removeHoliday(date) {
  if (!isYmd(date)) throw new HttpError('Choose a valid date.');
  await q(`delete from holidays where holiday_date = $1::date`, [date]);
}
