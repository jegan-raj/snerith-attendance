'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, Chip, Modal, useRun, useToast } from '../ui';
import { post } from '@/lib/client';

export default function EmployeesEditor({ employees }) {
  const router = useRouter(), toast = useToast(), [run, busy] = useRun();
  const [edit, setEdit] = useState(null), [ask, setAsk] = useState(null);
  const blank = { empId: '', name: '', department: '', role: '', email: '', status: 'Active' };
  const set = k => e => setEdit(s => ({ ...s, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    const r = await run(() => post('/api/admin/employees', { action: 'save', ...edit }));
    if (r) { setEdit(null); router.refresh(); toast(r.isNew ? `Added ${r.empId}. Ask them to open the app and tap "First time? Activate account" with this email.` : 'Employee saved', { ms: r.isNew ? 7000 : 3000 }); }
  }
  async function confirm() {
    const a = ask, r = await run(() => post('/api/admin/employees', { action: a.action, empId: a.e.empId }), a.action === 'reset' ? `Password reset for ${a.e.name}` : `${a.e.name} removed`);
    if (r) { setAsk(null); router.refresh(); }
  }
  return (<>
    <div className="tools"><button className="btn pri" onClick={() => setEdit(blank)}>Add employee</button></div>
    <div className="tw"><table><thead><tr><th>ID</th><th>Name</th><th>Department</th><th>Role</th><th>Account</th><th>Status</th><th /></tr></thead><tbody>
      {employees.map(e => <tr key={e.empId}><td>{e.empId}</td><td><b>{e.name}</b><br /><small>{e.email}</small></td><td>{e.department}</td><td>{e.role}</td>
        <td><Chip s={e.activated ? 'Activated' : 'Not activated'} /></td><td><Chip s={e.status} /></td>
        <td className="act"><div className="acts"><button className="btn sm" onClick={() => setEdit({ ...e })}>Edit</button>
          {e.activated && <button className="btn sm" onClick={() => setAsk({ action: 'reset', e })}>Reset password</button>}
          <button className="btn sm no" onClick={() => setAsk({ action: 'remove', e })}>Remove</button></div></td></tr>)}
      {!employees.length && <tr><td colSpan={7} className="empty" style={{ padding: 20 }}>No employees yet. Tap Add employee.</td></tr>}
    </tbody></table></div>

    <Modal open={!!edit} onClose={() => setEdit(null)}>
      {edit && <form onSubmit={save}>
        <h2>{edit.name && edit.empId ? 'Edit employee' : 'Add employee'}</h2>
        <label className="l">Employee ID</label><input value={edit.empId} onChange={set('empId')} readOnly={!!employees.find(x => x.empId === edit.empId)} placeholder="Leave empty: assigned automatically (E004...)" />
        <label className="l">Name</label><input value={edit.name} onChange={set('name')} required />
        <div className="two"><div><label className="l">Department</label><input value={edit.department} onChange={set('department')} /></div><div><label className="l">Role</label><input value={edit.role} onChange={set('role')} /></div></div>
        <label className="l">Work email (the employee activates their account with it)</label><input type="email" value={edit.email} onChange={set('email')} required />
        <label className="l">Status</label><select value={edit.status} onChange={set('status')}><option>Active</option><option>Inactive</option></select>
        <div className="actrow"><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button><Btn className="btn pri" loading={busy}>Save employee</Btn></div>
      </form>}
    </Modal>
    <Modal open={!!ask} onClose={() => setAsk(null)}>
      {ask && <><h2>{ask.action === 'reset' ? `Reset password for ${ask.e.name}?` : `Remove ${ask.e.name}?`}</h2>
        <p style={{ color: 'var(--mute)', margin: 0 }}>{ask.action === 'reset' ? 'Their password stops working and they are signed out. They then tap "Forgot password", get a code by email and choose a new password.' : `${ask.e.empId} can no longer sign in. Past attendance and vouchers stay. To keep the person but block access, set them Inactive instead.`}</p>
        <div className="actrow"><button className="btn" onClick={() => setAsk(null)}>Cancel</button><Btn className={ask.action === 'reset' ? 'btn pri' : 'btn no'} loading={busy} onClick={confirm}>{ask.action === 'reset' ? 'Reset' : 'Remove'}</Btn></div></>}
    </Modal>
  </>);
}
