import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import MonthlyTools from '@/components/admin/MonthlyTools';
import { monthData } from '@/lib/reports';
import { ymdOf, isYm } from '@/lib/time';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export default async function Monthly({ searchParams }) {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const month = isYm(searchParams?.month) ? searchParams.month : ymdOf(new Date()).slice(0, 7);
  const d = await monthData(month);
  return (<>
    <Top title="Monthly summary" sub={d.label} />
    <MonthlyTools month={month} employees={d.employees.map(e => ({ empId: e.empId, name: e.name }))} />
    <div className="tw"><table className="grid-m"><thead><tr><th className="nm">Employee</th>
      {Array.from({ length: d.days }, (_, i) => <th key={i}>{i + 1}</th>)}<th>P</th><th>OD</th><th>H</th><th>A</th><th>L</th><th>Hours</th></tr></thead><tbody>
      {d.employees.map(e => <tr key={e.empId}><td className="nm"><b>{e.name}</b> <small>{e.empId}</small></td>
        {e.days.map(x => <td key={x.date} title={`${x.date} ${x.status}`}>{x.code ? <span className={'cell c-' + x.code}>{x.code}</span> : null}</td>)}
        <td><b>{e.totals.P}</b></td><td><b>{e.totals.OD}</b></td><td><b>{e.totals.H}</b></td><td><b>{e.totals.A}</b></td><td><b>{e.totals.L}</b></td><td><b>{e.totals.hours}</b></td></tr>)}
      {!d.employees.length && <tr><td className="empty" colSpan={d.days + 7} style={{ padding: 20 }}>No employees yet.</td></tr>}
    </tbody></table></div>
    <p style={{ color: 'var(--mute)', fontSize: 12.5, marginTop: 12 }}>P present · OD on duty · H half day · A absent · L on leave · WO weekly off · HL holiday · M missed punch · W working now</p>
  </>);
}
