import { randomUUID } from 'node:crypto';
import { q } from './db';
import { HttpError } from './http';
import { uploadReceipt, removeReceipt, receiptUrl } from './storage';
import { ymdOf, addDays, isYmd } from './time';

export const CATEGORIES = ['Travel', 'Fuel', 'Food', 'Site expense', 'Material purchase', 'Tools & equipment', 'Other'];
const COLS = `id::text as id, voucher_no as "voucherNo", expense_date::text as "expenseDate", emp_id as "empId", emp_name as "empName", category, description,
  amount::float8 as amount, (receipt_path is not null) as "hasReceipt", status, admin_note as "adminNote", decided_at as "decidedAt", created_at as "createdAt"`;
const norm = r => ({ ...r, decidedAt: r.decidedAt ? new Date(r.decidedAt).toISOString() : null, createdAt: new Date(r.createdAt).toISOString() });

export async function createVoucher(emp, b) {
  const amount = Math.round(Number(b.amount) * 100) / 100;
  if (!(amount > 0 && amount <= 1000000)) throw new HttpError('Enter a valid amount.');
  if (!CATEGORIES.includes(b.category)) throw new HttpError('Choose a category.');
  const description = String(b.description || '').trim().slice(0, 300);
  if (!description) throw new HttpError('Add a short description.');
  const today = ymdOf(new Date());
  if (!isYmd(b.expenseDate)) throw new HttpError('Choose the expense date.');
  if (b.expenseDate > today) throw new HttpError('Expense date cannot be in the future.');
  if (b.expenseDate < addDays(today, -90)) throw new HttpError('Claims older than 90 days need the admin.');

  let path = null;
  if (b.receipt) {
    if (typeof b.receipt !== 'string' || b.receipt.length > 3_000_000) throw new HttpError('The receipt photo is too large.');
    const buf = Buffer.from(b.receipt, 'base64');
    if (buf.length < 100 || !(buf[0] === 0xff && buf[1] === 0xd8)) throw new HttpError('The receipt must be a photo (JPEG).');
    path = `${emp.empId}/${randomUUID()}.jpg`;
    await uploadReceipt(path, buf);
  }
  try {
    const [row] = await q(`insert into vouchers (expense_date, emp_id, emp_name, category, description, amount, receipt_path) values ($1::date,$2,$3,$4,$5,$6,$7) returning voucher_no as "voucherNo", amount::float8 as amount`,
      [b.expenseDate, emp.empId, emp.name, b.category, description, amount, path]);
    return row;
  } catch (e) { if (path) await removeReceipt(path); throw e; }
}

export async function myVouchers(empId) {
  return (await q(`select ${COLS} from vouchers where emp_id = $1 order by created_at desc limit 8`, [empId])).map(norm);
}
export async function allVouchers() {
  return (await q(`select ${COLS} from vouchers order by created_at desc limit 300`)).map(norm);
}
export async function pendingVoucherCount() {
  const [r] = await q(`select count(*)::int as n from vouchers where status = 'Pending'`);
  return r.n;
}
export async function decideVoucher(id, status, note) {
  if (!['Approved', 'Rejected', 'Paid', 'Pending'].includes(status)) throw new HttpError('Invalid status.');
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw new HttpError('Invalid request.');
  const r = await q(`update vouchers set status = $2, admin_note = $3, decided_at = case when $2 = 'Pending' then null else now() end where id = $1::uuid returning id`, [id, status, String(note || '').slice(0, 200)]);
  if (!r[0]) throw new HttpError('Voucher not found.', 404);
}
export async function voucherReceiptUrl(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw new HttpError('Invalid request.');
  const [r] = await q(`select receipt_path as p from vouchers where id = $1::uuid`, [id]);
  if (!r || !r.p) throw new HttpError('No receipt attached.', 404);
  return receiptUrl(r.p);
}
