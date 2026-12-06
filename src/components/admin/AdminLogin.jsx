'use client';
import { useState } from 'react';
import Icon from '../Icon';
import { Art } from '../Art';
import { post } from '@/lib/client';

export default function AdminLogin() {
  const [pass, setPass] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { await post('/api/admin/login', { passcode: pass }); window.location.reload(); }
    catch (er) { setErr(er.message); setBusy(false); }
  }
  return (
    <div className="split">
      <div className="hero">
        <div className="hbrand"><img className="hlogo" src="/logo.png" alt="SNERITH ENGINEERS logo" /><div><b>SNERITH</b><b>ENGINEERS</b><small>Build · Innovate · Grow</small></div></div>
        <div className="htext"><h2>Attendance<br />Management System</h2><p>Smart Workforce. Better Tomorrow.</p></div>
        <Art />
      </div>
      <div className="formside"><div className="fcard">
        <h1>Welcome Back 👋</h1><p className="fs">Admin dashboard. Sign in to continue</p>
        <form onSubmit={submit}>
          <div className="fld"><Icon name="lock" /><label className="sr">Admin passcode</label>
            <input type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} placeholder="Admin passcode" autoComplete="current-password" required />
            <button type="button" className="eye" aria-label="Show or hide" onClick={() => setShow(s => !s)}><Icon name="eye" /></button></div>
          <button className="signin" disabled={busy}>{busy && <span className="spin" />}Sign In →</button>
          <p className="err" role="alert">{err}</p>
        </form>
        <p className="ftag">Your Attendance. Our Priority</p>
      </div></div>
    </div>
  );
}
