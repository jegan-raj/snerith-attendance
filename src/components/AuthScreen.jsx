'use client';
import { useState } from 'react';
import Icon from './Icon';
import { Art } from './Art';
import { post } from '@/lib/client';

const Field = ({ icon, label, children }) => <div className="fld"><Icon name={icon} /><label className="sr">{label}</label>{children}</div>;

export default function AuthScreen() {
  const [view, setView] = useState('signin');          // signin | recover
  const [mode, setMode] = useState('activate');        // activate | reset
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ ident: '', password: '', email: '', code: '', pw: '', pw2: '' });
  const [show, setShow] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: '', good: false });
  const [info, setInfo] = useState('');
  const on = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const err = text => setMsg({ text, good: false });
  const eye = k => <button type="button" className="eye" aria-label="Show or hide" onClick={() => setShow(s => ({ ...s, [k]: !s[k] }))}><Icon name="eye" /></button>;

  async function run(fn) {
    setBusy(true); setMsg({ text: '', good: false });
    try { await fn(); } catch (e) { err(e.message); setBusy(false); }
  }
  const enter = flag => { try { sessionStorage.setItem('welcome', flag); } catch {} window.location.reload(); };   // a full reload is the most reliable way to enter the app

  const signin = e => { e.preventDefault(); run(async () => { await post('/api/auth/login', { ident: f.ident, password: f.password }); enter(''); }); };
  const goRecover = m => { setMode(m); setStep(1); setMsg({ text: '', good: false }); if (f.ident.includes('@')) setF(s => ({ ...s, email: s.ident })); setView('recover'); };
  const sendCode = after => run(async () => { const r = await post('/api/auth/send-code', { email: f.email }); setBusy(false); setInfo(r.message); if (after) after(r); else setStep(2); });
  const finish = e => {
    e.preventDefault();
    if (f.pw !== f.pw2) return err('The two passwords do not match.');
    if (f.pw.length < 6) return err('Password must be at least 6 characters.');
    run(async () => { const r = await post('/api/auth/set-password', { email: f.email, code: f.code, password: f.pw }); enter(r.firstTime ? 'activated' : 'updated'); });
  };

  return (
    <div className="split">
      <div className="hero">
        <div className="hbrand"><img className="hlogo" src="/logo.png" alt="SNERITH ENGINEERS logo" /><div><b>SNERITH</b><b>ENGINEERS</b><small>Build · Innovate · Grow</small></div></div>
        <div className="htext"><h2>Attendance<br />Management System</h2><p>Smart Workforce. Better Tomorrow.</p></div>
        <Art />
      </div>
      <div className="formside"><div className="fcard">
        {view === 'signin' ? (<>
          <h1>Welcome Back 👋</h1><p className="fs">Sign in to continue</p>
          <form onSubmit={signin}>
            <Field icon="user" label="Employee ID or email"><input value={f.ident} onChange={on('ident')} placeholder="Employee ID or email" autoCapitalize="none" autoComplete="username" required /></Field>
            <Field icon="lock" label="Password"><input type={show.p ? 'text' : 'password'} value={f.password} onChange={on('password')} placeholder="Password" autoComplete="current-password" required />{eye('p')}</Field>
            <button className="signin" disabled={busy}>{busy && <span className="spin" />}Sign In →</button>
            <p className={'err' + (msg.good ? ' okmsg' : '')} role="alert">{msg.text}</p>
          </form>
          <div className="alinks"><button type="button" className="link" onClick={() => goRecover('reset')}>Forgot password?</button><button type="button" className="link" onClick={() => goRecover('activate')}>First time? Activate account</button></div>
        </>) : (<>
          <h1>{mode === 'reset' ? 'Reset your password' : 'Activate your account'}</h1>
          <p className="fs">{mode === 'reset' ? 'Enter your work email. We will email you a 6-digit code.' : 'New here? Enter the work email your admin registered. We will email you a 6-digit code.'}</p>
          {step === 1 ? (
            <form onSubmit={e => { e.preventDefault(); sendCode(); }}>
              <Field icon="mail" label="Work email"><input type="email" value={f.email} onChange={on('email')} placeholder="Your work email" autoComplete="email" required /></Field>
              <button className="signin" disabled={busy}>{busy && <span className="spin" />}Send code</button>
            </form>
          ) : (
            <form onSubmit={finish}>
              <p className="info">{info}</p>
              <Field icon="lock" label="6-digit code"><input value={f.code} onChange={on('code')} inputMode="numeric" maxLength={6} placeholder="6-digit code from your email" autoComplete="one-time-code" required /></Field>
              <Field icon="lock" label="New password"><input type={show.n ? 'text' : 'password'} value={f.pw} onChange={on('pw')} minLength={6} placeholder="Create password (6+ characters)" autoComplete="new-password" required />{eye('n')}</Field>
              <Field icon="lock" label="Confirm password"><input type={show.n ? 'text' : 'password'} value={f.pw2} onChange={on('pw2')} minLength={6} placeholder="Confirm password" autoComplete="new-password" required /></Field>
              <button className="signin" disabled={busy}>{busy && <span className="spin" />}{mode === 'reset' ? 'Reset password' : 'Create password'}</button>
              <div className="alinks"><button type="button" className="link" disabled={busy} onClick={() => sendCode(() => setMsg({ text: 'A new code was sent.', good: true }))}>Send a new code</button></div>
            </form>
          )}
          <p className={'err' + (msg.good ? ' okmsg' : '')} role="alert">{msg.text}</p>
          <button type="button" className="link" onClick={() => { setView('signin'); setMsg({ text: '', good: false }); }}>← Back to sign in</button>
        </>)}
        <p className="ftag">Your Attendance. Our Priority</p>
      </div></div>
    </div>
  );
}
