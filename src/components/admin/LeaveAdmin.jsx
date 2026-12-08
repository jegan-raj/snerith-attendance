'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRun } from '../ui';
import { post } from '@/lib/client';

export default function LeaveAdmin({ leaves = [], requests = [], employees = [] }) {
  const router = useRouter();
  const [run, busy] = useRun();
  const [notes, setNotes] = useState({});

  const name = id => employees.find(e => e.empId === id)?.name || id;
  const pending = requests.filter(r => r.status === 'Pending');

  async function del(id) {
    if (await run(
      () => post('/api/admin/leave', { action: 'remove', id }),
      'Approved leave removed'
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

  return (
    <div className="admin-leave-grid">
      <section className="card admin-leave-card">
        <div className="sc-head">
          <h2>Employee leave requests</h2>
          <span className="badge">{pending.length} Pending</span>
        </div>

        {requests.length === 0 ? (
          <div className="empty">No employee leave applications yet.</div>
        ) : (
          <div className="admin-leave-requests">
            {requests.map(request => (
              <article className="admin-leave-request" key={request.id}>
                <div className="admin-leave-request-head">
                  <div className="admin-leave-person">
                    <b>{name(request.empId)}</b>
                    <small>{request.empId}</small>
                  </div>
                  <span className={'chip s-' + request.status}>
                    {request.status}
                  </span>
                </div>

                <div className="admin-leave-type">{request.type} Leave</div>
                <div className="muted">{request.from} to {request.to}</div>
                <p className="admin-leave-reason">{request.reason}</p>

                {request.adminNote && (
                  <p className="admin-leave-note">
                    Admin note: {request.adminNote}
                  </p>
                )}

                {request.status === 'Pending' && (
                  <div className="admin-leave-review">
                    <label className="l" htmlFor={'leave-note-' + request.id}>
                      Admin note (optional)
                    </label>
                    <textarea
                      id={'leave-note-' + request.id}
                      rows={2}
                      maxLength={500}
                      value={notes[request.id] || ''}
                      onChange={e => setNotes(s => ({
                        ...s,
                        [request.id]: e.target.value
                      }))}
                      placeholder="Add a note for the employee..."
                    />
                    <div className="admin-leave-actions">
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
            ))}
          </div>
        )}
      </section>

      <section className="card admin-leave-card">
        <div className="sc-head">
          <h2>Approved leave list</h2>
          <span className="badge ok">{leaves.length} Approved</span>
        </div>

        {leaves.length ? (
          <div className="admin-approved-leaves">
            {leaves.map(leave => (
              <div className="admin-approved-leave" key={leave.id}>
                <div className="admin-approved-info">
                  <b>{name(leave.empId)}</b>
                  <small>{leave.empId}</small>
                  <span>{leave.from} to {leave.to} · {leave.type}</span>
                </div>
                <button
                  type="button"
                  className="btn sm no admin-remove-leave"
                  disabled={busy}
                  onClick={() => del(leave.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No approved leave records.</div>
        )}
      </section>
    </div>
  );
}
