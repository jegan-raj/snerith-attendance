import { isAdmin } from '@/lib/session';
import Icon from '@/components/Icon';
import { Top, AutoRefresh } from '@/components/admin/AdminShell';
import { dashboardData } from '@/lib/dashboard';

const Kpi = ({ c, icon, label, v, tag }) => <div className={'kpi ' + c}><div className="ic"><Icon name={icon} /></div><div><span>{label}</span><b>{v}</b></div>{tag && <em>{tag}</em>}</div>;

function Trend({ t }) {
  const mx = Math.max(4, ...t.map(x => Math.max(x.in, x.absent))), step = Math.ceil(mx / 4), top = step * 4;
  const W = 560, H = 230, l = 34, ph = H - 40, pw = W - l - 8, gw = pw / t.length, bw = Math.min(24, gw / 3);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="trend" role="img" aria-label="Attendance trend, last 7 days">
      {[0, 1, 2, 3, 4].map(i => { const y = 12 + ph - (i / 4) * ph; return <g key={i}><line x1={l} x2={W - 8} y1={y} y2={y} className="gl" /><text x={l - 8} y={y + 4} textAnchor="end" className="ax">{i * step}</text></g>; })}
      {t.map((d, i) => {
        const cx = l + gw * i + gw / 2, h1 = (d.in / top) * ph, h2 = (d.absent / top) * ph;
        return <g key={d.date}><rect x={cx - bw - 1} y={12 + ph - h1} width={bw} height={h1} rx="3" className="b1" /><rect x={cx + 1} y={12 + ph - h2} width={bw} height={h2} rx="3" className="b2" /><text x={cx} y={H - 8} textAnchor="middle" className="ax">{d.label}</text></g>;
      })}
    </svg>
  );
}

export default async function Dashboard() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const d = await dashboardData(), s = d.stats, pct = s.total ? Math.round((s.present / s.total) * 100) : 0;
  const icons = { in: 'check', out: 'out', vou: 'doc' };
  return (<>
    <AutoRefresh seconds={60} />
    <Top title="Admin Dashboard" sub={`Overview of your organization · ${d.todayLabel}`} />
    <div className="kpis">
      <Kpi c="k-blue" icon="users" label="Total Employees" v={s.total} />
      <Kpi c="k-green" icon="check" label="Present Today" v={s.present} tag={pct + '%'} />
      <Kpi c="k-amber" icon="clock" label="Half Day Today" v={s.half} />
      <Kpi c="k-red" icon="x" label="Not in yet" v={s.notIn} />
    </div>
    <div className="mini"><div><b>{s.leave}</b><span>On leave today</span></div><div><b>{s.absent}</b><span>Absent (marked at night)</span></div><div><b>{s.vouchers}</b><span>Vouchers waiting</span></div></div>
    <div className="g2">
      <div className="card"><div className="ch"><h2>Attendance Trend</h2><div className="legend"><span><i style={{ background: '#2F4FCB' }} />Present</span><span><i style={{ background: '#EF5B66' }} />Absent</span></div></div><Trend t={d.trend} /></div>
      <div className="card"><div className="ch"><h2>Recent Activities</h2><a className="link" href="/admin/today">View All →</a></div>
        {d.activities.length ? d.activities.map((a, i) => <div className="ai" key={i}><span className={'ao ' + a.kind}><Icon name={icons[a.kind]} /></span><div>{a.text}</div><small>{a.when}</small></div>) : <div className="empty">No activity yet today.</div>}</div>
    </div>
    <div className="grid">
      <div className="card"><h2 style={{ marginBottom: 8 }}>Not in yet</h2>{d.notIn.length ? d.notIn.map(n => <div className="row" key={n.empId}><div>{n.name}<br /><small>{n.department}</small></div><small>{n.empId}</small></div>) : <div className="empty">Everyone is accounted for.</div>}</div>
      <div className="card"><h2 style={{ marginBottom: 8 }}>By department</h2>{d.dept.length ? d.dept.map(x => <div key={x.name} style={{ marginBottom: 12 }}><div className="row" style={{ border: 0, padding: 0 }}><span>{x.name}</span><small>{x.in} of {x.total}</small></div><div className="meter"><i style={{ width: (x.total ? (x.in / x.total) * 100 : 0) + '%' }} /></div></div>) : <div className="empty">No employees yet.</div>}</div>
    </div>
  </>);
}
