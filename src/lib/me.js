import { currentRecord, stateOf } from './attendance';
import { myVouchers, CATEGORIES } from './vouchers';
import { getSettings } from './settings';

/** Everything the employee screen needs, for the signed-in employee only: today's punch state and their own vouchers. */
export async function buildMe(emp) {
  const [rec, vouchers, settings] = await Promise.all([currentRecord(emp.empId), myVouchers(emp.empId), getSettings()]);
  return {
    empId: emp.empId, name: emp.name, department: emp.department, company: settings.companyName,
    state: stateOf(rec), inText: rec?.inText || '', outText: rec?.outText || '', checkIn: rec?.checkIn || null, checkOut: rec?.checkOut || null,
    status: rec?.status || '', hours: rec?.hours ?? null, presentMinHours: settings.presentMinHours,
    categories: CATEGORIES,
    vouchers: vouchers.map(v => ({ voucherNo: v.voucherNo, expenseDate: v.expenseDate, category: v.category, amount: v.amount, status: v.status, adminNote: v.adminNote }))
  };
}
