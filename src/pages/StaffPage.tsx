import { useEffect, useMemo, useState } from 'react';
import {
  Users, Wallet, Plus, Pencil, CalendarCheck, Banknote,
  TriangleAlert as AlertTriangle, Loader as Loader2,
} from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  getStaff, getStaffAttendance, getSalaryPayments, insertStaff, updateStaff,
  insertStaffAttendance, insertSalaryPayment,
} from '../lib/dataService';
import { formatINR, formatDate } from '../lib/format';
import { STAFF_ROLES, MONTHS } from '../lib/constants';
import type { Staff, StaffAttendance, SalaryPayment, StaffRole } from '../lib/types';

type Tab = 'staff' | 'attendance' | 'payroll';

const TABS: { key: Tab; label: string; icon: typeof Users }[] = [
  { key: 'staff', label: 'Staff Profiles', icon: Users },
  { key: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
  { key: 'payroll', label: 'Salary Payments', icon: Banknote },
];

export default function StaffPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('staff');
  const [staff, setStaff] = useState<Staff[] | null>(null);
  const [attendance, setAttendance] = useState<StaffAttendance[]>([]);
  const [payments, setPayments] = useState<SalaryPayment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);

  useEffect(() => {
    Promise.all([getStaff(), getStaffAttendance(), getSalaryPayments()])
      .then(([s, a, p]) => {
        setStaff(s);
        setAttendance(a);
        setPayments(p);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load staff data</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!staff) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Payroll"
        subtitle="Imam, Muezzin, Ustad, and Cleaner profiles, attendance, and salary log."
        actions={
          <button
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Staff
          </button>
        }
      />

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-ivory-200 bg-white p-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === key ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-ivory-100'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'staff' && <StaffListTab staff={staff} onEdit={(s) => { setEditing(s); setFormOpen(true); }} />}
      {tab === 'attendance' && (
        <AttendanceTab
          staff={staff}
          attendance={attendance}
          onMark={(row) => setAttendance((prev) => [row, ...prev])}
          toast={toast}
        />
      )}
      {tab === 'payroll' && (
        <PayrollTab
          staff={staff}
          payments={payments}
          onPaid={(row) => setPayments((prev) => [row, ...prev])}
          toast={toast}
        />
      )}

      {formOpen && (
        <StaffForm
          editing={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={(s, isEdit) => {
            setStaff((prev) => {
              const list = prev ?? [];
              return isEdit ? list.map((x) => (x.id === s.id ? s : x)) : [...list, s];
            });
            setFormOpen(false);
            setEditing(null);
            toast('success', isEdit ? 'Staff profile updated.' : 'Staff profile added.');
          }}
        />
      )}
    </div>
  );
}

function StaffListTab({ staff, onEdit }: { staff: Staff[]; onEdit: (s: Staff) => void }) {
  const monthlyTotal = staff.reduce((s, x) => s + Number(x.monthly_salary), 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {staff.map((s) => (
          <div key={s.id} className="card relative overflow-hidden p-5 transition-shadow hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-brand-700" />
            <div className="flex items-start justify-between pt-1">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-800">{s.name}</p>
                <span className="badge mt-1 bg-brand-50 text-brand-700 ring-1 ring-brand-100">{s.role}</span>
                <p className="mt-3 text-xs text-slate-400">{s.phone ?? 'No phone'}</p>
                <p className="mt-0.5 text-xs text-slate-400">Joined {formatDate(s.joined_at)}</p>
              </div>
              <button
                onClick={() => onEdit(s)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                title="Edit profile"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 border-t border-ivory-200 pt-3">
              <p className="text-xs font-medium text-slate-400">Monthly Salary</p>
              <p className="text-lg font-bold text-slate-800">{formatINR(s.monthly_salary)}</p>
            </div>
          </div>
        ))}
        {staff.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-400 sm:col-span-2 xl:col-span-4">
            No staff profiles yet. Use "Add Staff" to create one.
          </div>
        )}
      </div>
      <div className="card flex items-center justify-between px-5 py-4">
        <span className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Wallet className="h-4 w-4 text-brand-700" />
          {staff.length} staff members
        </span>
        <span className="text-sm font-semibold text-slate-800">
          Monthly payroll total: {formatINR(monthlyTotal)}
        </span>
      </div>
    </div>
  );
}

function AttendanceTab({
  staff,
  attendance,
  onMark,
  toast,
}: {
  staff: Staff[];
  attendance: StaffAttendance[];
  onMark: (row: StaffAttendance) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [savingId, setSavingId] = useState<string | null>(null);

  const dateMap = useMemo(() => {
    const map = new Map<string, StaffAttendance>();
    attendance.filter((a) => a.attendance_date === date).forEach((a) => map.set(a.staff_id, a));
    return map;
  }, [attendance, date]);

  async function mark(staffId: string, status: StaffAttendance['status']) {
    setSavingId(staffId);
    try {
      const row = await insertStaffAttendance({ staff_id: staffId, attendance_date: date, status });
      onMark(row);
      toast('success', 'Attendance recorded.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not mark attendance.');
    } finally {
      setSavingId(null);
    }
  }

  const counts: Record<StaffAttendance['status'], number> = { Present: 0, Absent: 0, Leave: 0 };
  dateMap.forEach((a) => (counts[a.status] += 1));

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-600">Date:</label>
          <input type="date" className="input sm:w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex gap-2 text-xs">
          <span className="badge bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100">Present: {counts.Present}</span>
          <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Absent: {counts.Absent}</span>
          <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Leave: {counts.Leave}</span>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Staff</th>
                <th className="table-th">Role</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Mark Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {staff.map((s) => {
                const rec = dateMap.get(s.id);
                return (
                  <tr key={s.id} className="hover:bg-ivory-50">
                    <td className="table-td font-medium text-slate-800">{s.name}</td>
                    <td className="table-td text-slate-600">{s.role}</td>
                    <td className="table-td">
                      {rec ? (
                        <span
                          className={`badge ${
                            rec.status === 'Present'
                              ? 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100'
                              : rec.status === 'Absent'
                                ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500 ring-1 ring-slate-200">Not marked</span>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <div className="flex justify-end gap-1.5">
                        {(['Present', 'Absent', 'Leave'] as const).map((st) => (
                          <button
                            key={st}
                            disabled={savingId === s.id || rec?.status === st}
                            onClick={() => mark(s.id, st)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                              st === 'Present'
                                ? 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100 hover:bg-emerald2-100'
                                : st === 'Absent'
                                  ? 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100'
                                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PayrollTab({
  staff,
  payments,
  onPaid,
  toast,
}: {
  staff: Staff[];
  payments: SalaryPayment[];
  onPaid: (row: SalaryPayment) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [savingId, setSavingId] = useState<string | null>(null);

  const paidKey = new Set(payments.filter((p) => p.year === year && p.month === month).map((p) => p.staff_id));
  const monthPayments = payments
    .filter((p) => p.year === year && p.month === month)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at));

  async function pay(s: Staff) {
    setSavingId(s.id);
    try {
      const row = await insertSalaryPayment({
        staff_id: s.id, year, month, amount: Number(s.monthly_salary),
        payment_mode: 'Cash', paid_at: new Date().toISOString().slice(0, 10),
      });
      onPaid(row);
      toast('success', `Salary paid to ${s.name}.`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not record payment.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <select className="input sm:w-44" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <input
          type="number"
          className="input sm:w-28"
          value={year}
          onChange={(e) => setYear(Number(e.target.value) || year)}
        />
        <span className="ml-auto text-sm font-medium text-slate-500">
          {paidKey.size} of {staff.length} paid
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Staff</th>
                <th className="table-th">Role</th>
                <th className="table-th text-right">Monthly Salary</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {staff.map((s) => {
                const paid = paidKey.has(s.id);
                return (
                  <tr key={s.id} className="hover:bg-ivory-50">
                    <td className="table-td font-medium text-slate-800">{s.name}</td>
                    <td className="table-td text-slate-600">{s.role}</td>
                    <td className="table-td text-right font-semibold text-slate-800">{formatINR(s.monthly_salary)}</td>
                    <td className="table-td">
                      {paid ? (
                        <span className="badge bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100">Paid</span>
                      ) : (
                        <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Pending</span>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <button
                        className="btn-primary !py-1.5 text-xs"
                        disabled={paid || savingId === s.id}
                        onClick={() => pay(s)}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        {paid ? 'Already Paid' : savingId === s.id ? 'Saving...' : 'Mark Paid'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Payment Log — {MONTHS[month - 1]} {year}</h3>
        </div>
        <ul className="divide-y divide-ivory-200">
          {monthPayments.map((p) => {
            const s = staff.find((x) => x.id === p.staff_id);
            return (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald2-600" />
                <span className="flex-1 text-sm font-medium text-slate-800">
                  {s?.name ?? 'Unknown'} <span className="font-normal text-slate-400">• {s?.role ?? '-'}</span>
                </span>
                <span className="text-xs text-slate-400">{formatDate(p.paid_at)} • {p.payment_mode}</span>
                <span className="text-sm font-semibold text-slate-800">{formatINR(p.amount)}</span>
              </li>
            );
          })}
          {monthPayments.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-slate-400">
              No salary payments recorded for this month yet.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function StaffForm({
  editing,
  onClose,
  onSaved,
}: {
  editing: Staff | null;
  onClose: () => void;
  onSaved: (s: Staff, isEdit: boolean) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(editing?.name ?? '');
  const [role, setRole] = useState<StaffRole>(editing?.role ?? 'Ustad');
  const [phone, setPhone] = useState(editing?.phone ?? '');
  const [salary, setSalary] = useState(editing ? String(editing.monthly_salary) : '');
  const [joined, setJoined] = useState(editing?.joined_at ?? new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) return toast('error', 'Staff name is required.');
    const amt = Number(salary);
    if (!amt || amt <= 0) return toast('error', 'Enter a valid monthly salary.');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(), role, phone: phone.trim() || null,
        monthly_salary: amt, joined_at: joined,
      };
      if (editing) {
        await updateStaff(editing.id, payload);
        onSaved({ ...payload, id: editing.id }, true);
      } else {
        const saved = await insertStaff(payload);
        onSaved(saved, false);
      }
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Staff Profile' : 'Add Staff'}>
      <div className="space-y-4">
        <div>
          <label className="label">Full Name *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Imam Abdul Sattar" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Role *</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
              {STAFF_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Monthly Salary (₹) *</label>
            <input type="number" min="0" className="input" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." />
          </div>
          <div>
            <label className="label">Joined On</label>
            <input type="date" className="input" value={joined} onChange={(e) => setJoined(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Staff'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
