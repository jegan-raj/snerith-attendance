'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, useRun } from '../ui';
import { post } from '@/lib/client';

export default function LeaveAdmin({ leaves, employees }) {
  const router = useRouter(), [run, busy] = useRun();
  const [f, setF] = useState({ empId: employees[0]?.empId || '', from: '', to: '', type: 'Casual' });
  const on = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const name = id => employees.find(e => e.empId === id)?.name || id;
  async function add(e) { e.preventDefault(); if (await run(() => post('/api/admin/leave', { action: 'add', ...f }), 'Leave added')) { setF(s => ({ ...s, from: '', to: '' })); router.refresh(); } }
  async function del(id) { if (await run(() => post('/api/admin/leave', { action: 'remove', id }), 'Leave removed')) router.refresh(); }
  return (
    <div className="grid">
      <form className="card" onSubmit={add}><h2 style={{ marginBottom: 6 }}>Add leave</h2>
        <label className="l">Employee</label><select value={f.empId} onChange={on('empId')} required>{employees.map(e => <option key={e.empId} value={e.empId}>{e.name} ({e.empId})</option>)}</select>
        <div className="two"><div><label className="l">From</label><input type="date" value={f.from} onChange={on('from')} required /></div><div><label className="l">To</label><input type="date" value={f.to} onChange={on('to')} min={f.from} required /></div></div>
        <label className="l">Type</label><select value={f.type} onChange={on('type')}>{['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].map(t => <option key={t}>{t}</option>)}</select>
        <div className="actrow"><Btn className="btn pri" loading={busy}>Save leave</Btn></div>
        <p style={{ fontSize: 13, color: 'var(--mute)', margin: '10px 0 0' }}>On these days the nightly job marks the employee On Leave instead of Absent.</p></form>
      <div className="card"><h2 style={{ marginBottom: 8 }}>Leave list</h2>
        {leaves.length ? leaves.map(l => <div className="row" key={l.id}><div><b>{name(l.empId)}</b><br /><small>{l.from} to {l.to} · {l.type}</small></div><button className="btn sm no" disabled={busy} onClick={() => del(l.id)}>Remove</button></div>) : <div className="empty">No leave entered.</div>}</div>
    </div>
  );
}
