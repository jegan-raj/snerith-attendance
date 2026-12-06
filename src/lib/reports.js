import ExcelJS from 'exceljs';
import { q } from './db';
import { listEmployees } from './employees';
import { getSettings, listHolidays } from './settings';
import { sendMail } from './mail';
import { monthRange, dowOf, ymdOf, monthName, shortDate, clock } from './time';

const CODE = { Present: 'P', OD: 'OD', 'Half Day': 'H', Absent: 'A', 'On Leave': 'L', Working: 'W', 'Missed Punch': 'M' };
const COLORS = { P: ['DDF5E8', '1E9E63'], OD: ['E1EEFA', '2F7CC4'], H: ['EFE4FA', '7442A8'], A: ['FBE3E5', 'D64550'], L: ['E3E8EA', '5A6490'], WO: ['EEF1FB', '9AAAAD'], HL: ['E1EEFA', '2F7CC4'], M: ['FFE5D2', 'B5500F'], W: ['FFF3D6', '9A6400'] };
const LABEL = { P: 'Present', OD: 'OD', H: 'Half Day', A: 'Absent', L: 'On Leave', WO: 'Weekly off', HL: 'Holiday', M: 'Missed punch', W: 'Working' };
const BLUE = 'FF232D73';

/** Everything about one month: for each active employee, every day's code, times, hours and totals. */
export async function monthData(ym, onlyEmpId) {
  const R = monthRange(ym), settings = await getSettings(), today = ymdOf(new Date());
  const emps = (await listEmployees()).filter(e => e.status === 'Active' && (!onlyEmpId || e.empId === onlyEmpId));
  const rows = await q(`select work_date::text as d, emp_id as "empId", check_in as "checkIn", check_out as "checkOut", hours::float8 as hours, status from attendance
    where work_date between $1::date and $2::date`, [R.first, R.last]);
  const rec = new Map(rows.map(r => [r.empId + '|' + r.d, r]));
  const hol = new Map((await listHolidays()).map(h => [h.date, h.name]));
  const leaves = await q(`select emp_id as "empId", from_date::text as f, to_date::text as t from leaves where from_date <= $2::date and to_date >= $1::date`, [R.first, R.last]);

  const employees = emps.map(e => {
    const days = [], tot = { P: 0, OD: 0, H: 0, A: 0, L: 0, WO: 0, HL: 0, M: 0, hours: 0 };
    for (let d = 1; d <= R.days; d++) {
      const date = `${ym}-${String(d).padStart(2, '0')}`, r = rec.get(e.empId + '|' + date);
      let code = '', status = '';
      if (r) { code = CODE[r.status] || ''; status = r.status; }
      else if (date >= today || date < e.createdAt.slice(0, 10)) code = '';
      else if (hol.has(date)) { code = 'HL'; status = 'Holiday'; }
      else if (dowOf(date) === settings.weeklyOff) { code = 'WO'; status = 'Weekly off'; }
      else if (leaves.some(l => l.empId === e.empId && l.f <= date && l.t >= date)) { code = 'L'; status = 'On Leave'; }
      else { code = 'A'; status = 'Absent'; }
      if (tot[code] != null && code !== 'hours') tot[code]++;
      tot.hours += r?.hours || 0;
      days.push({ date, day: d, dow: dowOf(date), code, status, inText: clock(r?.checkIn), outText: clock(r?.checkOut), hours: r?.hours ?? null, note: hol.get(date) || '' });
    }
    tot.hours = Math.round(tot.hours * 100) / 100;
    return { empId: e.empId, name: e.name, department: e.department, email: e.email, days, totals: tot };
  });
  return { ym, label: monthName(ym), days: R.days, company: settings.companyName, employees };
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fill = hex => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + hex } });

function head(row) {
  row.eachCell(c => { c.fill = fill('232D73'); c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.alignment = { horizontal: 'center', vertical: 'middle' }; });
  row.height = 24;
}

/** The personal monthly sheet (Excel) for ONE employee. */
export async function employeeWorkbook(data, emp) {
  const wb = new ExcelJS.Workbook(); wb.creator = data.company;
  const ws = wb.addWorksheet('Attendance', { views: [{ state: 'frozen', ySplit: 7 }] });
  ws.columns = [{ width: 16 }, { width: 8 }, { width: 13 }, { width: 13 }, { width: 10 }, { width: 16 }];
  ws.mergeCells('A1:F1'); ws.getCell('A1').value = `${data.company}: Attendance, ${data.label}`; ws.getCell('A1').font = { size: 15, bold: true, color: { argb: BLUE } };
  ws.mergeCells('A2:F2'); ws.getCell('A2').value = `${emp.name} (${emp.empId})${emp.department ? ', ' + emp.department : ''}`; ws.getCell('A2').font = { bold: true };
  const t = emp.totals;
  ws.getCell('A4').value = 'Present'; ws.getCell('B4').value = t.P; ws.getCell('C4').value = 'OD'; ws.getCell('D4').value = t.OD; ws.getCell('E4').value = 'Half Day'; ws.getCell('F4').value = t.H;
  ws.getCell('A5').value = 'Absent'; ws.getCell('B5').value = t.A; ws.getCell('C5').value = 'On Leave'; ws.getCell('D5').value = t.L; ws.getCell('E5').value = 'Total hours'; ws.getCell('F5').value = t.hours;
  ['A4', 'C4', 'E4', 'A5', 'C5', 'E5'].forEach(a => { ws.getCell(a).font = { bold: true, color: { argb: BLUE } }; });
  ws.getRow(7).values = ['Date', 'Day', 'Check-in', 'Check-out', 'Hours', 'Status']; head(ws.getRow(7));
  emp.days.forEach((d, i) => {
    const r = ws.getRow(8 + i);
    r.values = [shortDate(d.date), DOW[d.dow], d.inText, d.outText, d.hours, d.status || (d.code ? LABEL[d.code] : '')];
    r.eachCell(c => { c.alignment = { horizontal: 'center' }; c.border = { bottom: { style: 'thin', color: { argb: 'FFD6DBF0' } } }; });
    const col = COLORS[d.code]; if (col) { const c = r.getCell(6); c.fill = fill(col[0]); c.font = { bold: true, color: { argb: 'FF' + col[1] } }; }
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Admin: whole-company register (summary + day grid) for a month. */
export async function registerWorkbook(data) {
  const wb = new ExcelJS.Workbook(); wb.creator = data.company;
  const s = wb.addWorksheet('Summary');
  s.columns = [{ width: 10 }, { width: 24 }, { width: 16 }, { width: 10 }, { width: 8 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 12 }];
  s.getRow(1).values = ['ID', 'Employee', 'Department', 'Present', 'OD', 'Half Day', 'Absent', 'On Leave', 'Total hours']; head(s.getRow(1));
  data.employees.forEach((e, i) => { const t = e.totals; const r = s.getRow(2 + i); r.values = [e.empId, e.name, e.department, t.P, t.OD, t.H, t.A, t.L, t.hours]; r.eachCell((c, n) => { if (n > 3) c.alignment = { horizontal: 'center' }; }); });
  const g = wb.addWorksheet('Register', { views: [{ state: 'frozen', xSplit: 2, ySplit: 1 }] });
  g.getColumn(1).width = 8; g.getColumn(2).width = 22;
  g.getRow(1).values = ['ID', 'Employee', ...Array.from({ length: data.days }, (_, i) => i + 1)]; head(g.getRow(1));
  data.employees.forEach((e, i) => {
    const r = g.getRow(2 + i); r.values = [e.empId, e.name, ...e.days.map(d => d.code)];
    e.days.forEach((d, k) => { const c = r.getCell(3 + k); c.alignment = { horizontal: 'center' }; const col = COLORS[d.code]; if (col) { c.fill = fill(col[0]); c.font = { bold: true, color: { argb: 'FF' + col[1] } }; } });
  });
  for (let k = 3; k < 3 + data.days; k++) g.getColumn(k).width = 4.5;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function emailHtml(data, e) {
  const t = e.totals;
  const chip = (n, label, c) => `<td style="padding:10px 14px;background:#${COLORS[c][0]};color:#${COLORS[c][1]};border-radius:10px;text-align:center"><div style="font-size:22px;font-weight:bold">${n}</div><div style="font-size:12px">${label}</div></td><td width="8"></td>`;
  const rows = e.days.map(d => {
    const col = COLORS[d.code];
    return `<tr><td style="padding:6px 10px;border-bottom:1px solid #E3E8F6">${shortDate(d.date)} <span style="color:#6672A3">${DOW[d.dow]}</span></td><td style="padding:6px 10px;border-bottom:1px solid #E3E8F6;text-align:center">${d.inText || ''}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #E3E8F6;text-align:center">${d.outText || ''}</td><td style="padding:6px 10px;border-bottom:1px solid #E3E8F6;text-align:center">${d.hours ?? ''}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #E3E8F6;text-align:center;font-weight:bold;${col ? `color:#${col[1]};background:#${col[0]}` : ''}">${d.status || ''}</td></tr>`;
  }).join('');
  return `<div style="font-family:Arial,sans-serif;color:#232D73;max-width:640px"><h2 style="margin:0 0 4px">${data.company}</h2><p style="margin:0 0 14px;color:#6672A3">Attendance for ${data.label}</p>
    <p>Hello ${e.name} (${e.empId}), here is your attendance for the month. The Excel sheet is attached.</p>
    <table cellspacing="0" cellpadding="0" style="margin:12px 0"><tr>${chip(t.P, 'Present', 'P')}${chip(t.OD, 'OD', 'OD')}${chip(t.H, 'Half Day', 'H')}${chip(t.A, 'Absent', 'A')}${chip(t.L, 'On Leave', 'L')}</tr></table>
    <p style="margin:0 0 10px">Total hours worked: <b>${t.hours}</b></p>
    <table cellspacing="0" style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#232D73;color:#fff"><th style="padding:8px">Date</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Status</th></tr>${rows}</table>
    <p style="color:#6672A3;font-size:12px;margin-top:14px">If anything looks wrong, please tell the admin. This email is only for you.</p></div>`;
}

/**
 * Month-end report: one email per employee, with ONLY that employee's own attendance and an Excel sheet.
 * Already-sent employees are skipped unless force is true. Pass empId to send to one person.
 */
export async function sendMonthly(ym, { empId, force } = {}) {
  const data = await monthData(ym, empId);
  const done = force ? new Set() : new Set((await q(`select emp_id from report_log where month = $1`, [ym])).map(r => r.emp_id));
  const todo = data.employees.filter(e => e.email && !done.has(e.empId));
  const failed = []; let sent = 0;
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(todo.slice(i, i + 4).map(async e => {
      try {
        const file = await employeeWorkbook(data, e);
        await sendMail({
          to: e.email, subject: `${data.company}: your attendance for ${data.label}`,
          text: `Hello ${e.name},\n\nYour attendance for ${data.label}: Present ${e.totals.P}, OD ${e.totals.OD}, Half Day ${e.totals.H}, Absent ${e.totals.A}, On Leave ${e.totals.L}. Total hours ${e.totals.hours}.\nThe full sheet is attached.\n\n${data.company}`,
          html: emailHtml(data, e), attachments: [{ filename: `Attendance-${ym}-${e.empId}.xlsx`, content: file }]
        });
        await q(`insert into report_log (month, emp_id) values ($1, $2) on conflict (month, emp_id) do update set sent_at = now()`, [ym, e.empId]);
        sent++;
      } catch (err) { console.error('monthly mail failed', e.empId, err.message); failed.push({ empId: e.empId, name: e.name, error: String(err.message || err).slice(0, 120) }); }
    }));
  }
  return { month: ym, sent, skipped: data.employees.length - todo.length, failed };
}
