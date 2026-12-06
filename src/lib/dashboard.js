import { q } from './db';
import { listEmployees } from './employees';
import { dayRecords, trend, IN_STATUSES } from './attendance';
import { allVouchers } from './vouchers';
import { ymdOf, longDate } from './time';
import { getSettings } from './settings';

export async function dashboardData() {
  const today = ymdOf(new Date());
  const [settings, emps, board, tr, vouchers, leaves] = await Promise.all([
    getSettings(), listEmployees(), dayRecords(today), trend(today), allVouchers(),
    q(`select emp_id as "empId" from leaves where from_date <= $1::date and to_date >= $1::date`, [today])
  ]);
  const active = emps.filter(e => e.status === 'Active');
  const onLeave = new Set(leaves.map(l => l.empId));
  const came = new Set(board.filter(r => r.checkIn).map(r => r.empId));
  const notIn = active.filter(e => !came.has(e.empId) && !onLeave.has(e.empId));
  const dept = {};
  active.forEach(e => { const d = e.department || 'No department'; dept[d] ??= { name: d, total: 0, in: 0 }; dept[d].total++; });
  board.forEach(r => { const e = active.find(x => x.empId === r.empId); if (e && r.checkIn) dept[e.department || 'No department'].in++; });

  const events = [];
  board.forEach(r => {
    if (r.checkIn) events.push({ kind: 'in', at: r.checkIn, text: `${r.empName} checked in at ${r.inText}`, when: `Today, ${r.inText}` });
    if (r.checkOut) events.push({ kind: 'out', at: r.checkOut, text: `${r.empName} checked out at ${r.outText}`, when: `Today, ${r.outText}` });
  });
  events.sort((a, b) => new Date(b.at) - new Date(a.at));
  const more = vouchers.slice(0, 3).map(v => ({ kind: 'vou', text: `${v.empName} submitted voucher ${v.voucherNo}`, when: v.expenseDate }));

  return {
    company: settings.companyName, today, todayLabel: longDate(today),
    stats: {
      total: active.length,
      present: board.filter(r => IN_STATUSES.includes(r.status)).length,
      half: board.filter(r => r.status === 'Half Day').length,
      notIn: notIn.length, leave: active.filter(e => onLeave.has(e.empId)).length,
      absent: board.filter(r => r.status === 'Absent').length,
      vouchers: vouchers.filter(v => v.status === 'Pending').length
    },
    trend: tr, notIn: notIn.map(e => ({ empId: e.empId, name: e.name, department: e.department })),
    dept: Object.values(dept), activities: events.slice(0, 4).concat(more).slice(0, 7), board
  };
}
