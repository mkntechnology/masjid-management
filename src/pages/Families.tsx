import { useEffect, useMemo, useState } from 'react';
import { Users, UserCheck, TrendingUp, Wallet, Search, Plus, Pencil, Eye, X, UserPlus, Trash2, TriangleAlert as AlertTriangle, Loader as Loader2, Chrome as Home, Phone, MapPin, UsersRound } from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import { getFamilies, getFamilyMembers, insertFamily, updateFamily } from '../lib/dataService';
import { formatINR, formatDate } from '../lib/format';
import { FAMILY_STATUSES } from '../lib/constants';
import type { Family, FamilyMember, FamilyStatus } from '../lib/types';

const STATUS_STYLES: Record<FamilyStatus, string> = {
  Active: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
  'Moved/Transferred': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  'Non-Resident': 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
};

interface MemberDraft {
  name: string;
  relation: string;
  age: string;
  gender: string;
}

const emptyDraft = {
  head_name: '',
  house_number: '',
  street_area: '',
  phone: '',
  monthly_pirivu: '',
  status: 'Active' as FamilyStatus,
};

export default function Families() {
  const toast = useToast();
  const [families, setFamilies] = useState<Family[] | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | FamilyStatus>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Family | null>(null);
  const [detail, setDetail] = useState<Family | null>(null);

  useEffect(() => {
    Promise.all([getFamilies(), getFamilyMembers()])
      .then(([f, m]) => {
        setFamilies(f);
        setMembers(m);
      })
      .catch((e) => setError(e.message));
  }, []);

  const memberCount = useMemo(() => {
    const map = new Map<string, number>();
    members.forEach((m) => map.set(m.family_id, (map.get(m.family_id) ?? 0) + 1));
    return map;
  }, [members]);

  const filtered = useMemo(() => {
    if (!families) return [];
    const q = query.trim().toLowerCase();
    return families.filter((f) => {
      if (statusFilter !== 'All' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.head_name.toLowerCase().includes(q) ||
        f.house_number.toLowerCase().includes(q) ||
        f.street_area.toLowerCase().includes(q) ||
        (f.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [families, query, statusFilter]);

  const stats = useMemo(() => {
    const list = families ?? [];
    return {
      total: list.length,
      active: list.filter((f) => f.status === 'Active').length,
      moved: list.filter((f) => f.status === 'Moved/Transferred').length,
      pirivu: list
        .filter((f) => f.status === 'Active')
        .reduce((s, f) => s + Number(f.monthly_pirivu), 0),
    };
  }, [families]);

  const detailMembers = detail ? members.filter((m) => m.family_id === detail.id) : [];

  function handleSaved(family: Family, isEdit: boolean) {
    setFamilies((prev) => {
      const list = prev ?? [];
      return isEdit ? list.map((f) => (f.id === family.id ? family : f)) : [...list, family];
    });
    setFormOpen(false);
    setEditing(null);
    toast('success', isEdit ? 'Family updated successfully.' : 'Family registered successfully.');
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load families</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!families) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Family Registry"
        subtitle="Jamath family database, member profiles, and Chanda dues tracking."
        actions={
          <button
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Register Family
          </button>
        }
      />

      <KpiStrip stats={stats} />

      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by head name, phone, house number, or area..."
              className="input pl-9"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {(['All', ...FAMILY_STATUSES] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'border border-ivory-200 bg-white text-slate-600 hover:bg-ivory-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Family Head</th>
                <th className="table-th">House / Street</th>
                <th className="table-th hidden md:table-cell">Phone</th>
                <th className="table-th text-center">Members</th>
                <th className="table-th text-right">Monthly Chanda</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-ivory-50">
                  <td className="table-td font-medium text-slate-800">{f.head_name}</td>
                  <td className="table-td text-slate-600">
                    <span className="font-medium text-slate-700">{f.house_number}</span>, {f.street_area}
                  </td>
                  <td className="table-td hidden whitespace-nowrap text-slate-600 md:table-cell">{f.phone ?? '-'}</td>
                  <td className="table-td text-center">{memberCount.get(f.id) ?? 0}</td>
                  <td className="table-td text-right font-semibold text-slate-800">{formatINR(f.monthly_pirivu)}</td>
                  <td className="table-td">
                    <span className={`badge ${STATUS_STYLES[f.status]}`}>{f.status}</span>
                  </td>
                  <td className="table-td text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        title="View"
                        onClick={() => setDetail(f)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        title="Edit"
                        onClick={() => {
                          setEditing(f);
                          setFormOpen(true);
                        }}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                    No families match your search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-ivory-200 px-5 py-3 text-xs text-slate-400">
          Showing {filtered.length} of {families.length} families
        </div>
      </div>

      {formOpen && (
        <FamilyForm
          editing={editing}
          members={editing ? members.filter((m) => m.family_id === editing.id) : []}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {detail && (
        <FamilyDetail
          family={detail}
          members={detailMembers}
          onClose={() => setDetail(null)}
          onEdit={() => {
            setEditing(detail);
            setDetail(null);
            setFormOpen(true);
          }}
        />
      )}
    </div>
  );
}

function KpiStrip({ stats }: { stats: { total: number; active: number; moved: number; pirivu: number } }) {
  const cards = [
    { label: 'Total Families', value: String(stats.total), icon: Users, tone: 'bg-brand-50 text-brand-700' },
    { label: 'Active Families', value: String(stats.active), icon: UserCheck, tone: 'bg-emerald2-50 text-emerald2-700' },
    { label: 'Moved / Transferred', value: String(stats.moved), icon: UsersRound, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Monthly Chanda Expected', value: formatINR(stats.pirivu), icon: Wallet, tone: 'bg-brand-50 text-brand-700' },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, tone }) => (
        <div key={label} className="card relative overflow-hidden p-5 transition-shadow hover:shadow-md">
          <div className="absolute inset-x-0 top-0 h-1 bg-brand-700" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-800">{value}</p>
            </div>
            <div className={`rounded-lg p-2.5 ${tone}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface FamilyFormProps {
  editing: Family | null;
  members: FamilyMember[];
  onClose: () => void;
  onSaved: (family: Family, isEdit: boolean) => void;
}

function FamilyForm({ editing, members, onClose, onSaved }: FamilyFormProps) {
  const toast = useToast();
  const [draft, setDraft] = useState(
    editing
      ? {
          head_name: editing.head_name,
          house_number: editing.house_number,
          street_area: editing.street_area,
          phone: editing.phone ?? '',
          monthly_pirivu: String(editing.monthly_pirivu),
          status: editing.status,
        }
      : { ...emptyDraft },
  );
  const [memberRows, setMemberRows] = useState<MemberDraft[]>(
    members.map((m) => ({
      name: m.name,
      relation: m.relation,
      age: m.age != null ? String(m.age) : '',
      gender: m.gender ?? '',
    })),
  );
  const [saving, setSaving] = useState(false);

  function addMemberRow() {
    setMemberRows((rows) => [...rows, { name: '', relation: '', age: '', gender: '' }]);
  }
  function removeMemberRow(idx: number) {
    setMemberRows((rows) => rows.filter((_, i) => i !== idx));
  }

  async function submit() {
    if (!draft.head_name.trim() || !draft.house_number.trim()) {
      toast('error', 'Family head name and house number are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        head_name: draft.head_name.trim(),
        house_number: draft.house_number.trim(),
        street_area: draft.street_area.trim(),
        phone: draft.phone.trim() || null,
        monthly_pirivu: Number(draft.monthly_pirivu) || 0,
        status: draft.status,
      };
      const cleanedMembers = memberRows
        .filter((m) => m.name.trim())
        .map((m) => ({
          name: m.name.trim(),
          relation: m.relation.trim() || 'Member',
          age: m.age ? Number(m.age) : null,
          gender: m.gender || null,
        }));

      if (editing) {
        await updateFamily(editing.id, payload, cleanedMembers);
        onSaved({ ...payload, id: editing.id }, true);
      } else {
        const saved = await insertFamily(payload, cleanedMembers);
        onSaved(saved, false);
      }
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  const field = (label: string, node: React.ReactNode) => (
    <div>
      <label className="label">{label}</label>
      {node}
    </div>
  );

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Family' : 'Register Family'} wide>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {field(
            'Family Head Name *',
            <input
              className="input"
              value={draft.head_name}
              onChange={(e) => setDraft({ ...draft, head_name: e.target.value })}
              placeholder="e.g. Alhaj M. Abdul Rahman"
            />,
          )}
          {field(
            'Phone',
            <input
              className="input"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder="+91 ..."
            />,
          )}
          {field(
            'House Number *',
            <input
              className="input"
              value={draft.house_number}
              onChange={(e) => setDraft({ ...draft, house_number: e.target.value })}
              placeholder="e.g. 1/1"
            />,
          )}
          {field(
            'Street / Area',
            <input
              className="input"
              value={draft.street_area}
              onChange={(e) => setDraft({ ...draft, street_area: e.target.value })}
              placeholder="e.g. Big Mosque Street, Triplicane"
            />,
          )}
          {field(
            'Monthly Chanda (₹)',
            <input
              type="number"
              min="0"
              className="input"
              value={draft.monthly_pirivu}
              onChange={(e) => setDraft({ ...draft, monthly_pirivu: e.target.value })}
              placeholder="0"
            />,
          )}
          {field(
            'Status',
            <select
              className="input"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as FamilyStatus })}
            >
              {FAMILY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>,
          )}
        </div>

        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-semibold text-slate-700">Family Members / Dependents</h4>
            <button onClick={addMemberRow} className="btn-secondary !py-1.5 text-xs">
              <UserPlus className="h-3.5 w-3.5" /> Add Member
            </button>
          </div>
          {memberRows.length === 0 && (
            <p className="py-2 text-center text-sm text-slate-400">No members added yet.</p>
          )}
          <div className="space-y-2">
            {memberRows.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  className="input col-span-12 sm:col-span-4"
                  placeholder="Name"
                  value={m.name}
                  onChange={(e) =>
                    setMemberRows((rows) => rows.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))
                  }
                />
                <input
                  className="input col-span-5 sm:col-span-3"
                  placeholder="Relation"
                  value={m.relation}
                  onChange={(e) =>
                    setMemberRows((rows) => rows.map((r, i) => (i === idx ? { ...r, relation: e.target.value } : r)))
                  }
                />
                <input
                  type="number"
                  min="0"
                  className="input col-span-3 sm:col-span-2"
                  placeholder="Age"
                  value={m.age}
                  onChange={(e) =>
                    setMemberRows((rows) => rows.map((r, i) => (i === idx ? { ...r, age: e.target.value } : r)))
                  }
                />
                <select
                  className="input col-span-3 sm:col-span-2"
                  value={m.gender}
                  onChange={(e) =>
                    setMemberRows((rows) => rows.map((r, i) => (i === idx ? { ...r, gender: e.target.value } : r)))
                  }
                >
                  <option value="">Gender</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
                <button
                  onClick={() => removeMemberRow(idx)}
                  className="col-span-1 flex justify-center rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Remove member"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Register Family'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface FamilyDetailProps {
  family: Family;
  members: FamilyMember[];
  onClose: () => void;
  onEdit: () => void;
}

function FamilyDetail({ family, members, onClose, onEdit }: FamilyDetailProps) {
  const [tab, setTab] = useState<'profile' | 'history'>('profile');

  return (
    <div className="fixed inset-0 z-50 no-print">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-ivory-200 bg-brand-700 px-5 py-4 text-white">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-white/70">Family Profile</p>
            <h3 className="mt-0.5 font-display text-lg font-bold">{family.head_name}</h3>
            <p className="mt-0.5 text-sm text-white/80">
              {family.house_number}, {family.street_area}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/80 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b border-ivory-200">
          {(['profile', 'history'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === t
                  ? 'border-b-2 border-brand-700 text-brand-700'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {t === 'profile' ? 'Profile & Dependents' : 'Payment History'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'profile' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoRow icon={Phone} label="Phone" value={family.phone ?? '-'} />
                <InfoRow icon={Home} label="House" value={family.house_number} />
                <InfoRow icon={MapPin} label="Area" value={family.street_area} />
                <InfoRow icon={Wallet} label="Monthly Chanda" value={formatINR(family.monthly_pirivu)} />
              </div>
              <div>
                <p className="label">Status</p>
                <span className={`badge ${STATUS_STYLES[family.status]}`}>{family.status}</span>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="label mb-0">Dependents ({members.length})</p>
                </div>
                {members.length === 0 ? (
                  <p className="rounded-lg bg-ivory-50 px-4 py-6 text-center text-sm text-slate-400">
                    No dependents recorded.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {members.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-center gap-3 rounded-xl border border-ivory-200 px-3 py-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                          {m.name.charAt(0)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800">{m.name}</p>
                          <p className="text-xs text-slate-400">
                            {m.relation}
                            {m.age != null && ` • ${m.age} yrs`}
                            {m.gender && ` • ${m.gender === 'M' ? 'Male' : 'Female'}`}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <PaymentHistory family={family} />
          )}
        </div>

        <div className="border-t border-ivory-200 p-4">
          <button className="btn-primary w-full justify-center" onClick={onEdit}>
            <Pencil className="h-4 w-4" /> Edit Family
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-ivory-200 p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function PaymentHistory({ family }: { family: Family }) {
  const [history, setHistory] = useState<{ month: number; status: string; amount: number; paid_at: string | null }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    import('../lib/dataService').then(({ getDues }) =>
      getDues()
        .then((dues) =>
          setHistory(
            dues
              .filter((d) => d.family_id === family.id)
              .sort((a, b) => b.month - a.month)
              .map((d) => ({ month: d.month, status: d.status, amount: Number(d.amount), paid_at: d.paid_at })),
          ),
        )
        .finally(() => setLoading(false)));
  }, [family.id]);

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
      </div>
    );
  }
  if (history.length === 0) {
    return (
      <div className="rounded-xl bg-ivory-50 px-4 py-10 text-center text-sm text-slate-400">
        No Chanda payment history recorded for this family.
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {history.map((h, i) => (
        <li
          key={i}
          className="flex items-center gap-3 rounded-xl border border-ivory-200 px-3 py-2.5"
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${h.status === 'Paid' ? 'bg-emerald2-600' : 'bg-amber-400'}`}
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-800">
              {MONTHS[h.month - 1]} 2025
            </p>
            <p className="text-xs text-slate-400">
              {h.status === 'Paid' && h.paid_at ? `Paid on ${formatDate(h.paid_at)}` : 'Pending'}
            </p>
          </div>
          <span className={`text-sm font-semibold ${h.status === 'Paid' ? 'text-slate-800' : 'text-amber-600'}`}>
            {formatINR(h.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}
