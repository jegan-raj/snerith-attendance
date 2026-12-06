'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, Chip, Modal, useRun } from '../ui';
import { post } from '@/lib/client';

const STATUS = ['Auto', 'Present', 'OD', 'Half Day', 'Working', 'Absent', 'On Leave', 'Missed Punch'];
export default function AttendanceEditor({ date, recs, missing }) {
  const router = useRouter(), [run, busy] = useRun();
  const [edit, setEdit] = useState(null);
  const open = r => setEdit({ empId: r.empId, name: r.empName || r.name, checkIn: r.inHHMM || '', checkOut: r.outHHMM || '', status: 'Auto', nightShift: !!r.nightShift });
  const set = k => e => setEdit(s => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  async function save(e) {
    e.preventDefault();
    const ok = await run(() => post('/api/admin/attendance', { date, ...edit }), 'Attendance saved');
    if (ok) { setEdit(null); router.refresh(); }
  }
  return (<>
    <div className="tools"><input type="date" value={date} onChange={e => e.target.value && router.push('/admin/attendance?date=' + e.target.value)} aria-label="Date" /></div>
    {recs.length ? (
      <div className="tw"><table><thead><tr><th>Employee</th><th className="n">In</th><th className="n">Out</th><th className="n">Hours</th><th>Status</th><th>Source</th><th /></tr></thead><tbody>
        {recs.map(r => <tr key={r.id}><td><b>{r.empName}</b> <small>{r.empId}</small></td><td className="n">{r.inText}</td><td className="n">{r.outText}</td><td className="n">{r.hours ?? ''}</td><td><Chip s={r.status} /></td><td>{r.source}</td><td><button className="btn sm" onClick={() => open(r)}>Edit</button></td></tr>)}
      </tbody></table></div>
    ) : <div className="card empty">No records for this date.</div>}
    {missing.length > 0 && <div className="card" style={{ marginTop: 16 }}><h2 style={{ marginBottom: 8 }}>No record on this date</h2>
      {missing.map(m => <div className="row" key={m.empId}><span>{m.name} <small>{m.empId}</small></span><button className="btn sm" onClick={() => open(m)}>Add record</button></div>)}</div>}
    <Modal open={!!edit} onClose={() => setEdit(null)}>
      {edit && <form onSubmit={save}>
        <h2>Edit attendance</h2><p style={{ margin: 0, color: 'var(--mute)' }}>{edit.name} ({edit.empId}) · {date}</p>
        <div className="two"><div><label className="l">Check-in</label><input type="time" value={edit.checkIn} onChange={set('checkIn')} /></div><div><label className="l">Check-out</label><input type="time" value={edit.checkOut} onChange={set('checkOut')} /></div></div>
        <label className="l">Status</label><select value={edit.status} onChange={set('status')}>{STATUS.map(s => <option key={s}>{s}</option>)}</select>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}><input type="checkbox" style={{ width: 'auto' }} checked={edit.nightShift} onChange={set('nightShift')} />Night shift (check-out is the next morning)</label>
        <p style={{ fontSize: 13, color: 'var(--mute)', margin: '10px 0 0' }}>Auto works out OD, Present, Half Day or Absent from the times and your rules.</p>
        <div className="actrow"><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button><Btn className="btn pri" loading={busy}>Save</Btn></div>
      </form>}
    </Modal>
  </>);
}
