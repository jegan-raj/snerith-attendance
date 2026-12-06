'use client';
import { useState } from 'react';
import { Chip } from '../ui';

const STATUSES = ['All', 'Present', 'OD', 'Half Day', 'Working', 'Absent', 'On Leave', 'Missed Punch'];
export default function TodayTable({ rows }) {
  const [q, setQ] = useState(''), [fs, setFs] = useState('All');
  const list = rows.filter(r => (fs === 'All' || r.status === fs) && (r.empName + ' ' + r.empId).toLowerCase().includes(q.toLowerCase()));
  return (<>
    <div className="tools"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or ID" aria-label="Search" />
      <select value={fs} onChange={e => setFs(e.target.value)} aria-label="Status">{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
    {list.length ? (
      <div className="tw"><table><thead><tr><th>Employee</th><th className="n">In</th><th className="n">Out</th><th className="n">Hours</th><th>Status</th></tr></thead><tbody>
        {list.map(r => <tr key={r.id}><td><b>{r.empName}</b> <small>{r.empId}</small>{r.nightShift ? <small> · night</small> : null}</td><td className="n">{r.inText}</td><td className="n">{r.outText}</td><td className="n">{r.hours ?? ''}</td><td><Chip s={r.status} /></td></tr>)}
      </tbody></table></div>
    ) : <div className="card empty">No punches match yet today.</div>}
  </>);
}
