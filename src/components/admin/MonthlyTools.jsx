'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '../Icon';
import { Btn, Modal, useRun, useToast } from '../ui';
import { post } from '@/lib/client';

export default function MonthlyTools({ month, employees }) {
  const router = useRouter(), toast = useToast(), [run, busy] = useRun();
  const [ask, setAsk] = useState(false), [one, setOne] = useState('');
  async function send(force) {
    const r = await run(() => post('/api/admin/report/send', { month, empId: one || undefined, force }, 55000));
    if (!r) return;
    setAsk(false);
    toast(r.failed?.length ? `Sent ${r.sent}. Could not send to: ${r.failed.map(f => f.name).join(', ')}` : r.sent ? `Sent ${r.sent} email${r.sent === 1 ? '' : 's'}.` : `Nothing new to send (${r.skipped} already sent).`, { ms: 6000, bad: !!r.failed?.length });
  }
  return (<>
    <div className="tools">
      <input type="month" value={month} onChange={e => e.target.value && router.push('/admin/monthly?month=' + e.target.value)} aria-label="Month" />
      <a className="btn" href={`/api/admin/report?month=${month}`}><Icon name="download" />Download Excel</a>
      <button className="btn pri" onClick={() => setAsk(true)}><Icon name="send" />Send monthly emails</button>
    </div>
    <Modal open={ask} onClose={() => setAsk(false)}>
      <h2>Send monthly emails</h2>
      <p style={{ color: 'var(--mute)', margin: '0 0 10px' }}>Each employee receives <b>only their own</b> attendance for {month}, with their Excel sheet. This also runs by itself on the 1st of every month.</p>
      <label className="l">Send to</label>
      <select value={one} onChange={e => setOne(e.target.value)}><option value="">Everyone who has not received it yet</option>{employees.map(e => <option key={e.empId} value={e.empId}>{e.name} only</option>)}</select>
      <div className="actrow"><button className="btn" onClick={() => setAsk(false)}>Cancel</button><Btn className="btn" loading={busy} onClick={() => send(true)}>Send again to all selected</Btn><Btn className="btn pri" loading={busy} onClick={() => send(false)}>Send</Btn></div>
    </Modal>
  </>);
}
