
'use client';

import { useEffect, useState } from 'react';
import { api, post } from '@/lib/client';
import { Btn, Spinner, useRun, useToast } from './ui';

const IST = { timeZone: 'Asia/Kolkata' };

const today = () => new Date().toLocaleDateString('en-CA', IST);

const types = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'];

export default function LeavePage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({
    from: '',
    to: '',
    type: 'Casual',
    reason: ''
  });

  const [run, busy] = useRun();
  const toast = useToast();

  const loadRequests = async () => {
    try {
      const result = await api('/api/leave');
      setRequests(result.requests || []);
    } catch (e) {
      toast(e.message || 'Unable to load leave applications.', { bad: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const on = key => e =>
    setF(s => ({ ...s, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();

    if (!f.from || !f.to || f.to < f.from) {
      toast('Please check your leave dates.', { bad: true });
      return;
    }

    if (f.from < today()) {
      toast('Past dates cannot be selected.', { bad: true });
      return;
    }

    if (f.reason.trim().length < 3) {
      toast('Please enter a valid reason.', { bad: true });
      return;
    }

    const result = await run(
      () => post('/api/leave', {
        ...f,
        reason: f.reason.trim()
      }),
      'Leave application submitted successfully.'
    );

    if (result) {
      setF({
        from: '',
        to: '',
        type: 'Casual',
        reason: ''
      });

      await loadRequests();
    }
  }

  const statusClass = status => {
    if (status === 'Approved') return 's-approved';
    if (status === 'Rejected') return 's-rejected';
    return 's-pending';
  };

  return (
    <div className="grid">
      <form className="card" onSubmit={submit}>
        <h2 style={{ marginBottom: 6 }}>Apply for Leave</h2>
        <p style={{ color: 'var(--mute)', marginTop: 0 }}>
          Submit your leave request for admin approval.
        </p>

        <label className="l">Leave Type</label>
        <select value={f.type} onChange={on('type')}>
          {types.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <div className="two">
          <div>
            <label className="l">From Date</label>
            <input
              type="date"
              value={f.from}
              min={today()}
              onChange={on('from')}
              required
            />
          </div>

          <div>
            <label className="l">To Date</label>
            <input
              type="date"
              value={f.to}
              min={f.from || today()}
              onChange={on('to')}
              required
            />
          </div>
        </div>

        <label className="l">Reason for Leave</label>
        <textarea
          value={f.reason}
          onChange={on('reason')}
          placeholder="Enter your reason for applying leave..."
          maxLength={500}
          rows={4}
          required
        />

        <button className="big" disabled={busy}>
          {busy && <Spinner />}
          {busy ? 'Submitting...' : 'Submit Leave Application'}
        </button>
      </form>

      <div className="card">
        <h2 style={{ marginBottom: 12 }}>My Leave Applications</h2>

        {loading ? (
          <div className="empty">Loading applications...</div>
        ) : requests.length === 0 ? (
          <div className="empty">
            You haven't applied for any leave yet.
          </div>
        ) : (
          requests.map(r => (
            <div className="v" key={r.id}>
              <div style={{ flex: 1 }}>
                <b>{r.type} Leave</b>
                <small>{r.from} to {r.to}</small>
                <small>Reason: {r.reason}</small>

                {r.adminNote && (
                  <small>Admin note: {r.adminNote}</small>
                )}
              </div>

              <span className={'chip ' + statusClass(r.status)}>
                {r.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
