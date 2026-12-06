'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, useRun } from '../ui';
import { post } from '@/lib/client';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export default function SettingsForm({ settings, holidays }) {
  const router = useRouter(), [run, busy] = useRun(), [run2, busy2] = useRun();
  const [s, setS] = useState(settings), [h, setH] = useState({ date: '', name: '' });
  const on = k => e => setS(x => ({ ...x, [k]: e.target.value }));
  async function save(e) { e.preventDefault(); if (await run(() => post('/api/admin/settings', { action: 'save', ...s }), 'Settings saved')) router.refresh(); }
  async function addH(e) { e.preventDefault(); if (await run2(() => post('/api/admin/settings', { action: 'addHoliday', ...h }), 'Holiday added')) { setH({ date: '', name: '' }); router.refresh(); } }
  async function delH(date) { if (await run2(() => post('/api/admin/settings', { action: 'removeHoliday', date }), 'Holiday removed')) router.refresh(); }
  return (
    <div className="grid">
      <form className="card" onSubmit={save}><h2 style={{ marginBottom: 6 }}>Attendance rules</h2>
        <label className="l">Company name</label><input value={s.companyName} onChange={on('companyName')} required />
        <label className="l">Weekly off</label><select value={s.weeklyOff} onChange={on('weeklyOff')}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
        <div className="two"><div><label className="l">OD if check-in before</label><input type="time" value={s.odBefore} onChange={on('odBefore')} required /></div><div><label className="l">Half Day if check-in after</label><input type="time" value={s.presentUntil} onChange={on('presentUntil')} required /></div></div>
        <div className="two"><div><label className="l">Ask "night shift?" after</label><input type="time" value={s.nightAfter} onChange={on('nightAfter')} required /></div><div><label className="l">Hours for Present / OD</label><input type="number" step="0.25" min="1" max="16" value={s.presentMinHours} onChange={on('presentMinHours')} required /></div></div>
        <label className="l">Minimum hours for a Half Day (less = Absent)</label><input type="number" step="0.25" min="0.5" max="12" value={s.halfMinHours} onChange={on('halfMinHours')} required />
        <div className="actrow"><Btn className="btn pri" loading={busy}>Save settings</Btn></div></form>
      <div className="card"><h2 style={{ marginBottom: 8 }}>Holidays</h2>
        <form onSubmit={addH} className="two" style={{ alignItems: 'end', marginBottom: 10 }}><div><label className="l">Date</label><input type="date" value={h.date} onChange={e => setH(x => ({ ...x, date: e.target.value }))} required /></div>
          <div><label className="l">Name</label><input value={h.name} onChange={e => setH(x => ({ ...x, name: e.target.value }))} placeholder="Pongal" /></div>
          <div style={{ gridColumn: '1 / -1' }}><Btn className="btn pri sm" loading={busy2}>Add holiday</Btn></div></form>
        {holidays.length ? holidays.map(x => <div className="row" key={x.date}><div><b>{x.date}</b><br /><small>{x.name}</small></div><button className="btn sm no" disabled={busy2} onClick={() => delH(x.date)}>Remove</button></div>) : <div className="empty">No holidays added.</div>}</div>
    </div>
  );
}
