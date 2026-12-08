'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, useRun } from '../ui';
import { post } from '@/lib/client';

export default function LeaveAdmin({ leaves, requests = [], employees }) {
  const router = useRouter();
  const [run, busy] = useRun();
  const [f, setF] = useState({
    empId: employees[0]?.empId || '',
    from: '',
    to: '',
    type: 'Casual'
  });
  const [notes, setNotes] = useState({});

  const on = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const name = id => employees.find(e => e.empId === id)?.name || id;

  async function add(e) {
    e.preventDefault();
    if (await run(
      () => post('/api/admin/leave', { action: 'add', ...f }),
      'Leave added'
    )) {
      setF(s => ({ ...s, from: '', to: '' }));
      router.refresh();
    }
  }

  async function del(id) {
    if (await run(
      () => post('/api/admin/leave', { action: 'remove', id }),
      'Leave removed'
    )) router.refresh();
  }

  async function review(request, status) {
    const adminNote = notes[request.id] || '';
    const message = status === 'Approved'
      ? 'Leave request approved'
      : 'Leave request rejected';

    if (await run(
      () => post('/api/admin/leave', {
        action: 'review',
        id: request.id,
        status,
        adminNote
      }),
      message
    )) router.refresh();
  }

  const pending = requests.filter(r => r.status === 'Pending');

  return (
    <div className="grid">
      <section className="card">
        <div className="sc-head">
          <h2>Employee leave requests</h2>
          <span className="badge">{pending.length} Pending</span>
        </div>

        {requests.length === 0 ? (
          <div className="empty">No employee leave applications yet.</div>
        ) : (
          requests.map(request => (
            <article
              key={request.id}
              style={{
                padding: '14px 0',
                borderTop: '1px solid var(--line)'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 10,
                flexWrap: 'wrap'
              }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b>{name(request.empId)}</b>
                  <div className="muted">{request.empId}</div>
                  <div style={{ marginTop: 6 }}>
                    <b>{request.type} Leave</b>
                  </div>
                  <div className="muted">
                    {request.from} to {request.to}
                  </div>
                  <p style={{ margin: '7px 0', whiteSpace: 'pre-wrap' }}>
                    {request.reason}
                  </p>
                  {request.adminNote && (
                    <p className="muted" style={{ margin: '5px 0' }}>
                      Admin note: {request.adminNote}
                    </p>
                  )}
                </div>
                <span className={'chip s-' + request.status}>
                  {request.status}
                </span>
              </div>

              {request.status === 'Pending' && (
                <div style={{ marginTop: 10 }}>
                  <label className="l">Admin note (optional)</label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes[request.id] || ''}
                    onChange={e => setNotes(s => ({
                      ...s,
                      [request.id]: e.target.value
                    }))}
                    placeholder="Add a note for the employee..."
                  />
                  <div className="actrow">
                    <button
                      type="button"
                      className="btn no"
                      disabled={busy}
                      onClick={() => review(request, 'Rejected')}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="btn pri"
                      disabled={busy}
                      onClick={() => review(request, 'Approved')}
                    >
                      Approve
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))
        )}
      </section>

      <form className="card" onSubmit={add}>
        <h2 style={{ marginBottom: 6 }}>Add leave manually</h2>
        <label className="l">Employee</label>
        <select value={f.empId} onChange={on('empId')} required>
          {employees.map(e => (
            <option key={e.empId} value={e.empId}>
              {e.name} ({e.empId})
            </option>
          ))}
        </select>

        <div className="two">
          <div>
            <label className="l">From</label>
            <input type="date" value={f.from} onChange={on('from')} required />
          </div>
          <div>
            <label className="l">To</label>
            <input
              type="date"
              value={f.to}
              onChange={on('to')}
              min={f.from}
              required
            />
          </div>
        </div>

        <label className="l">Type</label>
        <select value={f.type} onChange={on('type')}>
          {['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <div className="actrow">
          <Btn className="btn pri" loading={busy}>Save leave</Btn>
        </div>
        <p style={{ fontSize: 13, color: 'var(--mute)', margin: '10px 0 0' }}>
          Manually added leave is treated as approved leave.
        </p>
      </form>

      <section className="card">
        <h2 style={{ marginBottom: 8 }}>Approved leave list</h2>
        {leaves.length ? leaves.map(l => (
          <div className="row" key={l.id}>
            <div>
              <b>{name(l.empId)}</b>
              <br />
              <small>{l.from} to {l.to} · {l.type}</small>
            </div>
            <button
              type="button"
              className="btn sm no"
              disabled={busy}
              onClick={() => del(l.id)}
            >
              Remove
            </button>
          </div>
        )) : (
          <div className="empty">No approved leave entered.</div>
        )}
      </section>
    </div>
  );
}
