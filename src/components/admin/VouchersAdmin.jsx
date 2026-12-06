'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '../Icon';
import { Btn, Chip, Modal, useRun, useToast } from '../ui';
import { post } from '@/lib/client';
import { amountInWords } from '@/lib/words';

const money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export default function VouchersAdmin({ vouchers, company }) {
  const router = useRouter(), toast = useToast(), [run, busy] = useRun();
  const [filter, setFilter] = useState('Pending'), [cur, setCur] = useState(null), [note, setNote] = useState('');
  const sum = st => vouchers.filter(v => v.status === st).reduce((a, v) => a + v.amount, 0);
  const shown = vouchers.filter(v => filter === 'All' || v.status === filter);
  const open = v => { setCur(v); setNote(v.adminNote || ''); };
  async function decide(status) {
    const ok = await run(() => post('/api/admin/vouchers', { action: 'decide', id: cur.id, status, note }), `Voucher ${status.toLowerCase()}`);
    if (ok) { setCur(null); router.refresh(); }
  }
  async function receipt() {
    const r = await run(() => post('/api/admin/vouchers', { action: 'receipt', id: cur.id }));
    if (r?.url) window.open(r.url, '_blank', 'noopener');
  }
  return (<>
    <div className="mini"><div><b>{money(sum('Pending'))}</b><span>Waiting for approval</span></div><div><b>{money(sum('Approved'))}</b><span>Approved, to be paid</span></div><div><b>{money(sum('Paid'))}</b><span>Paid</span></div></div>
    <div className="tools"><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter">{['Pending', 'Approved', 'Paid', 'Rejected', 'All'].map(s => <option key={s}>{s}</option>)}</select></div>
    {shown.length ? (
      <div className="tw"><table><thead><tr><th>Voucher</th><th>Date</th><th>Employee</th><th>Category</th><th>Description</th><th className="n">Amount</th><th>Status</th><th /></tr></thead><tbody>
        {shown.map(v => <tr key={v.id}><td><b>{v.voucherNo}</b></td><td>{v.expenseDate}</td><td>{v.empName}</td><td>{v.category}</td><td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.description}</td><td className="n"><b>{money(v.amount)}</b></td><td><Chip s={v.status} /></td><td><button className="btn sm" onClick={() => open(v)}>Open</button></td></tr>)}
      </tbody></table></div>
    ) : <div className="card empty">No {filter === 'All' ? '' : filter.toLowerCase() + ' '}vouchers.</div>}

    <Modal open={!!cur} onClose={() => setCur(null)}>
      {cur && <>
        <div className="vs">
          <div className="top2"><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><img src="/logo.png" alt="" width="56" height="56" style={{ borderRadius: 8 }} /><div><h2>{company}</h2><div className="sub">EXPENSE CLAIM VOUCHER</div></div></div>
            <div style={{ textAlign: 'right' }}><b style={{ whiteSpace: 'nowrap' }}>{cur.voucherNo}</b><br /><Chip s={cur.status} /></div></div>
          <dl><dt>Claimant</dt><dd>{cur.empName} ({cur.empId})</dd><dt>Expense date</dt><dd>{cur.expenseDate}</dd><dt>Category</dt><dd>{cur.category}</dd><dt>Description</dt><dd>{cur.description}</dd>
            <dt>Receipt</dt><dd>{cur.hasReceipt ? <button className="link noprint" onClick={receipt}>View receipt</button> : 'Not attached'}</dd>
            {cur.adminNote && <><dt>Note</dt><dd>{cur.adminNote}</dd></>}</dl>
          <div className="amt"><b>{money(cur.amount)}</b><span>{amountInWords(cur.amount)}</span></div>
          <div className="sig"><div>Claimant</div><div>Approved by</div><div>Received by</div></div>
        </div>
        <div className="noprint"><label className="l">Note to employee (optional)</label><input value={note} onChange={e => setNote(e.target.value)} maxLength={200} />
          <div className="actrow"><button className="btn" onClick={() => setCur(null)}>Close</button><button className="btn" onClick={() => window.print()}><Icon name="print" />Print</button>
            <Btn className="btn no" loading={busy} onClick={() => decide('Rejected')}>Reject</Btn><Btn className="btn go" loading={busy} onClick={() => decide('Approved')}>Approve</Btn><Btn className="btn pri" loading={busy} onClick={() => decide('Paid')}>Mark paid</Btn></div></div>
      </>}
    </Modal>
  </>);
}
