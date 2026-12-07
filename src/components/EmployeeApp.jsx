
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { Art } from './Art';
import { Btn, Modal, Spinner, useRun, useToast } from './ui';
import { api, post } from '@/lib/client';
import LeavePage from './leavePage';

const IST = { timeZone: 'Asia/Kolkata' };
const money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const initials = n => String(n).split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

function useNow() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Compress the photo in the browser so uploads are fast even on a weak connection. */
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const d = c.toDataURL('image/jpeg', 0.75);
      resolve({ preview: d, data: d.split(',')[1] });
    };
    img.onerror = () => reject(new Error('That file is not a readable image.'));
    img.src = url;
  });
}

export default function EmployeeApp({ initial }) {
  const [me, setMe] = useState(initial);
  const [tab, setTab] = useState('home');
  const [slip, setSlip] = useState(null);
  const [night, setNight] = useState(false);
  const [welcome, setWelcome] = useState(null);
  const [run, busy] = useRun();
  const toast = useToast();
  const now = useNow();

  useEffect(() => {
    try {
      const w = sessionStorage.getItem('welcome');
      if (w) {
        setWelcome(w);
        sessionStorage.removeItem('welcome');
      }
    } catch {}
  }, []);

  const refresh = useCallback(async () => {
    try {
      setMe(await api('/api/me'));
    } catch (e) {
      if (e.status === 401) window.location.reload();
    }
  }, []);

  // keep the screen true when the phone wakes up or the tab is opened again
  useEffect(() => {
    const on = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', on);
    window.addEventListener('focus', on);
    return () => {
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('focus', on);
    };
  }, [refresh]);

  async function punch(nightShift) {
    setNight(false);
    const r = await run(() => post('/api/punch', nightShift === undefined ? {} : { nightShift }));
    if (!r) {
      refresh();
      return;
    }
    if (r.needsNight) {
      setNight(true);
      return;
    }
    setSlip({ type: r.type, time: r.time, status: r.status, hours: r.hours, night: r.nightShift });
    await refresh();
  }

  const signOut = async () => {
    try {
      await post('/api/auth/logout');
    } catch {}
    window.location.reload();
  };

  // live "work hours today"
  let mins = 0;
  if (me.checkIn && now) {
    mins = Math.max(0, Math.round(((me.checkOut ? new Date(me.checkOut) : now) - new Date(me.checkIn)) / 60000));
  }

  const target = (me.presentMinHours || 8) * 60;
  const st = me.state;

  const dateText = now
    ? now.toLocaleDateString('en-GB', { ...IST, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  const timeText = now
    ? now.toLocaleTimeString('en-IN', { ...IST, hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()
    : '';

  return (
    <div className="shell">
      <aside className="side emp-side">
        <div className="sbrand">
          <img src="/logo.png" alt="" />
          <div>
            <b>{me.company}</b>
            <small>Mechanical Design Engineers</small>
          </div>
        </div>

        <div className="me">
          <span className="av">{initials(me.name)}</span>
          <div>
            <b>{me.name}</b>
            <small>{me.empId}{me.department ? ' · ' + me.department : ''}</small>
          </div>
        </div>

        <button
          className={tab === 'home' ? 'on' : ''}
          onClick={() => {
            setTab('home');
            setSlip(null);
            window.scrollTo(0, 0);
          }}
        >
          <Icon name="grid" />
          <span className="lbl">Home</span>
        </button>

        <button
          className={tab === 'voucher' ? 'on' : ''}
          onClick={() => {
            setTab('voucher');
            setSlip(null);
            window.scrollTo(0, 0);
          }}
        >
          <Icon name="doc" />
          <span className="lbl">Claim voucher</span>
        </button>

        {/* NEW: Apply Leave button */}
        <button
          className={tab === 'leave' ? 'on' : ''}
          onClick={() => {
            setTab('leave');
            setSlip(null);
            window.scrollTo(0, 0);
          }}
        >
          <Icon name="cal" />
          <span className="lbl">Apply Leave</span>
        </button>

        <button className="logout" onClick={signOut}>
          <Icon name="out" />
          <span className="lbl">Logout</span>
        </button>

        <Art />
      </aside>

      <main>
        <div className="mtop">
          <img src="/logo.png" alt="" />
          <b>{me.company}</b>
        </div>

        <header className="top">
          <div>
            <h1>Hello, {me.name.split(' ')[0]} 👋</h1>
            <p>Have a great day at work!</p>
          </div>
          <div className="chips">
            <div className="chip2">
              <Icon name="user" />
              <span>ID: {me.empId}</span>
            </div>
            <div className="chip2">
              <Icon name="cal" />
              <span>{dateText || '\u00A0'}</span>
            </div>
            <div className="chip2">
              <Icon name="clock" />
              <span>{timeText || '\u00A0'}</span>
            </div>
          </div>
        </header>

        {welcome && (
          <div className="card welcome">
            <div>
              <h2>{welcome === 'activated' ? 'Account activated 🎉' : 'Password updated ✅'}</h2>
              <p>
                Your Employee ID is <b>{me.empId}</b>. Next time sign in with this ID (or your email) and your password. You stay signed in on this phone until you tap Logout.
              </p>
            </div>
            <button className="link" onClick={() => setWelcome(null)}>Got it</button>
          </div>
        )}

        {/* PAGE CONTENT */}
        {tab === 'home' ? (
          <>
            <div className="cards2">
              <div className="card">
                <div className="sc-head">
                  <h2>Attendance Today</h2>
                  <span className={'badge ' + (st === 'in' ? 'ok' : st === 'done' ? 'done' : '')}>
                    {st === 'in' ? 'On Duty' : st === 'done' ? 'Completed' : 'Not started'}
                  </span>
                </div>

                <div className="sc-body">
                  <div className={'bigicon ' + (st === 'in' ? 'ok' : st === 'done' ? 'done' : '')}>
                    <Icon name={st === 'none' ? 'clock' : 'check'} />
                  </div>
                  <div className="sc-txt">
                    <h3>{st === 'none' ? 'Not checked in' : st === 'in' ? 'Checked In' : 'Day complete'}</h3>
                    <p className="time">
                      {st === 'none' ? '--:--' : st === 'in' ? me.inText : `${me.inText} to ${me.outText}`}
                    </p>
                    <p className="muted">
                      {st === 'none' ? 'You have not punched in today.' : st === 'in' ? 'Ready to leave? Tap Punch out.' : `Status: ${me.status}`}
                    </p>
                  </div>
                </div>

                {st !== 'done' && (
                  <button className="big" onClick={() => punch()} disabled={busy}>
                    {busy && <Spinner />}
                    {busy ? 'Please wait…' : st === 'none' ? 'Punch in' : 'Punch out'}
                  </button>
                )}
              </div>

              <div className="card hours">
                <h2>Work Hours Today</h2>
                <p className="hbig">{Math.floor(mins / 60)}h {String(mins % 60).padStart(2, '0')}m</p>
                <p className="muted">Target: {me.presentMinHours}h 00m</p>
                <div className="pbar">
                  <i style={{ width: Math.min(100, (mins / target) * 100) + '%' }} />
                </div>
              </div>
            </div>

            <div className="tiles">
              <button className="tile" onClick={() => {
                setTab('voucher');
                setSlip(null);
              }}>
                <Icon name="wallet" />
                <b>Claim Voucher</b>
                <small>(Expenses)</small>
              </button>
            </div>
          </>
        ) : tab === 'voucher' ? (
          <VoucherForm
            me={me}
            onDone={async v => {
              setSlip({ voucher: v });
              await refresh();
            }}
          />
        ) : (
          <LeavePage />
        )}

        {slip && !slip.voucher && (
          <section className="slip" aria-live="polite">
            <h2>{slip.type === 'in' ? 'Punched in' : 'Punched out'}</h2>
            <p className="who">{me.name}</p>
            <dl>
              <dt>Time</dt>
              <dd>{slip.time}</dd>
              <dt>Status</dt>
              <dd>{slip.status}{slip.night ? ' (night shift)' : ''}</dd>
              {slip.type === 'out' && (
                <>
                  <dt>Hours today</dt>
                  <dd>{slip.hours} h</dd>
                </>
              )}
            </dl>
          </section>
        )}

        {slip?.voucher && (
          <section className="slip">
            <h2>Claim sent</h2>
            <p className="who">{me.name}</p>
            <dl>
              <dt>Voucher no</dt>
              <dd>{slip.voucher.voucherNo}</dd>
              <dt>Amount</dt>
              <dd>{money(slip.voucher.amount)}</dd>
              <dt>Status</dt>
              <dd>Pending</dd>
            </dl>
          </section>
        )}

        {me.vouchers.length > 0 && (
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Your voucher claims</h3>
            {me.vouchers.map(v => (
              <div className="v" key={v.voucherNo}>
                <div>
                  <b>{v.voucherNo}</b> · {money(v.amount)}
                  <small>{v.category} · {v.expenseDate}{v.adminNote ? ' · ' + v.adminNote : ''}</small>
                </div>
                <span className={'chip s-' + v.status} style={{ alignSelf: 'center' }}>
                  {v.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>

      <Modal open={night} onClose={() => setNight(false)}>
        <h2>Night shift?</h2>
        <p style={{ color: 'var(--mute)', margin: '0 0 6px' }}>
          It is after 6 PM. Are you starting a night shift?
        </p>
        <div className="actrow">
          <button className="btn" onClick={() => punch(false)}>No, normal check-in</button>
          <button className="btn pri" onClick={() => punch(true)}>Yes, night shift</button>
        </div>
      </Modal>
    </div>
  );
}

function VoucherForm({ me, onDone }) {
  const today = new Date().toLocaleDateString('en-CA', IST);
  const [f, setF] = useState({
    expenseDate: today,
    amount: '',
    category: me.categories[0],
    description: ''
  });
  const [photo, setPhoto] = useState(null);
  const [run, busy] = useRun();
  const toast = useToast();
  const on = k => e => setF(s => ({ ...s, [k]: e.target.value }));

  async function pick(e) {
    const file = e.target.files[0];
    setPhoto(null);
    if (!file) return;
    try {
      setPhoto(await shrink(file));
    } catch (er) {
      toast(er.message, { bad: true });
    }
  }

  async function submit(e) {
    e.preventDefault();
    const r = await run(() => post('/api/vouchers', { ...f, receipt: photo?.data || null }, 40000));
    if (r) {
      setF({ expenseDate: today, amount: '', category: me.categories[0], description: '' });
      setPhoto(null);
      onDone(r);
    }
  }

  return (
    <form className="card" onSubmit={submit} autoComplete="off">
      <h2 style={{ marginBottom: 14 }}>Claim a voucher</h2>
      <div className="two">
        <div>
          <label className="l">Expense date</label>
          <input type="date" value={f.expenseDate} max={today} onChange={on('expenseDate')} required />
        </div>
        <div>
          <label className="l">Amount (₹)</label>
          <input type="number" inputMode="decimal" min="1" step="0.01" value={f.amount} onChange={on('amount')} placeholder="0.00" required />
        </div>
      </div>

      <label className="l">Category</label>
      <select value={f.category} onChange={on('category')}>
        {me.categories.map(c => <option key={c}>{c}</option>)}
      </select>

      <label className="l">What was it for?</label>
      <textarea value={f.description} onChange={on('description')} maxLength={300} rows={3} placeholder="Site visit to Tuticorin port, bus fare" required />

      <label className="file">
        <span>{photo ? 'Receipt attached. Tap to change.' : 'Add receipt photo (optional)'}</span>
        <input type="file" accept="image/*" onChange={pick} />
        {photo && <img src={photo.preview} alt="Receipt preview" />}
      </label>

      <button className="big" disabled={busy}>
        {busy && <Spinner />}
        {busy ? 'Sending…' : 'Submit claim'}
      </button>
    </form>
  );
}
