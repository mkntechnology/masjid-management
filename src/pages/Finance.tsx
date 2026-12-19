import { useEffect, useMemo, useState } from 'react';
import { HandCoins, ClipboardList, ReceiptText, ChartBar as BarChart3, Plus, Printer, Search, TriangleAlert as AlertTriangle, Loader as Loader2, Share2, Download } from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  getFamilies, getDonations, getExpenses, getDues,
  insertDonation, insertExpense,
} from '../lib/dataService';
import { formatINR, formatINRFull, amountToWords, formatDate, downloadCSV } from '../lib/format';
import { FUNDS, PAYMENT_MODES, EXPENSE_CATEGORIES, FUND_COLORS } from '../lib/constants';
import type { Donation, Expense, Due, Family, Fund, PaymentMode, ExpenseCategory } from '../lib/types';

type Tab = 'donations' | 'dues' | 'expenses' | 'reports';

const TABS: { key: Tab; label: string; icon: typeof HandCoins }[] = [
  { key: 'donations', label: 'All Donations', icon: HandCoins },
  { key: 'dues', label: 'Monthly Pirivu (Dues)', icon: ClipboardList },
  { key: 'expenses', label: 'Expenses', icon: ReceiptText },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
];

const VALID_TABS: Tab[] = ['donations', 'dues', 'expenses', 'reports'];

export default function Finance({ initialTab }: { initialTab?: Tab }) {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>(
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : 'donations',
  );
  const [families, setFamilies] = useState<Family[]>([]);
  const [donations, setDonations] = useState<Donation[] | null>(null);
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [dues, setDues] = useState<Due[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [receipt, setReceipt] = useState<Donation | null>(null);

  useEffect(() => {
    Promise.all([getFamilies(), getDonations(), getExpenses(), getDues()])
      .then(([f, d, e, du]) => {
        setFamilies(f);
        setDonations(d);
        setExpenses(e);
        setDues(du);
      })
      .catch((err) => setError(err.message));
  }, []);

  const loaded = donations && expenses && dues;

  function handleDonationSaved(d: Donation) {
    setDonations((prev) => (prev ? [d, ...prev] : [d]));
    setDonationOpen(false);
    setReceipt(d);
    toast('success', `Donation recorded. Receipt ${d.receipt_no}.`);
  }

  function handleExpenseSaved(e: Expense) {
    setExpenses((prev) => (prev ? [e, ...prev] : [e]));
    setExpenseOpen(false);
    toast('success', 'Expense recorded successfully.');
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load finance data</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance & Donations"
        subtitle="Fund-tagged donations, expenses, dues, and reports."
        actions={
          <>
            <button className="btn-primary" onClick={() => setDonationOpen(true)}>
              <Plus className="h-4 w-4" /> Add Donation
            </button>
            <button className="btn-secondary" onClick={() => setExpenseOpen(true)}>
              <Plus className="h-4 w-4" /> Record Expense
            </button>
          </>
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

      {tab === 'donations' && <DonationsTab donations={donations} onViewReceipt={setReceipt} />}
      {tab === 'dues' && <DuesTab dues={dues} />}
      {tab === 'expenses' && <ExpensesTab expenses={expenses} />}
      {tab === 'reports' && <ReportsTab donations={donations} expenses={expenses} dues={dues} />}

      {donationOpen && (
        <DonationForm
          families={families}
          existingCount={donations.length}
          onClose={() => setDonationOpen(false)}
          onSaved={handleDonationSaved}
        />
      )}
      {expenseOpen && (
        <ExpenseForm
          onClose={() => setExpenseOpen(false)}
          onSaved={handleExpenseSaved}
        />
      )}
      {receipt && <ReceiptModal donation={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function FundBadge({ fund }: { fund: Fund }) {
  return (
    <span
      className="badge ring-1"
      style={{ backgroundColor: FUND_COLORS[fund] + '14', color: FUND_COLORS[fund], borderColor: FUND_COLORS[fund] }}
    >
      {fund}
    </span>
  );
}

// ---------- Donations tab ----------

function DonationsTab({ donations, onViewReceipt }: { donations: Donation[]; onViewReceipt: (d: Donation) => void }) {
  const [query, setQuery] = useState('');
  const [fundFilter, setFundFilter] = useState<'All' | Fund>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return donations
      .filter((d) => (fundFilter === 'All' ? true : d.fund === fundFilter))
      .filter((d) =>
        !q ||
        d.donor_name.toLowerCase().includes(q) ||
        d.receipt_no.toLowerCase().includes(q),
      )
      .sort((a, b) => b.donated_at.localeCompare(a.donated_at));
  }, [donations, query, fundFilter]);

  const total = filtered.reduce((s, d) => s + Number(d.amount), 0);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by donor name or receipt number..."
            className="input pl-9"
          />
        </div>
        <select
          className="input sm:w-48"
          value={fundFilter}
          onChange={(e) => setFundFilter(e.target.value as 'All' | Fund)}
        >
          <option value="All">All Funds</option>
          {FUNDS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Receipt #</th>
                <th className="table-th">Donor</th>
                <th className="table-th">Fund</th>
                <th className="table-th hidden md:table-cell">Mode</th>
                <th className="table-th hidden md:table-cell">Date</th>
                <th className="table-th text-right">Amount</th>
                <th className="table-th text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-ivory-50">
                  <td className="table-td font-mono text-xs text-slate-500">{d.receipt_no}</td>
                  <td className="table-td font-medium text-slate-800">{d.donor_name}</td>
                  <td className="table-td"><FundBadge fund={d.fund} /></td>
                  <td className="table-td hidden text-slate-600 md:table-cell">{d.payment_mode}</td>
                  <td className="table-td hidden whitespace-nowrap text-slate-600 md:table-cell">{formatDate(d.donated_at)}</td>
                  <td className="table-td text-right font-semibold text-emerald2-700">{formatINR(d.amount)}</td>
                  <td className="table-td text-right">
                    <button
                      onClick={() => onViewReceipt(d)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                      title="View digital receipt"
                    >
                      <ReceiptText className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                    No donations match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-ivory-200 px-5 py-3 text-xs text-slate-400">
          <span>Showing {filtered.length} donations</span>
          <span className="font-semibold text-slate-600">Total: {formatINR(total)}</span>
        </div>
      </div>
    </div>
  );
}

// ---------- Dues tab ----------

function DuesTab({ dues }: { dues: Due[] }) {
  const [month, setMonth] = useState<number>(12);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const [familyNames, setFamilyNames] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    getFamilies().then((families) => {
      setFamilyNames(new Map(families.map((f) => [f.id, f.head_name])));
    });
  }, []);

  const monthsWithData = useMemo(() => {
    const set = new Set(dues.map((d) => d.month));
    return [...set].sort((a, b) => b - a);
  }, [dues]);

  const rows = dues.filter((d) => d.month === month);
  const collected = rows.filter((r) => r.status === 'Paid').reduce((s, r) => s + Number(r.amount), 0);
  const pending = rows.filter((r) => r.status === 'Pending').reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Collected" value={formatINR(collected)} tone="text-emerald2-700" />
        <SummaryCard label="Pending" value={formatINR(pending)} tone="text-amber-600" />
        <SummaryCard label="Households" value={String(rows.length)} tone="text-slate-800" />
      </div>

      <div className="card flex items-center gap-2 p-4">
        <span className="text-sm font-medium text-slate-500">Month:</span>
        <div className="flex flex-wrap gap-1.5">
          {(monthsWithData.length ? monthsWithData : [month]).map((m) => (
            <button
              key={m}
              onClick={() => setMonth(m)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                month === m ? 'bg-brand-700 text-white' : 'border border-ivory-200 text-slate-600 hover:bg-ivory-100'
              }`}
            >
              {MONTHS[m - 1]}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Family</th>
                <th className="table-th">Month</th>
                <th className="table-th text-right">Amount</th>
                <th className="table-th">Status</th>
                <th className="table-th hidden md:table-cell">Paid On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {rows.map((d) => (
                <tr key={d.id} className="hover:bg-ivory-50">
                  <td className="table-td font-medium text-slate-800">{familyNames.get(d.family_id) ?? 'Unknown family'}</td>
                  <td className="table-td text-slate-600">{MONTHS[d.month - 1]} {d.year}</td>
                  <td className="table-td text-right font-semibold text-slate-800">{formatINR(d.amount)}</td>
                  <td className="table-td">
                    <span className={`badge ${d.status === 'Paid' ? 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="table-td hidden whitespace-nowrap text-slate-500 md:table-cell">{d.paid_at ? formatDate(d.paid_at) : '-'}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">
                    No dues recorded for this month.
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

// ---------- Summary card ----------

function SummaryCard({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-1 bg-brand-700" />
      <div className="pt-1">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className={`mt-1.5 text-2xl font-bold tracking-tight ${tone}`}>{value}</p>
      </div>
    </div>
  );
}

// ---------- Expenses tab ----------

function ExpensesTab({ expenses }: { expenses: Expense[] }) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All');
  const filtered = expenses
    .filter((e) => (categoryFilter === 'All' ? true : e.category === categoryFilter))
    .sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const total = filtered.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <select
          className="input sm:w-64"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ExpenseCategory)}
        >
          <option value="All">All Categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <p className="text-sm font-semibold text-slate-600">Total: {formatINR(total)}</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Date</th>
                <th className="table-th">Vendor</th>
                <th className="table-th">Category</th>
                <th className="table-th">Fund</th>
                <th className="table-th hidden md:table-cell">Mode</th>
                <th className="table-th text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-ivory-50">
                  <td className="table-td whitespace-nowrap text-slate-600">{formatDate(e.spent_at)}</td>
                  <td className="table-td font-medium text-slate-800">{e.vendor_name}</td>
                  <td className="table-td text-slate-600">{e.category}</td>
                  <td className="table-td"><FundBadge fund={e.fund} /></td>
                  <td className="table-td hidden text-slate-600 md:table-cell">{e.payment_mode}</td>
                  <td className="table-td text-right font-semibold text-red-600">-{formatINR(e.amount)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                    No expenses recorded for this category.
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

// ---------- Reports tab ----------

function ReportsTab({ donations, expenses, dues }: { donations: Donation[]; expenses: Expense[]; dues: Due[] }) {
  const fundRows = FUNDS.map((fund) => {
    const don = donations.filter((d) => d.fund === fund).reduce((s, d) => s + Number(d.amount), 0);
    const pirivu = fund === 'General'
      ? dues.filter((d) => d.status === 'Paid').reduce((s, d) => s + Number(d.amount), 0)
      : 0;
    const income = don + pirivu;
    const exp = expenses.filter((e) => e.fund === fund).reduce((s, e) => s + Number(e.amount), 0);
    return { fund, income, expense: exp, balance: income - exp };
  });

  const exportCSV = () => {
    downloadCSV('fund-balance-summary.csv', [
      ['Fund', 'Income', 'Expense', 'Balance'],
      ...fundRows.map((r) => [r.fund, r.income, r.expense, r.balance]),
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Fund-wise Balance Summary</h3>
          <button className="btn-secondary !py-1.5 text-xs" onClick={exportCSV}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Fund</th>
                <th className="table-th text-right">Income</th>
                <th className="table-th text-right">Expense</th>
                <th className="table-th text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {fundRows.map((r) => (
                <tr key={r.fund} className="hover:bg-ivory-50">
                  <td className="table-td"><FundBadge fund={r.fund} /></td>
                  <td className="table-td text-right text-emerald2-700">{formatINR(r.income)}</td>
                  <td className="table-td text-right text-red-600">{formatINR(r.expense)}</td>
                  <td className="table-td text-right font-bold text-slate-800">{formatINR(r.balance)}</td>
                </tr>
              ))}
              <tr className="bg-ivory-50 font-semibold">
                <td className="table-td text-slate-800">Total</td>
                <td className="table-td text-right text-emerald2-700">
                  {formatINR(fundRows.reduce((s, r) => s + r.income, 0))}
                </td>
                <td className="table-td text-right text-red-600">
                  {formatINR(fundRows.reduce((s, r) => s + r.expense, 0))}
                </td>
                <td className="table-td text-right text-slate-800">
                  {formatINR(fundRows.reduce((s, r) => s + r.balance, 0))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- Donation form ----------

interface DonationFormProps {
  families: Family[];
  existingCount: number;
  onClose: () => void;
  onSaved: (d: Donation) => void;
}

function DonationForm({ families, existingCount, onClose, onSaved }: DonationFormProps) {
  const toast = useToast();
  const [donor, setDonor] = useState('');
  const [familyId, setFamilyId] = useState('');
  const [fund, setFund] = useState<Fund>('General');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const receiptNo = `MZN-${String(existingCount + 1).padStart(4, '0')}`;

  async function submit() {
    const amt = Number(amount);
    if (!donor.trim()) return toast('error', 'Donor name is required.');
    if (!amt || amt <= 0) return toast('error', 'Enter a valid amount.');
    setSaving(true);
    try {
      const saved = await insertDonation({
        family_id: familyId || null,
        donor_name: donor.trim(),
        receipt_no: receiptNo,
        amount: amt,
        fund,
        payment_mode: mode,
        donated_at: date,
        notes: null,
      });
      onSaved(saved);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Add Donation" wide>
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-brand-50 px-4 py-2.5 text-sm">
          <span className="font-medium text-brand-800">Receipt Number</span>
          <span className="font-mono font-bold text-brand-700">{receiptNo}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Donor / Family</label>
            <select
              className="input"
              value={familyId}
              onChange={(e) => {
                setFamilyId(e.target.value);
                const f = families.find((x) => x.id === e.target.value);
                if (f) setDonor(f.head_name);
              }}
            >
              <option value="">— Walk-in donor (no family) —</option>
              {families.map((f) => (
                <option key={f.id} value={f.id}>{f.head_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Donor Name *</label>
            <input className="input" value={donor} onChange={(e) => setDonor(e.target.value)} placeholder="Donor name" />
          </div>
          <div>
            <label className="label">Fund Type *</label>
            <select className="input" value={fund} onChange={(e) => setFund(e.target.value as Fund)}>
              {FUNDS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            {fund === 'Zakat' && (
              <p className="mt-1 text-xs text-emerald2-700">Zakat is restricted to Shariah-permitted use.</p>
            )}
          </div>
          <div>
            <label className="label">Payment Mode *</label>
            <select className="input" value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Amount (₹) *</label>
            <input type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label">Date *</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Save & Generate Receipt'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ---------- Expense form ----------

interface ExpenseFormProps {
  onClose: () => void;
  onSaved: (e: Expense) => void;
}

function ExpenseForm({ onClose, onSaved }: ExpenseFormProps) {
  const toast = useToast();
  const [category, setCategory] = useState<ExpenseCategory>('Electricity');
  const [fund, setFund] = useState<Fund>('General');
  const [vendor, setVendor] = useState('');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit() {
    const amt = Number(amount);
    if (!vendor.trim()) return toast('error', 'Vendor / payee name is required.');
    if (!amt || amt <= 0) return toast('error', 'Enter a valid amount.');
    setSaving(true);
    try {
      const saved = await insertExpense({
        category,
        fund,
        vendor_name: vendor.trim(),
        amount: amt,
        payment_mode: mode,
        spent_at: date,
        notes: null,
      });
      onSaved(saved);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Record Expense" wide>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Category *</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Fund Source *</label>
            <select className="input" value={fund} onChange={(e) => setFund(e.target.value as Fund)}>
              {FUNDS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Vendor / Payee *</label>
            <input className="input" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="e.g. TNEB, Feroz Electricals" />
          </div>
          <div>
            <label className="label">Payment Mode *</label>
            <select className="input" value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Amount (₹) *</label>
            <input type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label">Date *</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Save Expense'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ---------- Digital receipt ----------

function ReceiptModal({ donation, onClose }: { donation: Donation; onClose: () => void }) {
  const shareWhatsApp = () => {
    const text = encodeURIComponent(
      `Assalamu Alaikum,\n\nDonation receipt ${donation.receipt_no}\n` +
      `Donor: ${donation.donor_name}\nFund: ${donation.fund}\n` +
      `Amount: ${formatINRFull(donation.amount)} (${amountToWords(Number(donation.amount))})\n` +
      `Date: ${formatDate(donation.donated_at)}\n\nJazakAllah Khair.\nMasjid-e-Noor`,
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <Modal open onClose={onClose} title="Digital Receipt" wide>
      <div className="print-area rounded-xl border-2 border-dashed border-ivory-200 p-6">
        <div className="border-b border-ivory-200 pb-4 text-center">
          <h3 className="font-display text-xl font-bold text-slate-800">Masjid-e-Noor</h3>
          <p className="text-xs text-slate-400">12, Big Mosque Street, Triplicane, Chennai - 600005</p>
          <p className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            Donation Receipt — {donation.receipt_no}
          </p>
        </div>
        <div className="space-y-3 py-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Received from</span>
            <span className="font-semibold text-slate-800">{donation.donor_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date</span>
            <span className="text-slate-800">{formatDate(donation.donated_at)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment mode</span>
            <span className="text-slate-800">{donation.payment_mode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Fund</span>
            <FundBadge fund={donation.fund} />
          </div>
          <div className="mt-3 rounded-lg bg-ivory-50 p-4 text-center">
            <p className="text-xs uppercase tracking-wide text-slate-400">Amount Received</p>
            <p className="mt-1 font-display text-3xl font-bold text-brand-700">{formatINRFull(donation.amount)}</p>
            <p className="mt-1 text-xs italic text-slate-500">{amountToWords(Number(donation.amount))}</p>
          </div>
        </div>
        <div className="flex items-end justify-between border-t border-ivory-200 pt-4 text-xs text-slate-400">
          <span>Digitally generated receipt — no signature required</span>
          <span className="font-semibold text-slate-600">Masjid-e-Noor Office</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2 no-print">
        <button className="btn-secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </button>
        <button className="btn-primary" onClick={shareWhatsApp}>
          <Share2 className="h-4 w-4" /> Share via WhatsApp
        </button>
      </div>
    </Modal>
  );
}
