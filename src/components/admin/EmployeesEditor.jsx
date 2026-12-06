
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Btn, Chip, Modal, useRun, useToast } from '../ui';
import { post } from '@/lib/client';

export default function EmployeesEditor({ employees }) {
  const router = useRouter();
  const toast = useToast();
  const [run, busy] = useRun();
  const [edit, setEdit] = useState(null);
  const [ask, setAsk] = useState(null);

  const blank = {
    empId: '',
    name: '',
    department: '',
    role: '',
    email: '',
    status: 'Active',
    password: ''
  };

  const set = k => e =>
    setEdit(s => ({ ...s, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();

    const r = await run(() =>
      post('/api/admin/employees', {
        action: 'save',
        ...edit
      })
    );

    if (r) {
      setEdit(null);
      router.refresh();

      toast(
        r.isNew
          ? `Employee ${r.empId} created. They can log in directly.`
          : 'Employee saved successfully.',
        { ms: 4000 }
      );
    }
  }

  async function confirm() {
    const a = ask;
    if (!a) return;

    if (a.action === 'reset' && a.password.length < 6) {
      toast('Password must be at least 6 characters.');
      return;
    }

    const payload = {
      action: a.action,
      empId: a.e.empId
    };

    if (a.action === 'reset') {
      payload.password = a.password;
    }

    const r = await run(
      () => post('/api/admin/employees', payload),
      a.action === 'reset'
        ? `Password updated for ${a.e.name}`
        : `${a.e.name} removed`
    );

    if (r) {
      setAsk(null);
      router.refresh();
    }
  }

  return (
    <>
      <div className="tools">
        <button
          className="btn pri"
          onClick={() => setEdit({ ...blank })}
        >
          Add employee
        </button>
      </div>

      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Role</th>
              <th>Account</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>

          <tbody>
            {employees.map(e => (
              <tr key={e.empId}>
                <td>{e.empId}</td>
                <td>
                  <b>{e.name}</b>
                  <br />
                  <small>{e.email}</small>
                </td>
                <td>{e.department}</td>
                <td>{e.role}</td>
                <td>
                  <Chip s={e.activated ? 'Activated' : 'Not activated'} />
                </td>
                <td>
                  <Chip s={e.status} />
                </td>

                <td className="act">
                  <div className="acts">
                    <button
                      className="btn sm"
                      onClick={() =>
                        setEdit({ ...e, password: '' })
                      }
                    >
                      Edit
                    </button>

                    <button
                      className="btn sm"
                      onClick={() =>
                        setAsk({
                          action: 'reset',
                          e,
                          password: ''
                        })
                      }
                    >
                      Set password
                    </button>

                    <button
                      className="btn sm no"
                      onClick={() =>
                        setAsk({ action: 'remove', e })
                      }
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {!employees.length && (
              <tr>
                <td colSpan={7} className="empty" style={{ padding: 20 }}>
                  No employees yet. Tap Add employee.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)}>
        {edit && (
          <form onSubmit={save}>
            <h2>
              {edit.name && edit.empId
                ? 'Edit employee'
                : 'Add employee'}
            </h2>

            <label className="l">Employee ID</label>
            <input
              value={edit.empId}
              onChange={set('empId')}
              readOnly={!!employees.find(x => x.empId === edit.empId)}
              placeholder="Leave empty for automatic ID"
            />

            <label className="l">Name</label>
            <input
              value={edit.name}
              onChange={set('name')}
              required
            />

            <div className="two">
              <div>
                <label className="l">Department</label>
                <input
                  value={edit.department}
                  onChange={set('department')}
                />
              </div>

              <div>
                <label className="l">Role</label>
                <input
                  value={edit.role}
                  onChange={set('role')}
                />
              </div>
            </div>

            <label className="l">Work email</label>
            <input
              type="email"
              value={edit.email}
              onChange={set('email')}
              required
            />

            <label className="l">Password</label>
            <input
              type="password"
              value={edit.password || ''}
              onChange={set('password')}
              minLength={6}
              maxLength={64}
              required={!employees.some(x => x.empId === edit.empId)}
              autoComplete="new-password"
              placeholder={
                employees.some(x => x.empId === edit.empId)
                  ? 'Leave blank to keep current password'
                  : 'Create employee password'
              }
            />

            <small>
              Minimum 6 characters. Passwords are securely hashed before saving.
            </small>

            <label className="l">Status</label>
            <select
              value={edit.status}
              onChange={set('status')}
            >
              <option>Active</option>
              <option>Inactive</option>
            </select>

            <div className="actrow">
              <button
                type="button"
                className="btn"
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>

              <Btn className="btn pri" loading={busy}>
                Save employee
              </Btn>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!ask} onClose={() => setAsk(null)}>
        {ask && (
          <>
            <h2>
              {ask.action === 'reset'
                ? `Set password for ${ask.e.name}`
                : `Remove ${ask.e.name}?`}
            </h2>

            {ask.action === 'reset' ? (
              <>
                <p style={{ color: 'var(--mute)' }}>
                  Enter a new password. The employee can use it immediately
                  with their existing Employee ID.
                </p>

                <label className="l">New password</label>
                <input
                  type="password"
                  value={ask.password}
                  minLength={6}
                  maxLength={64}
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  onChange={e =>
                    setAsk(s => ({
                      ...s,
                      password: e.target.value
                    }))
                  }
                />
              </>
            ) : (
              <p style={{ color: 'var(--mute)' }}>
                {ask.e.empId} can no longer sign in.
                Past attendance and vouchers will remain.
              </p>
            )}

            <div className="actrow">
              <button
                className="btn"
                onClick={() => setAsk(null)}
              >
                Cancel
              </button>

              <Btn
                className={ask.action === 'reset' ? 'btn pri' : 'btn no'}
                loading={busy}
                disabled={
                  ask.action === 'reset' && ask.password.length < 6
                }
                onClick={confirm}
              >
                {ask.action === 'reset'
                  ? 'Save new password'
                  : 'Remove employee'}
              </Btn>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
