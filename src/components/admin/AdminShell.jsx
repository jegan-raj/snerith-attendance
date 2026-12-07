
'use client';

import { createContext, useContext, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Icon from '../Icon';
import { Art } from '../Art';
import { post } from '@/lib/client';

const Ctx = createContext({ pending: 0 });

const NAV = [
  ['/admin', 'Dashboard', 'grid'],
  ['/admin/today', 'Today', 'clock'],
  ['/admin/attendance', 'Attendance', 'calcheck'],
  ['/admin/employees', 'Employees', 'users'],
  ['/admin/vouchers', 'Vouchers', 'doc'],
  ['/admin/leave', 'Leave', 'cal'],
  ['/admin/monthly', 'Monthly', 'chart'],
  ['/admin/settings', 'Settings', 'gear']
];

export default function AdminShell({ company, pending, children }) {
  const path = usePathname();

  const signOut = async () => {
    try {
      await post('/api/admin/logout');
    } catch {}
    window.location.reload();
  };

  return (
    <Ctx.Provider value={{ pending }}>
      <div className="shell admin-shell">

        <nav className="side adm-side" aria-label="Admin navigation">

          <div className="sbrand">
            <img src="/logo.png" alt="" />
            <div>
              <b>{company}</b>
              <small>Mechanical Design Engineers</small>
            </div>
          </div>

          {NAV.map(([href, label, icon]) => (
            <Link
              key={href}
              href={href}
              prefetch
              className={path === href ? 'on' : ''}
            >
              <Icon name={icon} />
              <span className="lbl">{label}</span>

              {href === '/admin/vouchers' && pending > 0 && (
                <span className="bdg">{pending}</span>
              )}
            </Link>
          ))}

          <button className="logout" onClick={signOut}>
            <Icon name="out" />
            <span className="lbl">Logout</span>
          </button>

          <Art />

        </nav>

        <main className="adm-main">
          {children}
        </main>

      </div>
    </Ctx.Provider>
  );
}

/** Page heading with the bell and the admin chip. */
export function Top({ title, sub, children }) {
  const { pending } = useContext(Ctx);

  return (
    <header className="top">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>

      <div className="hr">
        {children}

        <Link
          href="/admin/vouchers"
          className="bell"
          aria-label="Vouchers waiting"
        >
          <Icon name="bell" />
          {pending > 0 && <span>{pending}</span>}
        </Link>

        <div className="adm">
          <span className="av">AD</span>
          <b>Admin</b>
        </div>
      </div>
    </header>
  );
}

/** Re-reads the page data every few seconds so numbers stay live. */
export function AutoRefresh({ seconds = 60 }) {
  const router = useRouter();

  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, seconds * 1000);

    return () => clearInterval(t);
  }, [router, seconds]);

  return null;
}
