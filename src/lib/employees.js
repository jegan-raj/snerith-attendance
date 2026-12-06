
import bcrypt from 'bcryptjs';
import { q } from './db';
import { HttpError } from './http';

const COLS = `
  emp_id as "empId",
  name,
  department,
  role,
  email,
  status,
  (password_hash is not null) as activated,
  created_at as "createdAt"
`;

const norm = r => ({
  ...r,
  createdAt: r.createdAt
    ? new Date(r.createdAt).toISOString()
    : null
});

function validateBirthYear(value) {
  const year = String(value || '').trim();
  const currentYear = new Date().getFullYear();

  if (!/^\d{4}$/.test(year)) {
    throw new HttpError('Enter a valid 4-digit birth year.');
  }

  const numericYear = Number(year);

  if (numericYear < 1900 || numericYear > currentYear) {
    throw new HttpError('Enter a valid birth year.');
  }

  return year;
}

export async function listEmployees() {
  return (
    await q(`select ${COLS} from employees order by emp_id`)
  ).map(norm);
}

export async function getEmployee(empId) {
  const [r] = await q(
    `select ${COLS}, password_hash as "passwordHash"
     from employees
     where emp_id = $1`,
    [empId]
  );

  return r ? norm(r) : null;
}

export async function findByIdent(ident) {
  const s = String(ident || '').trim();

  if (!s) return null;

  const [r] = await q(
    `select ${COLS}, password_hash as "passwordHash"
     from employees
     where lower(emp_id) = lower($1)
        or lower(email) = lower($1)
     limit 1`,
    [s]
  );

  return r ? norm(r) : null;
}

/** Admin creates or updates an employee. */
export async function saveEmployee(b) {
  let empId = String(b.empId || '').trim().toUpperCase();

  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim();
  const birthYearInput = String(b.birthYear || '').trim();

  if (!name) {
    throw new HttpError('Name is required.');
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new HttpError('Enter a valid work email.');
  }

  const status =
    b.status === 'Inactive' ? 'Inactive' : 'Active';

  try {
    if (!empId) {
      const [n] = await q(
        `select coalesce(
           max(substring(emp_id from 2)::int), 0
         ) + 1 as next
         from employees
         where emp_id ~ '^E[0-9]+$'`
      );

      empId = 'E' + String(n.next).padStart(3, '0');
    }

    const [existing] = await q(
      `select 1 from employees where emp_id = $1`,
      [empId]
    );

    let hash = null;

    if (birthYearInput) {
      const birthYear = validateBirthYear(birthYearInput);
      hash = await bcrypt.hash(birthYear, 10);
    }

    if (!existing && !hash) {
      throw new HttpError(
        'Enter the employee birth year to create the login PIN.'
      );
    }

    const values = [
      empId,
      name,
      String(b.department || '').trim(),
      String(b.role || '').trim(),
      email,
      status
    ];

    if (existing && hash) {
      await q(
        `update employees
         set name=$2,
             department=$3,
             role=$4,
             email=$5,
             status=$6,
             password_hash=$7
         where emp_id=$1`,
        [...values, hash]
      );
    } else if (existing) {
      await q(
        `update employees
         set name=$2,
             department=$3,
             role=$4,
             email=$5,
             status=$6
         where emp_id=$1`,
        values
      );
    } else {
      await q(
        `insert into employees
         (emp_id, name, department, role, email, status, password_hash)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [...values, hash]
      );
    }

    return {
      empId,
      isNew: !existing
    };

  } catch (e) {
    if (e.code === '23505') {
      throw new HttpError(
        'Another employee already uses this Employee ID or email.'
      );
    }

    throw e;
  }
}

export async function removeEmployee(empId) {
  const r = await q(
    `delete from employees
     where emp_id = $1
     returning emp_id`,
    [empId]
  );

  if (!r[0]) {
    throw new HttpError('Employee not found.', 404);
  }
}

/** Admin resets an employee's login PIN using their birth year. */
export async function resetPassword(empId, birthYearInput) {
  const birthYear = validateBirthYear(birthYearInput);
  const hash = await bcrypt.hash(birthYear, 10);

  const r = await q(
    `update employees
     set password_hash = $2
     where emp_id = $1
     returning emp_id`,
    [empId, hash]
  );

  if (!r[0]) {
    throw new HttpError('Employee not found.', 404);
  }
}
