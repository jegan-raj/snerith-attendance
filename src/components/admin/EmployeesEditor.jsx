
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
    birthYear: ''
  };

  const set = k => e =>
    setEdit(s => ({ ...s, [k]: e.target.value }));

  const isExisting = edit =>
    employees.some(x => x.empId === edit?.empId);

  async function save(e) {
    e.preventDefault();

    const existing = isExisting(edit);

    if (!existing && !edit.birthYear) {
      toast('Enter the employee birth year.');
      return;
    }

    if (edit.birthYear && !/^\d{4}$/.test(edit.birthYear)) {
      toast('Birth year must contain exactly 4 digits.');
      return;
    }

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
          ? `Employee ${r.empId} created successfully.`
          : 'Employee details updated successfully.',
        { ms: 4000 }
      );
    }
  }

  async function confirm() {
    const a = ask;
    if (!a) return;

    if (a.action === 'reset' && !/^\d{4}$/.test(a.birthYear || '')) {
      toast('Enter a valid 4-digit birth year.');
      return;
    }

    const payload = {
      action: a.action,
      empId: a.e.empId
    };

    if (a.action === 'reset') {
      payload.birthYear = a.birthYear;
    }

    const r = await run(
      () => post('/api/admin/employees', payload),
      a.action === 'reset'
        ? `PIN updated for ${a.e.name}`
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
                  <Chip s={e.activated ? 'PIN assigned' : 'PIN not assigned'} />
                </td>
                <td>
                  <Chip s={e.status} />
                </td>

                <td className="act">
                  <div className="acts">
                    <button
                      className="btn sm"
                      onClick={() =>
                        setEdit({ ...e, birthYear: '' })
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
                          birthYear: ''
                        })
                      }
                    >
                      Reset PIN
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
              {isExisting(edit) ? 'Edit employee' : 'Add employee'}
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

            <label className="l">Birth Year (Login PIN)</label>
            <input
              type="text"
              inputMode="numeric"
              value={edit.birthYear}
              onChange={set('birthYear')}
              maxLength={4}
              pattern="[0-9]{4}"
              required={!isExisting(edit)}
              placeholder={
                isExisting(edit)
                  ? 'Leave blank to keep current PIN'
                  : 'Example: 2002'
              }
            />

            <small>
              Enter the employee's birth year (YYYY). It will be securely
              hashed and used as their login PIN.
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
                ? `Reset PIN for ${ask.e.name}`
                : `Remove ${ask.e.name}?`}
            </h2>

            {ask.action === 'reset' ? (
              <>
                <p style={{ color: 'var(--mute)' }}>
                  Enter the employee's new birth year. Their previous PIN
                  will stop working immediately.
                </p>

                <label className="l">New Birth Year (YYYY)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={ask.birthYear}
                  maxLength={4}
                  pattern="[0-9]{4}"
                  placeholder="Example: 2002"
                  onChange={e =>
                    setAsk(s => ({
                      ...s,
                      birthYear: e.target.value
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
                  ask.action === 'reset' &&
                  !/^\d{4}$/.test(ask.birthYear || '')
                }
                onClick={confirm}
              >
                {ask.action === 'reset'
                  ? 'Update PIN'
                  : 'Remove employee'}
              </Btn>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
