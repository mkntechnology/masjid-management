import { useEffect, useMemo, useState } from 'react';
import {
  HandCoins, ClipboardList, ReceiptText, ChartBar as BarChart3, Plus, Printer, Search,
  TriangleAlert as AlertTriangle, Loader as Loader2, Share2, Download, Settings2, Trash2, Lock,
  Pencil, Check,
} from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  getFamilies, getDonations, getExpenses, getDues,
  insertDonation, insertExpense,
} from '../lib/dataService';
import { formatINR, formatINRFull, amountToWords, formatDate, downloadCSV } from '../lib/format';
import { PAYMENT_MODES, EXPENSE_CATEGORIES, FUND_COLORS, CUSTOM_FUND_COLOR } from '../lib/constants';
import { useFundList } from '../lib/customFunds';
import type { Donation, Expense, Due, Family, PaymentMode, ExpenseCategory } from '../lib/types';

type Tab = 'donations' | 'dues' | 'expenses' | 'reports';

const TABS: { key: Tab; label: string; icon: typeof HandCoins }[] = [
  { key: 'donations', label: 'All Donations', icon: HandCoins },
  { key: 'dues', label: 'Monthly Chanda (Dues)', icon: ClipboardList },
  { key: 'expenses', label: 'Expenses', icon: ReceiptText },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
];

const VALID_TABS: Tab[] = ['donations', 'dues', 'expenses', 'reports'];

const PAGE_SIZE = 20;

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
  const [fundManagerOpen, setFundManagerOpen] = useState(false);
  const fundList = useFundList();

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
            <button
              className="btn-secondary"
              onClick={() => setFundManagerOpen(true)}
              title="Create or manage custom fund types"
            >
              <Settings2 className="h-4 w-4" /> Manage / Add Fund Type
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

      {tab === 'donations' && (
        <DonationsTab
          donations={donations}
          fundNames={fundList.allNames}
          onViewReceipt={setReceipt}
        />
      )}
      {tab === 'dues' && <DuesTab dues={dues} />}
      {tab === 'expenses' && (
        <ExpensesTab expenses={expenses} fundNames={fundList.allNames} />
      )}
      {tab === 'reports' && (
        <ReportsTab
          donations={donations}
          expenses={expenses}
          dues={dues}
          fundNames={fundList.allNames}
        />
      )}

      {donationOpen && (
        <DonationForm
          families={families}
          existingCount={donations.length}
          fundList={fundList}
          onClose={() => setDonationOpen(false)}
          onSaved={handleDonationSaved}
        />
      )}
      {expenseOpen && (
        <ExpenseForm
          fundList={fundList}
          onClose={() => setExpenseOpen(false)}
          onSaved={handleExpenseSaved}
        />
      )}
      {fundManagerOpen && (
        <FundManagerModal
          fundList={fundList}
          onClose={() => setFundManagerOpen(false)}
        />
      )}
      {receipt && <ReceiptModal donation={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

// ---------- Shared fund helpers ----------

function fundColor(fund: string): string {
  return (FUND_COLORS as Record<string, string>)[fund] ?? CUSTOM_FUND_COLOR;
}

function FundBadge({ fund }: { fund: string }) {
  const color = fundColor(fund);
  return (
    <span
      className="badge ring-1"
      style={{ backgroundColor: color + '14', color, borderColor: color }}
    >
      {fund}
    </span>
  );
}

// ---------- Pagination ----------

function PaginationFooter({
  page,
  pageCount,
  total,
  onPage,
  noun,
  extra,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (p: number) => void;
  noun: string;
  extra?: React.ReactNode;
}) {
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  const pages: number[] = [];
  for (let p = 1; p <= pageCount; p++) pages.push(p);

  return (
    <div className="flex flex-col gap-3 border-t border-ivory-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs text-slate-400">
        Showing {from}–{to} of {total} {noun}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {extra}
        {pageCount > 1 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPage(page - 1)}
              disabled={page <= 1}
              className="rounded-lg border border-ivory-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            {pages.map((p) => (
              <button
                key={p}
                onClick={() => onPage(p)}
                className={`h-7 w-7 rounded-lg text-xs font-semibold transition-colors ${
                  p === page
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'border border-ivory-200 text-slate-600 hover:bg-ivory-100'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => onPage(page + 1)}
              disabled={page >= pageCount}
              className="rounded-lg border border-ivory-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Donations tab ----------

function DonationsTab({
  donations,
  fundNames,
  onViewReceipt,
}: {
  donations: Donation[];
  fundNames: string[];
  onViewReceipt: (d: Donation) => void;
}) {
  const [query, setQuery] = useState('');
  const [fundFilter, setFundFilter] = useState<'All' | string>('All');
  const [page, setPage] = useState(1);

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

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const total = filtered.reduce((s, d) => s + Number(d.amount), 0);

  // New search/filter resets back to page 1
  function updateQuery(q: string) {
    setQuery(q);
    setPage(1);
  }
  function updateFundFilter(f: 'All' | string) {
    setFundFilter(f);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => updateQuery(e.target.value)}
            placeholder="Search by donor name or receipt number..."
            className="input pl-9"
          />
        </div>
        <select
          className="input sm:w-48"
          value={fundFilter}
          onChange={(e) => updateFundFilter(e.target.value)}
        >
          <option value="All">All Funds</option>
          {fundNames.map((f) => (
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
              {paged.map((d) => (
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
        <PaginationFooter
          page={safePage}
          pageCount={pageCount}
          total={filtered.length}
          onPage={setPage}
          noun="donations"
          extra={
            <span className="text-xs font-semibold text-slate-600">Total: {formatINR(total)}</span>
          }
        />
      </div>
    </div>
  );
}

// ---------- Dues tab ----------

function DuesTab({ dues }: { dues: Due[] }) {
  const [month, setMonth] = useState<number>(12);
  const [page, setPage] = useState(1);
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

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
              onClick={() => {
                setMonth(m);
                setPage(1);
              }}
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
              {paged.map((d) => (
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
        <PaginationFooter
          page={safePage}
          pageCount={pageCount}
          total={rows.length}
          onPage={setPage}
          noun="households"
        />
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

function ExpensesTab({ expenses, fundNames }: { expenses: Expense[]; fundNames: string[] }) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All');
  const [fundFilter, setFundFilter] = useState<'All' | string>('All');
  const [page, setPage] = useState(1);

  const filtered = expenses
    .filter((e) => (categoryFilter === 'All' ? true : e.category === categoryFilter))
    .filter((e) => (fundFilter === 'All' ? true : e.fund === fundFilter))
    .sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const total = filtered.reduce((s, e) => s + Number(e.amount), 0);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function updateCategory(c: 'All' | ExpenseCategory) {
    setCategoryFilter(c);
    setPage(1);
  }
  function updateFundFilter(f: 'All' | string) {
    setFundFilter(f);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            className="input sm:w-56"
            value={categoryFilter}
            onChange={(e) => updateCategory(e.target.value as 'All' | ExpenseCategory)}
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="input sm:w-48"
            value={fundFilter}
            onChange={(e) => updateFundFilter(e.target.value)}
          >
            <option value="All">All Funds</option>
            {fundNames.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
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
              {paged.map((e) => (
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
                    No expenses recorded for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationFooter
          page={safePage}
          pageCount={pageCount}
          total={filtered.length}
          onPage={setPage}
          noun="expenses"
        />
      </div>
    </div>
  );
}

// ---------- Reports tab ----------

function ReportsTab({
  donations,
  expenses,
  dues,
  fundNames,
}: {
  donations: Donation[];
  expenses: Expense[];
  dues: Due[];
  fundNames: string[];
}) {
  const [page, setPage] = useState(1);

  const fundRows = fundNames.map((fund) => {
    const don = donations.filter((d) => d.fund === fund).reduce((s, d) => s + Number(d.amount), 0);
    const chanda = fund === 'General'
      ? dues.filter((d) => d.status === 'Paid').reduce((s, d) => s + Number(d.amount), 0)
      : 0;
    const income = don + chanda;
    const exp = expenses.filter((e) => e.fund === fund).reduce((s, e) => s + Number(e.amount), 0);
    return { fund, income, expense: exp, balance: income - exp };
  });

  const pageCount = Math.max(1, Math.ceil(fundRows.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = fundRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
              {paged.map((r) => (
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
        <PaginationFooter
          page={safePage}
          pageCount={pageCount}
          total={fundRows.length}
          onPage={setPage}
          noun="funds"
        />
      </div>
    </div>
  );
}

// ---------- Fund manager modal ----------

function FundManagerModal({
  fundList,
  onClose,
}: {
  fundList: ReturnType<typeof useFundList>;
  onClose: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [restricted, setRestricted] = useState(false);

  // id being edited (base name for defaults, current name for custom funds)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRestricted, setEditRestricted] = useState(false);

  function add() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('error', 'Enter a fund name.');
      return;
    }
    if (fundList.allNames.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      toast('error', 'A fund with this name already exists.');
      return;
    }
    fundList.add(trimmed, restricted);
    toast('success', `Fund type "${trimmed}" added.`);
    setName('');
    setRestricted(false);
  }

  function startEdit(entry: { name: string; base: string | null; restricted: boolean }) {
    setEditingId(entry.base ?? entry.name);
    setEditName(entry.name);
    setEditRestricted(entry.restricted);
  }

  function saveEdit() {
    if (editingId === null) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      toast('error', 'Fund name cannot be empty.');
      return;
    }
    const conflicts = fundList.all.some(
      (f) => f.name.toLowerCase() === trimmed.toLowerCase() && (f.base ?? f.name) !== editingId,
    );
    if (conflicts) {
      toast('error', 'A fund with this name already exists.');
      return;
    }
    fundList.edit(editingId, trimmed, editRestricted);
    toast('success', `Fund type "${trimmed}" updated.`);
    setEditingId(null);
  }

  return (
    <Modal open onClose={onClose} title="Manage Fund Types">
      <div className="space-y-5">
        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-4">
          <h4 className="mb-3 text-sm font-semibold text-slate-700">Add New Fund Type</h4>
          <div className="space-y-3">
            <div>
              <label className="label">Fund Name *</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && add()}
                placeholder="e.g. Library Fund, Wuzu Khana Fund"
              />
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ivory-200 bg-white p-3">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#0f5c4d]"
                checked={restricted}
                onChange={(e) => setRestricted(e.target.checked)}
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-emerald2-700" /> Restricted (Shariah-compliant use only)
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  Mark funds that must be spent only for Shariah-permitted purposes, like Zakat.
                </span>
              </span>
            </label>
            <button className="btn-primary w-full justify-center" onClick={add}>
              <Plus className="h-4 w-4" /> Add Fund Type
            </button>
          </div>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-700">Current Fund Types</h4>
          <ul className="space-y-2">
            {fundList.all.map((f) => {
              const id = f.base ?? f.name;
              const isCustom = f.base === null;
              if (editingId === id) {
                return (
                  <li
                    key={id}
                    className="rounded-xl border border-brand-300 bg-brand-50/60 px-3 py-3"
                  >
                    <div className="space-y-2">
                      <input
                        className="input"
                        autoFocus
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        placeholder="Fund name"
                      />
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5 accent-[#0f5c4d]"
                          checked={editRestricted}
                          onChange={(e) => setEditRestricted(e.target.checked)}
                        />
                        <Lock className="h-3 w-3 text-emerald2-700" /> Restricted (Shariah-compliant use only)
                      </label>
                      <div className="flex gap-2">
                        <button className="btn-primary !py-1.5 text-xs" onClick={saveEdit}>
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button
                          className="btn-secondary !py-1.5 text-xs"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </li>
                );
              }
              return (
                <li
                  key={id}
                  className="flex items-center gap-3 rounded-xl border border-ivory-200 px-3 py-2.5"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: fundColor(f.base ?? f.name) }}
                  />
                  <span className="flex-1 text-sm font-medium text-slate-800">{f.name}</span>
                  {f.restricted && (
                    <span className="badge bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100">
                      <Lock className="mr-1 h-3 w-3" /> Restricted
                    </span>
                  )}
                  <button
                    onClick={() => startEdit(f)}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                    title="Edit this fund type"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {isCustom ? (
                    <button
                      onClick={() => fundList.remove(f.name)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      title="Remove this custom fund type"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <span className="badge bg-slate-100 text-slate-500 ring-1 ring-slate-200">Default</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Modal>
  );
}

// ---------- Donation form ----------

interface DonationFormProps {
  families: Family[];
  existingCount: number;
  fundList: ReturnType<typeof useFundList>;
  onClose: () => void;
  onSaved: (d: Donation) => void;
}

function DonationForm({ families, existingCount, fundList, onClose, onSaved }: DonationFormProps) {
  const toast = useToast();
  const [donor, setDonor] = useState('');
  const [familyId, setFamilyId] = useState('');
  const [fund, setFund] = useState('General');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [inlineAdd, setInlineAdd] = useState(false);
  const [newFundName, setNewFundName] = useState('');
  const [newFundRestricted, setNewFundRestricted] = useState(false);

  const receiptNo = `MZN-${String(existingCount + 1).padStart(4, '0')}`;

  function addInlineFund() {
    const trimmed = newFundName.trim();
    if (!trimmed) {
      toast('error', 'Enter a fund name.');
      return;
    }
    if (fundList.allNames.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      toast('error', 'A fund with this name already exists.');
      return;
    }
    fundList.add(trimmed, newFundRestricted);
    setFund(trimmed);
    setNewFundName('');
    setNewFundRestricted(false);
    setInlineAdd(false);
    toast('success', `Fund type "${trimmed}" added and selected.`);
  }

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
            <select className="input" value={fund} onChange={(e) => setFund(e.target.value)}>
              {fundList.allNames.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
              <option value="__add_new__">+ Add new fund type…</option>
            </select>
            {fund === '__add_new__' ? (
              <InlineFundAdd
                name={newFundName}
                setName={setNewFundName}
                restricted={newFundRestricted}
                setRestricted={setNewFundRestricted}
                onAdd={addInlineFund}
                onCancel={() => setFund('General')}
              />
            ) : (
              fundList.restrictedNames.includes(fund) && (
                <p className="mt-1 text-xs text-emerald2-700">{fund} is restricted to Shariah-permitted use.</p>
              )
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
        {inlineAdd && null}
      </div>
    </Modal>
  );
}

// ---------- Inline "add new fund type" block (used inside forms) ----------

function InlineFundAdd({
  name,
  setName,
  restricted,
  setRestricted,
  onAdd,
  onCancel,
}: {
  name: string;
  setName: (v: string) => void;
  restricted: boolean;
  setRestricted: (v: boolean) => void;
  onAdd: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mt-2 space-y-2 rounded-lg border border-brand-200 bg-brand-50/60 p-3">
      <input
        className="input"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onAdd()}
        placeholder="New fund name (e.g. Library Fund)"
      />
      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-[#0f5c4d]"
          checked={restricted}
          onChange={(e) => setRestricted(e.target.checked)}
        />
        <Lock className="h-3 w-3 text-emerald2-700" /> Restricted (Shariah-compliant use only)
      </label>
      <div className="flex gap-2">
        <button className="btn-primary !py-1.5 text-xs" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
        <button className="btn-secondary !py-1.5 text-xs" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

// ---------- Expense form ----------

interface ExpenseFormProps {
  fundList: ReturnType<typeof useFundList>;
  onClose: () => void;
  onSaved: (e: Expense) => void;
}

function ExpenseForm({ fundList, onClose, onSaved }: ExpenseFormProps) {
  const toast = useToast();
  const [category, setCategory] = useState<ExpenseCategory>('Electricity');
  const [fund, setFund] = useState('General');
  const [vendor, setVendor] = useState('');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const [newFundName, setNewFundName] = useState('');
  const [newFundRestricted, setNewFundRestricted] = useState(false);

  function addInlineFund() {
    const trimmed = newFundName.trim();
    if (!trimmed) {
      toast('error', 'Enter a fund name.');
      return;
    }
    if (fundList.allNames.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      toast('error', 'A fund with this name already exists.');
      return;
    }
    fundList.add(trimmed, newFundRestricted);
    setFund(trimmed);
    setNewFundName('');
    setNewFundRestricted(false);
    toast('success', `Fund type "${trimmed}" added and selected.`);
  }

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
            <select className="input" value={fund} onChange={(e) => setFund(e.target.value)}>
              {fundList.allNames.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
              <option value="__add_new__">+ Add new fund type…</option>
            </select>
            {fund === '__add_new__' && (
              <InlineFundAdd
                name={newFundName}
                setName={setNewFundName}
                restricted={newFundRestricted}
                setRestricted={setNewFundRestricted}
                onAdd={addInlineFund}
                onCancel={() => setFund('General')}
              />
            )}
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
