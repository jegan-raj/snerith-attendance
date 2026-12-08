
import { q } from './db';
import { HttpError } from './http';
import { listEmployees } from './employees';
import { isYmd } from './time';

// Existing approved leave records
export const listLeaves = () =>
  q(`select
    id::text as id,
    emp_id as "empId",
    from_date::text as "from",
    to_date::text as "to",
    leave_type as type
    from leaves
    order by from_date desc
    limit 200`);

// Existing admin function: add approved leave
export async function addLeave(b) {
  const emp = (await listEmployees()).find(
    e => e.empId === String(b.empId || '').toUpperCase()
  );

  if (!emp) throw new HttpError('Choose an employee.');
  if (!isYmd(b.from) || !isYmd(b.to) || b.to < b.from) {
    throw new HttpError('Check the leave dates.');
  }

  const type = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].includes(b.type)
    ? b.type
    : 'Casual';

  await q(
    `insert into leaves (emp_id, from_date, to_date, leave_type)
     values ($1, $2::date, $3::date, $4)`,
    [emp.empId, b.from, b.to, type]
  );
}

// Existing admin function: remove approved leave
export async function removeLeave(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) {
    throw new HttpError('Invalid request.');
  }

  await q(`delete from leaves where id = $1::uuid`, [id]);
}

// Employee: submit a leave application
export async function createLeaveRequest(empId, b) {
  const emp = (await listEmployees()).find(
    e => e.empId === String(empId || '').toUpperCase()
  );

  if (!emp || emp.status !== 'Active') {
    throw new HttpError('Employee account not found.');
  }

  if (!isYmd(b.from) || !isYmd(b.to) || b.to < b.from) {
    throw new HttpError('Please check your leave dates.');
  }

  const type = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].includes(b.type)
    ? b.type
    : null;

  if (!type) throw new HttpError('Choose a valid leave type.');

  const reason = String(b.reason || '').trim();

  if (reason.length < 3 || reason.length > 500) {
    throw new HttpError('Reason must be between 3 and 500 characters.');
  }

  await q(
    `insert into leave_requests
      (emp_id, from_date, to_date, leave_type, reason)
     values ($1, $2::date, $3::date, $4, $5)`,
    [emp.empId, b.from, b.to, type, reason]
  );

  return { ok: true };
}

// Employee: view only their own applications
export async function listMyLeaveRequests(empId) {
  return q(
    `select
      id::text as id,
      from_date::text as "from",
      to_date::text as "to",
      leave_type as type,
      reason,
      status,
      admin_note as "adminNote",
      created_at as "createdAt"
     from leave_requests
     where emp_id = $1
     order by created_at desc
     limit 100`,
    [empId]
  );
}

// Admin: view all employee applications
export const listLeaveRequests = () =>
  q(
    `select
      id::text as id,
      emp_id as "empId",
      from_date::text as "from",
      to_date::text as "to",
      leave_type as type,
      reason,
      status,
      admin_note as "adminNote",
      created_at as "createdAt"
     from leave_requests
     order by created_at desc
     limit 500`
  );


// Admin: approve or reject a pending employee leave application.
// Approval creates the approved leave record in the same SQL statement.
export async function reviewLeaveRequest(id, status, adminNote = '') {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) {
    throw new HttpError('Invalid leave request.');
  }

  if (!['Approved', 'Rejected'].includes(status)) {
    throw new HttpError('Choose Approve or Reject.');
  }

  const note = String(adminNote || '').trim();
  if (note.length > 500) {
    throw new HttpError('Admin note must be 500 characters or less.');
  }

  const rows = await q(
    `with changed as (
       update leave_requests
       set status = $2, admin_note = $3
       where id = $1::uuid and status = 'Pending'
       returning emp_id, from_date, to_date, leave_type
     ),
     inserted as (
       insert into leaves (emp_id, from_date, to_date, leave_type)
       select emp_id, from_date, to_date, leave_type
       from changed
       where $2 = 'Approved'
       returning id
     )
     select (select count(*) from changed)::int as changed_count,
            (select count(*) from inserted)::int as inserted_count`,
    [id, status, note || null]
  );

  if (!rows[0]?.changed_count) {
    throw new HttpError('This request was already reviewed or could not be found. Refresh the page.');
  }

  return { ok: true };
}
