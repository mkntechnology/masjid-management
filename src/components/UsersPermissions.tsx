import { useEffect, useMemo, useState } from 'react';
import {
  UsersRound, Plus, Pencil, Trash2, Save, Eye, EyeOff, ShieldCheck, Ban, X,
} from 'lucide-react';
import { useToast } from '../components/Toast';
import { hashPin } from '../lib/pinAuth';
import {
  MODULES, ROLE_LABELS, ROLE_PRESETS, SUPER_ADMIN_ID,
  loadUsers, saveUsers, buildUser, type AppUser, type ModuleKey,
} from '../lib/userStore';

const emptyForm = {
  name: '',
  email: '',
  roleLabel: 'Treasurer',
  pin: '',
  confirmPin: '',
  modules: [...ROLE_PRESETS.Treasurer],
  active: true,
};

export default function UsersPermissions() {
  const toast = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [showPin, setShowPin] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setUsers(loadUsers());
  }, []);

  function persist(next: AppUser[]) {
    setUsers(next);
    saveUsers(next);
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormOpen(true);
  }

  function openEdit(u: AppUser) {
    setEditingId(u.id);
    setForm({
      name: u.name,
      email: u.email,
      roleLabel: u.roleLabel,
      pin: '',
      confirmPin: '',
      modules: [...u.modules],
      active: u.active,
    });
    setFormOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) return toast('error', 'Full name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return toast('error', 'Enter a valid email address.');
    }
    const others = users.filter((u) => u.id !== editingId);
    if (others.some((u) => u.email === form.email.trim().toLowerCase())) {
      return toast('error', 'A user with this email already exists.');
    }
    const pinChanged = !editingId || form.pin.length > 0;
    if (pinChanged && form.pin.length !== 6) {
      return toast('error', 'PIN must be exactly 6 digits.');
    }
    if (pinChanged && form.pin !== form.confirmPin) {
      return toast('error', 'PINs do not match. Please re-enter them.');
    }
    if (form.modules.length === 0) {
      return toast('error', 'Select at least one module this user can access.');
    }
    const duplicatePin = form.pin.length === 6 ? await hashPin(form.pin) : null;
    if (duplicatePin && others.some((u) => u.pinHash === duplicatePin)) {
      return toast('error', 'This PIN is already used by another account. Choose a different PIN.');
    }
    const updated = await buildUser(
      {
        name: form.name,
        email: form.email,
        roleLabel: form.roleLabel,
        pin: form.pin || '000000',
        modules: form.modules,
        active: form.active,
      },
      editingId ?? undefined,
    );
    if (editingId) {
      const existing = users.find((u) => u.id === editingId);
      if (existing && !pinChanged) updated.pinHash = existing.pinHash;
      persist(users.map((u) => (u.id === editingId ? updated : u)));
      toast('success', `${updated.name} updated.`);
    } else {
      persist([...users, updated]);
      toast('success', `${updated.name} created with ${form.modules.length} module(s).`);
    }
    setFormOpen(false);
  }

  function handleToggleActive(u: AppUser) {
    if (u.id === SUPER_ADMIN_ID) return;
    persist(users.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x)));
    toast('success', `${u.name} is now ${u.active ? 'disabled' : 'active'}.`);
  }

  function handleDelete(id: string) {
    const target = users.find((u) => u.id === id);
    if (!target) return;
    if (id === SUPER_ADMIN_ID) return;
    persist(users.filter((u) => u.id !== id));
    setConfirmDeleteId(null);
    toast('success', `${target.name} deleted.`);
  }

  const sorted = useMemo(
    () => [users.find((u) => u.id === SUPER_ADMIN_ID), ...users.filter((u) => u.id !== SUPER_ADMIN_ID)]
      .filter(Boolean) as AppUser[],
    [users],
  );

  const formPinDirty = form.pin.length > 0 || form.confirmPin.length > 0;

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <UsersRound className="h-5 w-5 text-brand-700" />
          <h3 className="font-semibold text-slate-800">Users &amp; Permissions</h3>
        </div>
        {!formOpen && (
          <button className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add User
          </button>
        )}
      </div>

      {formOpen ? (
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-bold text-slate-800">
              {editingId ? 'Edit User' : 'New Staff User'}
            </p>
            <button
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-ivory-100"
              aria-label="Close form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Abdul Rahman"
              />
            </div>
            <div>
              <label className="label">Email Address *</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="user@example.com"
              />
            </div>
            <div>
              <label className="label">Role Label</label>
              <select
                className="input"
                value={form.roleLabel}
                onChange={(e) => {
                  const roleLabel = e.target.value;
                  setForm((f) => ({
                    ...f,
                    roleLabel,
                    modules: ROLE_PRESETS[roleLabel] ? [...ROLE_PRESETS[roleLabel]] : f.modules,
                  }));
                }}
              >
                {ROLE_LABELS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Active Status</label>
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => setForm((f) => ({ ...f, active: !f.active }))}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  form.active ? 'bg-brand-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    form.active ? 'translate-x-5' : ''
                  }`}
                />
              </button>
              <p className="mt-1 text-xs text-slate-400">
                {form.active ? 'This user can sign in.' : 'Disabled users cannot sign in.'}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="label">
                6-Digit Login PIN {editingId && !formPinDirty && '(unchanged)'}
              </label>
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                className="text-slate-400 hover:text-brand-700"
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                className="input text-center font-mono tracking-[0.4em]"
                placeholder="&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;"
                maxLength={6}
                value={form.pin}
                onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
              />
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                className="input text-center font-mono tracking-[0.4em]"
                placeholder="Confirm PIN"
                maxLength={6}
                value={form.confirmPin}
                onChange={(e) => setForm((f) => ({ ...f, confirmPin: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
              />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Each user needs a unique PIN — login matches the PIN to the account.
            </p>
          </div>

          <div>
            <label className="label">Module Access</label>
            <div className="flex flex-wrap gap-1.5 pb-3">
              {ROLE_LABELS.filter((r) => ROLE_PRESETS[r]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, modules: [...ROLE_PRESETS[r]] }))}
                  className="rounded-lg border border-ivory-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-ivory-100 hover:text-brand-800"
                >
                  {r} preset
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map(({ key, label }) => (
                <label
                  key={key}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm ring-1 transition-colors ${
                    form.modules.includes(key)
                      ? 'bg-brand-50 font-medium text-brand-800 ring-brand-200'
                      : 'bg-white text-slate-600 ring-ivory-200 hover:bg-ivory-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-700"
                    checked={form.modules.includes(key)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        modules: e.target.checked
                          ? [...f.modules, key]
                          : f.modules.filter((m) => m !== key),
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
            <button className="btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>
              <Save className="h-4 w-4" />
              {editingId ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">User</th>
                <th className="table-th">Role</th>
                <th className="table-th">Module Access</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              <tr className="bg-brand-50/40">
                <td className="table-td">
                  <p className="font-semibold text-slate-700">Committee Admin</p>
                  <p className="text-xs text-slate-400">admin@masjidenoor.org</p>
                </td>
                <td className="table-td">
                  <span className="badge bg-brand-700 text-white">Super Admin</span>
                </td>
                <td className="table-td text-sm text-slate-500">All modules</td>
                <td className="table-td">
                  <span className="badge bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100">Active</span>
                </td>
                <td className="table-td text-right text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Protected
                  </span>
                </td>
              </tr>
              {sorted.filter((u) => u.id !== SUPER_ADMIN_ID).map((u) => (
                <tr key={u.id} className="hover:bg-ivory-50">
                  <td className="table-td">
                    <p className="font-semibold text-slate-700">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </td>
                  <td className="table-td">
                    <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">{u.roleLabel}</span>
                  </td>
                  <td className="table-td">
                    <div className="flex max-w-xs flex-wrap gap-1">
                      {MODULES.filter((m) => u.modules.includes(m.key)).map((m) => (
                        <span
                          key={m.key}
                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {m.label}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="table-td">
                    <button
                      role="switch"
                      aria-checked={u.active}
                      aria-label={`Toggle ${u.name}`}
                      onClick={() => handleToggleActive(u)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        u.active ? 'bg-brand-700' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          u.active ? 'translate-x-5' : ''
                        }`}
                      />
                    </button>
                  </td>
                  <td className="table-td">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(u)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-ivory-100 hover:text-brand-700"
                        aria-label={`Edit ${u.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {confirmDeleteId === u.id ? (
                        <span className="flex items-center gap-1">
                          <button
                            onClick={() => handleDelete(u.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-ivory-100"
                            aria-label="Cancel delete"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${u.name}`}
                        >
                          {u.active ? <Trash2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.filter((u) => u.id !== SUPER_ADMIN_ID).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">
                    No staff users yet. Click Add User to create the first account.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
