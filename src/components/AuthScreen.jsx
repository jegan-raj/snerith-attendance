
'use client';

import { useState } from 'react';
import Icon from './Icon';
import { Art } from './Art';
import { post } from '@/lib/client';

const Field = ({ icon, label, children }) => (
  <div className="fld">
    <Icon name={icon} />
    <label className="sr">{label}</label>
    {children}
  </div>
);

export default function AuthScreen() {
  const [f, setF] = useState({ ident: '', pin: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const on = key => e => {
    const value = e.target.value;
    setF(s => ({ ...s, [key]: value }));
  };

  const signin = async e => {
    e.preventDefault();
    setMsg('');

    if (!f.ident.trim()) {
      setMsg('Please enter your Employee ID.');
      return;
    }

    if (!/^\d{4}$/.test(f.pin)) {
      setMsg('Please enter your 4-digit birth year.');
      return;
    }

    setBusy(true);

    try {
      await post('/api/auth/login', {
        ident: f.ident.trim(),
        pin: f.pin
      });

      try {
        sessionStorage.setItem('welcome', '');
      } catch {}

      window.location.reload();
    } catch (error) {
      setMsg(error.message || 'Login failed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="split">
      <div className="hero">
        <div className="hbrand">
          <img
            className="hlogo"
            src="/logo.png"
            alt="SNERITH ENGINEERS logo"
          />
          <div>
            <b>SNERITH</b>
            <b>ENGINEERS</b>
            <small>Build · Innovate · Grow</small>
          </div>
        </div>

        <div className="htext">
          <h2>Attendance<br />Management System</h2>
          <p>Smart Workforce. Better Tomorrow.</p>
        </div>

        <Art />
      </div>

      <div className="formside">
        <div className="fcard">
          <h1>Welcome Back 👋</h1>
          <p className="fs">Sign in to continue</p>

          <form onSubmit={signin}>
            <Field icon="user" label="Employee ID">
              <input
                value={f.ident}
                onChange={on('ident')}
                placeholder="Enter your Employee ID"
                autoCapitalize="none"
                autoComplete="username"
                required
              />
            </Field>

            <Field icon="lock" label="Birth Year PIN">
              <input
                type="password"
                value={f.pin}
                onChange={on('pin')}
                placeholder="Enter birth year (YYYY)"
                inputMode="numeric"
                maxLength={4}
                pattern="[0-9]{4}"
                autoComplete="current-password"
                required
              />
            </Field>

            <button className="signin" disabled={busy}>
              {busy && <span className="spin" />}
              Sign In →
            </button>

            <p className="err" role="alert">{msg}</p>
          </form>

          <p className="ftag">Your Attendance. Our Priority</p>
        </div>
      </div>
    </div>
  );
}
