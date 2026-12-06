import { q } from './db';
import { HttpError } from './http';
import { getSettings, rulesOf, listHolidays } from './settings';
import { evaluate } from './rules';
import { listEmployees } from './employees';
import { parts, ymdOf, toMin, clock, hhmmOf, istDate, isYmd, addDays, dowOf } from './time';

const COLS = `id::text as id, work_date::text as "workDate", emp_id as "empId", emp_name as "empName", check_in as "checkIn", check_out as "checkOut",
  night_shift as "nightShift", hours::float8 as hours, status, source`;
const iso = d => (d ? new Date(d).toISOString() : null);
export const norm = r => ({ ...r, checkIn: iso(r.checkIn), checkOut: iso(r.checkOut), inText: clock(r.checkIn), outText: clock(r.checkOut), inHHMM: hhmmOf(r.checkIn), outHHMM: hhmmOf(r.checkOut) });
export const IN_STATUSES = ['Present', 'OD', 'Half Day', 'Working'];

/** The record the employee is working on right now: an open check-in (last 20 hours), otherwise today's record. */
export async function currentRecord(empId, now = new Date()) {
  const [open] = await q(`select ${COLS} from attendance where emp_id = $1 and check_in is not null and check_out is null and check_in > $2::timestamptz - interval '20 hours' order by check_in desc limit 1`, [empId, now]);
  if (open) return norm(open);
  const [today] = await q(`select ${COLS} from attendance where emp_id = $1 and work_date = $2::date`, [empId, ymdOf(now)]);
  return today ? norm(today) : null;
}
export const stateOf = r => (!r || !r.checkIn ? 'none' : r.checkOut ? 'done' : 'in');

/** Check in, or check out if already checked in. After 6 PM the first call asks "night shift?" (needsNight). */
export async function punch(emp, { nightShift, now = new Date() } = {}) {
  const settings = await getSettings(), rules = rulesOf(settings);
  const rec = await currentRecord(emp.empId, now);

  if (rec && rec.checkIn && !rec.checkOut) {
    if ((now - new Date(rec.checkIn)) / 1000 < 30) throw new HttpError('You just checked in. Please wait a few seconds before checking out.');
    const ev = evaluate({ checkIn: rec.checkIn, checkOut: now, nightShift: rec.nightShift }, rules);
    const [row] = await q(`update attendance set check_out = $2, hours = $3, status = $4 where id = $1::uuid and check_out is null returning ${COLS}`, [rec.id, now, ev.hours, ev.status]);
    if (!row) throw new HttpError('You are already checked out.');
    return { ok: true, type: 'out', time: clock(now), status: ev.status, hours: ev.hours };
  }
  if (rec && rec.checkOut) throw new HttpError('You have already completed today. See you tomorrow!');

  if (nightShift === undefined && parts(now).mins >= toMin(rules.nightAfter)) return { ok: true, needsNight: true };
  const [row] = await q(`insert into attendance (work_date, emp_id, emp_name, check_in, night_shift, status, source)
    values ($1::date, $2, $3, $4, $5, 'Working', 'App')
    on conflict (emp_id, work_date) do update set check_in = excluded.check_in, night_shift = excluded.night_shift, status = 'Working', hours = null
      where attendance.check_in is null
    returning ${COLS}`, [ymdOf(now), emp.empId, emp.name, now, nightShift === true]);
  if (!row) throw new HttpError('You have already checked in today.');
  return { ok: true, type: 'in', time: clock(now), status: 'Working', hours: null, nightShift: nightShift === true };
}

export async function dayRecords(date) {
  return (await q(`select ${COLS} from attendance where work_date = $1::date order by check_in nulls last, emp_name`, [date])).map(norm);
}

/** Admin: every record for a date + active employees that have no record yet. */
export async function adminDay(date) {
  if (!isYmd(date)) throw new HttpError('Choose a valid date.');
  const recs = await dayRecords(date), have = new Set(recs.map(r => r.empId));
  const missing = (await listEmployees()).filter(e => e.status === 'Active' && !have.has(e.empId) && e.createdAt.slice(0, 10) <= addDays(date, 1)).map(e => ({ empId: e.empId, name: e.name }));
  return { date, recs, missing };
}

/** Admin: correct (or add) a day. Hours and status follow the rules unless a status is chosen. */
export async function adminSave(b) {
  const date = b.date;
  if (!isYmd(date)) throw new HttpError('Choose a valid date.');
  const emp = (await listEmployees()).find(e => e.empId === String(b.empId || '').toUpperCase());
  if (!emp) throw new HttpError('Unknown employee.');
  const t = v => { if (!v) return null; if (toMin(v) == null) throw new HttpError('Use times like 09:30.'); return istDate(date, v); };
  const checkIn = t(b.checkIn); let checkOut = t(b.checkOut);
  if (checkOut && !checkIn) throw new HttpError('Add a check-in time too.');
  const night = !!b.nightShift;
  if (checkIn && checkOut && checkOut <= checkIn) {
    if (night) checkOut = new Date(checkOut.getTime() + 864e5); else throw new HttpError('Check-out must be after check-in (tick "Night shift" if it ends the next morning).');
  }
  const settings = await getSettings();
  const ev = evaluate({ checkIn, checkOut, nightShift: night }, rulesOf(settings));
  const status = b.status && b.status !== 'Auto' ? b.status : ev.status;
  if (!['Present', 'OD', 'Half Day', 'Absent', 'On Leave', 'Working', 'Missed Punch'].includes(status)) throw new HttpError('Invalid status.');
  await q(`insert into attendance (work_date, emp_id, emp_name, check_in, check_out, night_shift, hours, status, source)
    values ($1::date, $2, $3, $4, $5, $6, $7, $8, 'Admin edit')
    on conflict (emp_id, work_date) do update set check_in = $4, check_out = $5, night_shift = $6, hours = $7, status = $8, source = 'Admin edit', emp_name = $3`,
    [date, emp.empId, emp.name, checkIn, checkOut, night, ev.hours, status]);
  return { ok: true };
}

/** Last 7 days: people who came in, people absent. */
export async function trend(today) {
  const from = addDays(today, -6);
  const rows = await q(`select work_date::text as d, count(*) filter (where status in ('Present','OD','Half Day','Working'))::int as "inCount", count(*) filter (where status = 'Absent')::int as "absent"
    from attendance where work_date between $1::date and $2::date group by work_date`, [from, today]);
  const by = Object.fromEntries(rows.map(r => [r.d, r]));
  return Array.from({ length: 7 }, (_, i) => { const d = addDays(from, i); return { date: d, label: new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }), in: by[d]?.inCount || 0, absent: by[d]?.absent || 0 }; });
}

export const isOffDay = (ymd, settings, holidaySet) => dowOf(ymd) === settings.weeklyOff || holidaySet.has(ymd);

/** Nightly job for one finished day: mark forgotten check-outs, then mark absent or on leave. */
export async function closeDay(ymd, now = new Date()) {
  const missed = await q(`update attendance set status = 'Missed Punch', hours = null where check_in is not null and check_out is null and check_in < $1::timestamptz - interval '20 hours' and status = 'Working' returning id`, [now]);
  const settings = await getSettings();
  const holidays = new Set((await listHolidays()).map(h => h.date));
  if (isOffDay(ymd, settings, holidays)) return { day: ymd, off: true, missedPunch: missed.length, marked: 0 };
  const emps = (await listEmployees()).filter(e => e.status === 'Active' && e.createdAt.slice(0, 10) <= addDays(ymd, 1));
  const have = new Set((await dayRecords(ymd)).map(r => r.empId));
  const leaves = await q(`select emp_id as "empId" from leaves where from_date <= $1::date and to_date >= $1::date`, [ymd]);
  const onLeave = new Set(leaves.map(l => l.empId));
  let marked = 0;
  for (const e of emps) {
    if (have.has(e.empId)) continue;
    const r = await q(`insert into attendance (work_date, emp_id, emp_name, status, source) values ($1::date, $2, $3, $4, 'Auto') on conflict (emp_id, work_date) do nothing returning id`,
      [ymd, e.empId, e.name, onLeave.has(e.empId) ? 'On Leave' : 'Absent']);
    marked += r.length;
  }
  return { day: ymd, off: false, missedPunch: missed.length, marked };
}
