import { useEffect, useMemo, useState } from 'react';
import {
  Users, Wallet, Plus, Pencil, CalendarCheck, Check, X,
  TriangleAlert as AlertTriangle, Loader as Loader2,
} from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  getStudents, getMadrasahAttendance, getMadrasahPayments,
  insertStudent, updateStudent, insertMadrasahAttendance, insertMadrasahPayment,
} from '../lib/dataService';
import { formatINR, formatDate } from '../lib/format';
import { MONTHS } from '../lib/constants';
import type { MadrasahStudent, MadrasahAttendance, MadrasahPayment } from '../lib/types';

type Tab = 'students' | 'attendance' | 'fees';

const TABS: { key: Tab; label: string; icon: typeof Users }[] = [
  { key: 'students', label: 'Students', icon: Users },
  { key: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
  { key: 'fees', label: 'Fee Payments', icon: Wallet },
];

export default function Madrasah() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('students');
  const [students, setStudents] = useState<MadrasahStudent[] | null>(null);
  const [attendance, setAttendance] = useState<MadrasahAttendance[]>([]);
  const [payments, setPayments] = useState<MadrasahPayment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MadrasahStudent | null>(null);

  useEffect(() => {
    Promise.all([getStudents(), getMadrasahAttendance(), getMadrasahPayments()])
      .then(([s, a, p]) => {
        setStudents(s);
        setAttendance(a);
        setPayments(p);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load madrasah data</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!students) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  const batches = [...new Set(students.map((s) => s.batch))];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Madrasah"
        subtitle="Student admissions, batches, daily attendance, and monthly fee status."
        actions={
          <button
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Admit Student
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

      {tab === 'students' && (
        <StudentsTab students={students} batches={batches} onEdit={(s) => { setEditing(s); setFormOpen(true); }} />
      )}
      {tab === 'attendance' && (
        <AttendanceTab
          students={students}
          batches={batches}
          attendance={attendance}
          onMark={(row) => setAttendance((prev) => [row, ...prev])}
          toast={toast}
        />
      )}
      {tab === 'fees' && (
        <FeesTab
          students={students}
          payments={payments}
          onPaid={(row) => setPayments((prev) => [row, ...prev])}
          toast={toast}
        />
      )}

      {formOpen && (
        <StudentForm
          editing={editing}
          batches={batches}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={(s, isEdit) => {
            setStudents((prev) => {
              const list = prev ?? [];
              return isEdit ? list.map((x) => (x.id === s.id ? s : x)) : [...list, s];
            });
            setFormOpen(false);
            setEditing(null);
            toast('success', isEdit ? 'Student updated.' : 'Student admitted.');
          }}
        />
      )}
    </div>
  );
}

function StudentsTab({
  students,
  batches,
  onEdit,
}: {
  students: MadrasahStudent[];
  batches: string[];
  onEdit: (s: MadrasahStudent) => void;
}) {
  const [batchFilter, setBatchFilter] = useState<'All' | string>('All');
  const filtered = students.filter((s) => batchFilter === 'All' || s.batch === batchFilter);
  const expectedFees = filtered.reduce((s, x) => s + Number(x.monthly_fee), 0);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...batches].map((b) => (
            <button
              key={b}
              onClick={() => setBatchFilter(b)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                batchFilter === b ? 'bg-brand-700 text-white' : 'border border-ivory-200 text-slate-600 hover:bg-ivory-100'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
        <span className="text-sm font-medium text-slate-500">
          {filtered.length} students • {formatINR(expectedFees)}/month expected
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Student</th>
                <th className="table-th hidden sm:table-cell">Guardian</th>
                <th className="table-th">Batch</th>
                <th className="table-th text-right">Monthly Fee</th>
                <th className="table-th hidden md:table-cell">Admitted</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-ivory-50">
                  <td className="table-td font-medium text-slate-800">
                    <span className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                        {s.name.charAt(0)}
                      </span>
                      {s.name}
                    </span>
                  </td>
                  <td className="table-td hidden text-slate-600 sm:table-cell">{s.guardian_name ?? '-'}</td>
                  <td className="table-td"><span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">{s.batch}</span></td>
                  <td className="table-td text-right font-semibold text-slate-800">{formatINR(s.monthly_fee)}</td>
                  <td className="table-td hidden whitespace-nowrap text-slate-500 md:table-cell">{formatDate(s.admitted_at)}</td>
                  <td className="table-td text-right">
                    <button
                      onClick={() => onEdit(s)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                      title="Edit student"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                    No students found for this batch.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AttendanceTab({
  students,
  batches,
  attendance,
  onMark,
  toast,
}: {
  students: MadrasahStudent[];
  batches: string[];
  attendance: MadrasahAttendance[];
  onMark: (row: MadrasahAttendance) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [batch, setBatch] = useState<'All' | string>('All');
  const [savingId, setSavingId] = useState<string | null>(null);

  const dateMap = useMemo(() => {
    const map = new Map<string, MadrasahAttendance>();
    attendance.filter((a) => a.attendance_date === date).forEach((a) => map.set(a.student_id, a));
    return map;
  }, [attendance, date]);

  const filtered = students.filter((s) => batch === 'All' || s.batch === batch);
  const presentCount = filtered.filter((s) => dateMap.get(s.id)?.present).length;

  async function mark(studentId: string, present: boolean) {
    setSavingId(studentId);
    try {
      const row = await insertMadrasahAttendance({ student_id: studentId, attendance_date: date, present });
      onMark(row);
      toast('success', 'Attendance recorded.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not mark attendance.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-600">Date:</label>
          <input type="date" className="input sm:w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <select className="input sm:w-64" value={batch} onChange={(e) => setBatch(e.target.value)}>
          <option value="All">All Batches</option>
          {batches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <span className="text-sm font-medium text-slate-500">
          Present: {presentCount} / {filtered.length}
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Student</th>
                <th className="table-th hidden sm:table-cell">Batch</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Mark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {filtered.map((s) => {
                const rec = dateMap.get(s.id);
                return (
                  <tr key={s.id} className="hover:bg-ivory-50">
                    <td className="table-td font-medium text-slate-800">{s.name}</td>
                    <td className="table-td hidden text-slate-600 sm:table-cell">{s.batch}</td>
                    <td className="table-td">
                      {rec ? (
                        <span className={`badge ${rec.present ? 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100' : 'bg-red-50 text-red-700 ring-1 ring-red-200'}`}>
                          {rec.present ? 'Present' : 'Absent'}
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500 ring-1 ring-slate-200">Not marked</span>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          disabled={savingId === s.id || rec?.present === true}
                          onClick={() => mark(s.id, true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald2-50 px-3 py-1.5 text-xs font-medium text-emerald2-700 ring-1 ring-emerald2-100 transition-colors hover:bg-emerald2-100 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" /> Present
                        </button>
                        <button
                          disabled={savingId === s.id || rec?.present === false}
                          onClick={() => mark(s.id, false)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-100 disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" /> Absent
                        </button>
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

function FeesTab({
  students,
  payments,
  onPaid,
  toast,
}: {
  students: MadrasahStudent[];
  payments: MadrasahPayment[];
  onPaid: (row: MadrasahPayment) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [savingId, setSavingId] = useState<string | null>(null);

  const paidKey = new Set(payments.filter((p) => p.year === year && p.month === month).map((p) => p.student_id));
  const monthPayments = payments
    .filter((p) => p.year === year && p.month === month)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at));
  const collected = students
    .filter((s) => paidKey.has(s.id))
    .reduce((sum, s) => sum + Number(s.monthly_fee), 0);

  async function pay(s: MadrasahStudent) {
    setSavingId(s.id);
    try {
      const row = await insertMadrasahPayment({
        student_id: s.id, year, month, amount: Number(s.monthly_fee),
        paid_at: new Date().toISOString().slice(0, 10),
      });
      onPaid(row);
      toast('success', `Fee recorded for ${s.name}.`);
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
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <input
          type="number"
          className="input sm:w-28"
          value={year}
          onChange={(e) => setYear(Number(e.target.value) || year)}
        />
        <span className="ml-auto text-sm font-medium text-slate-500">
          {paidKey.size} of {students.length} paid • {formatINR(collected)} collected
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Student</th>
                <th className="table-th hidden sm:table-cell">Batch</th>
                <th className="table-th text-right">Monthly Fee</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {students.map((s) => {
                const paid = paidKey.has(s.id);
                return (
                  <tr key={s.id} className="hover:bg-ivory-50">
                    <td className="table-td font-medium text-slate-800">{s.name}</td>
                    <td className="table-td hidden text-slate-600 sm:table-cell">{s.batch}</td>
                    <td className="table-td text-right font-semibold text-slate-800">{formatINR(s.monthly_fee)}</td>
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
            const s = students.find((x) => x.id === p.student_id);
            return (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald2-600" />
                <span className="flex-1 text-sm font-medium text-slate-800">{s?.name ?? 'Unknown'}</span>
                <span className="text-xs text-slate-400">{formatDate(p.paid_at)}</span>
                <span className="text-sm font-semibold text-slate-800">{formatINR(p.amount)}</span>
              </li>
            );
          })}
          {monthPayments.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-slate-400">
              No fee payments recorded for this month yet.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function StudentForm({
  editing,
  batches,
  onClose,
  onSaved,
}: {
  editing: MadrasahStudent | null;
  batches: string[];
  onClose: () => void;
  onSaved: (s: MadrasahStudent, isEdit: boolean) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(editing?.name ?? '');
  const [guardian, setGuardian] = useState(editing?.guardian_name ?? '');
  const [batch, setBatch] = useState(editing?.batch ?? batches[0] ?? 'Batch A');
  const [fee, setFee] = useState(editing ? String(editing.monthly_fee) : '');
  const [admitted, setAdmitted] = useState(editing?.admitted_at ?? new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) return toast('error', 'Student name is required.');
    if (!batch.trim()) return toast('error', 'Batch is required.');
    const amt = Number(fee);
    if (!fee || Number.isNaN(amt) || amt < 0) return toast('error', 'Enter a valid monthly fee.');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(), guardian_name: guardian.trim() || null,
        batch: batch.trim(), monthly_fee: amt, admitted_at: admitted,
      };
      if (editing) {
        await updateStudent(editing.id, payload);
        onSaved({ ...payload, id: editing.id }, true);
      } else {
        const saved = await insertStudent(payload);
        onSaved(saved, false);
      }
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Student' : 'Admit Student'}>
      <div className="space-y-4">
        <div>
          <label className="label">Student Name *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ahmed Faizur Rahman" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Guardian Name</label>
            <input className="input" value={guardian} onChange={(e) => setGuardian(e.target.value)} placeholder="Parent / guardian" />
          </div>
          <div>
            <label className="label">Batch / Timing *</label>
            <input
              className="input"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              placeholder="e.g. Batch A (5:30-7:00 AM)"
              list="madrasah-batches"
            />
            <datalist id="madrasah-batches">
              {batches.map((b) => <option key={b} value={b} />)}
            </datalist>
          </div>
          <div>
            <label className="label">Monthly Fee (₹) *</label>
            <input type="number" min="0" className="input" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label">Admitted On</label>
            <input type="date" className="input" value={admitted} onChange={(e) => setAdmitted(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Admit Student'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
