import { q } from './db';
import { HttpError } from './http';
import { listEmployees } from './employees';
import { isYmd } from './time';

export const listLeaves = () => q(`select id::text as id, emp_id as "empId", from_date::text as "from", to_date::text as "to", leave_type as type from leaves order by from_date desc limit 200`);

export async function addLeave(b) {
  const emp = (await listEmployees()).find(e => e.empId === String(b.empId || '').toUpperCase());
  if (!emp) throw new HttpError('Choose an employee.');
  if (!isYmd(b.from) || !isYmd(b.to) || b.to < b.from) throw new HttpError('Check the leave dates.');
  const type = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].includes(b.type) ? b.type : 'Casual';
  await q(`insert into leaves (emp_id, from_date, to_date, leave_type) values ($1, $2::date, $3::date, $4)`, [emp.empId, b.from, b.to, type]);
}
export async function removeLeave(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw new HttpError('Invalid request.');
  await q(`delete from leaves where id = $1::uuid`, [id]);
}
