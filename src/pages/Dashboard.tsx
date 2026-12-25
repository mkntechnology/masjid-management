import { useEffect, useMemo, useState } from 'react';
import { Users, Wallet, TriangleAlert as AlertTriangle, Landmark, TrendingUp, TrendingDown, Plus, UserPlus, Tv, ArrowUpRight, ArrowDownRight, Loader as Loader2, WifiOff, ShieldCheck, Clock } from 'lucide-react';
import { Link } from 'wouter';
import { getDashboardData, type DashboardSnapshot } from '../lib/dataService';
import { formatINR, formatDate, hijriDate, gregorianDate } from '../lib/format';
import { FUND_COLORS, CUSTOM_FUND_COLOR } from '../lib/constants';
import { useFundList, type FundEntry } from '../lib/customFunds';
import { prayerTimes as mockPrayerTimes } from '../lib/mockData';
import { applyBulkDay, readBulkSchedule, toISODate } from '../lib/bulkSchedule';
import type { Donation, Expense } from '../lib/types';

const fundColor = (fund: string): string =>
  (FUND_COLORS as Record<string, string>)[fund] ?? CUSTOM_FUND_COLOR;

const MONTHS_SHORT = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Dashboard() {
  const [data, setData] = useState<DashboardSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fundList = useFundList();

  useEffect(() => {
    getDashboardData().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load dashboard</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data.offline && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <WifiOff className="h-4 w-4" />
          Showing bundled demo data — connect live Supabase credentials to go live.
        </div>
      )}

      <WelcomeBanner />
      <KpiCards data={data} />
      <FundBalanceCards funds={fundList.all} donations={data.donations} expenses={data.expenses} />
      <div className="grid gap-6 lg:grid-cols-5">
        <IncomeExpenseChart donations={data.donations} expenses={data.expenses} />
        <FundDonut funds={fundList.all} donations={data.donations} />
      </div>
      <QuickActions />
      <RecentTransactions donations={data.donations} expenses={data.expenses} />
    </div>
  );
}

function WelcomeBanner() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const nextPrayer = useMemo(() => {
    const bulk = readBulkSchedule();
    const times = bulk.length ? applyBulkDay(mockPrayerTimes, now, bulk) : mockPrayerTimes;
    const waqts = times
      .filter((p) => p.iqamah)
      .map((p) => ({ name: p.prayer, time: p.iqamah! }))
      .sort((a, b) => a.time.localeCompare(b.time));
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (const w of waqts) {
      const [h, m] = w.time.split(':').map(Number);
      if (h * 60 + m > nowMin) return { ...w, inMin: h * 60 + m - nowMin };
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, toISODate(now)]);

  const hrs = nextPrayer ? Math.floor(nextPrayer.inMin / 60) : 0;
  const mins = nextPrayer ? nextPrayer.inMin % 60 : 0;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-700 p-6 shadow-sm sm:p-7">
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Assalamu Alaikum</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">Today at the Masjid</h2>
          <p className="mt-1.5 text-sm text-white/80">
            {gregorianDate(now)} <span className="mx-1.5 text-white/40">•</span>
            <span className="font-medium text-white">{hijriDate(now)}</span>
          </p>
        </div>
        {nextPrayer && (
          <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
            <span className="rounded-lg bg-brand-50 p-2.5 text-brand-700">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Next Iqamah</p>
              <p className="text-sm font-semibold text-slate-800">
                {nextPrayer.name} — {nextPrayer.time}
                <span className="ml-2 font-normal text-slate-500">in {hrs}h {mins}m</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCards({ data }: { data: DashboardSnapshot }) {
  const month = 12; // December, the current reporting month in the demo data
  const families = data.families;
  const monthlyPirivu = data.dues.filter((d) => d.month === month && d.status === 'Paid')
    .reduce((s, d) => s + Number(d.amount), 0);
  const monthlyDonations = data.donations
    .filter((d) => d.donated_at.startsWith('2025-12'))
    .reduce((s, d) => s + Number(d.amount), 0);
  const monthlyCollection = monthlyPirivu + monthlyDonations;
  const pending = data.dues.filter((d) => d.status === 'Pending').reduce((s, d) => s + Number(d.amount), 0);
  const totalIn = data.donations.reduce((s, d) => s + Number(d.amount), 0);
  const totalOut = data.expenses.reduce((s, d) => s + Number(d.amount), 0);

  const cards = [
    {
      label: 'Registered Families', value: String(families.length),
      icon: Users, sub: `${families.filter((f) => f.status === 'Active').length} active`,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Monthly Collection', value: formatINR(monthlyCollection),
      icon: TrendingUp, sub: 'December 2025', tone: 'bg-emerald2-50 text-emerald2-700',
    },
    {
      label: 'Pending Monthly Dues', value: formatINR(pending),
      icon: AlertTriangle, sub: 'Monthly Chanda', tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Cash & Bank Balance', value: formatINR(totalIn - totalOut),
      icon: Landmark, sub: 'Across all funds', tone: 'bg-brand-50 text-brand-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, sub, tone }) => (
        <div key={label} className="card relative overflow-hidden p-5 transition-shadow hover:shadow-md">
          <div className="absolute inset-x-0 top-0 h-1 bg-brand-700" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-800">{value}</p>
              <p className="mt-1 text-xs text-slate-400">{sub}</p>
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

function FundBalanceCards({ funds, donations, expenses }: { funds: FundEntry[]; donations: Donation[]; expenses: Expense[] }) {
  const byFund = funds.map((entry) => {
    // Count amounts tagged with either the current name or the original built-in name.
    const matches = (fund: string) => fund === entry.name || (entry.base !== null && fund === entry.base);
    const inc = donations.filter((d) => matches(d.fund)).reduce((s, d) => s + Number(d.amount), 0);
    const exp = expenses.filter((e) => matches(e.fund)).reduce((s, e) => s + Number(e.amount), 0);
    return { entry, income: inc, expense: exp, balance: inc - exp };
  });

  return (
    <div>
      <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-wide text-slate-500">Fund Balances</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {byFund.map(({ entry, balance, income, expense }) => (
          <div key={entry.base ?? entry.name} className="card relative overflow-hidden p-5">
            <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: fundColor(entry.base ?? entry.name) }} />
            <div className="pt-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-500">
                  {entry.name === 'General' ? 'General Masjid Fund' : entry.name === 'Fitra' ? 'Fitra Fund' : `${entry.name} Fund`}
                </p>
                {entry.restricted && (
                  <span
                    title="Zakat is restricted and must be used only for Shariah-permitted purposes"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald2-50 px-2 py-0.5 text-[10px] font-semibold text-emerald2-700 ring-1 ring-emerald2-100"
                  >
                    <ShieldCheck className="h-3 w-3" /> Restricted
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xl font-bold text-slate-800">{formatINR(balance)}</p>
              <div className="mt-2 flex gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-0.5 text-emerald2-700">
                  <ArrowUpRight className="h-3 w-3" />{formatINR(income)}
                </span>
                <span className="inline-flex items-center gap-0.5 text-red-600">
                  <ArrowDownRight className="h-3 w-3" />{formatINR(expense)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function IncomeExpenseChart({ donations, expenses }: { donations: Donation[]; expenses: Expense[] }) {
  const months = useMemo(() => {
    const rows: Record<string, { income: number; expense: number }> = {};
    for (let m = 7; m <= 12; m++) {
      const key = `2025-${String(m).padStart(2, '0')}`;
      rows[key] = { income: 0, expense: 0 };
    }
    donations.forEach((d) => {
      const k = d.donated_at.slice(0, 7);
      if (rows[k]) rows[k].income += Number(d.amount);
    });
    expenses.forEach((e) => {
      const k = e.spent_at.slice(0, 7);
      if (rows[k]) rows[k].expense += Number(e.amount);
    });
    return rows;
  }, [donations, expenses]);

  const max = Math.max(...Object.values(months).flatMap((s) => [s.income, s.expense]), 1);
  return (
    <div className="card p-5 lg:col-span-3">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">Income vs Expense</h3>
        <div className="flex gap-4 text-xs font-medium">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-700" />Income</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />Expense</span>
        </div>
      </div>
      <div className="flex h-56 items-end justify-between gap-2 overflow-hidden pb-px sm:gap-6">
        {MONTHS_SHORT.map((label, i) => {
          const key = `2025-${String(i + 7).padStart(2, '0')}`;
          const m = months[key];
          return (
            <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div className="flex h-full w-full items-end justify-center gap-1.5">
                <div
                  className="group relative w-full max-w-[26px] rounded-t bg-brand-700 transition-colors hover:bg-brand-800"
                  style={{ height: `${Math.max((m.income / max) * 100, 2)}%` }}
                >
                  <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-white opacity-0 group-hover:opacity-100">
                    {formatINR(m.income)}
                  </span>
                </div>
                <div
                  className="group relative w-full max-w-[26px] rounded-t bg-slate-400 transition-colors hover:bg-slate-500"
                  style={{ height: `${Math.max((m.expense / max) * 100, 2)}%` }}
                >
                  <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-white opacity-0 group-hover:opacity-100">
                    {formatINR(m.expense)}
                  </span>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-400">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FundDonut({ funds, donations }: { funds: FundEntry[]; donations: Donation[] }) {
  const totals = funds.map((entry) => ({
    name: entry.name,
    id: entry.base ?? entry.name,
    value: donations
      .filter((d) => d.fund === entry.name || (entry.base !== null && d.fund === entry.base))
      .reduce((s, d) => s + Number(d.amount), 0),
  }));
  const total = totals.reduce((s, t) => s + t.value, 0) || 1;

  // conic-gradient donut
  let acc = 0;
  const stops = totals.map(({ id, value }) => {
    const from = (acc / total) * 360;
    acc += value;
    const to = (acc / total) * 360;
    return `${fundColor(id)} ${from}deg ${to}deg`;
  });

  return (
    <div className="card p-5 lg:col-span-2">
      <h3 className="mb-4 font-semibold text-slate-800">Fund Distribution</h3>
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div
          className="relative h-36 w-36 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${stops.join(', ')})` }}
        >
          <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-[10px] font-medium uppercase text-slate-400">Total</span>
            <span className="text-sm font-bold text-slate-800">{formatINR(total)}</span>
          </div>
        </div>
        <ul className="flex-1 space-y-2">
          {totals.map(({ id, name, value }) => (
            <li key={id} className="flex items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: fundColor(id) }} />
              <span className="flex-1 text-slate-600">{name}</span>
              <span className="font-semibold text-slate-800">{formatINR(value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function QuickActions() {
  const actions = [
    { label: 'Add Donation', icon: Plus, href: '/finance' },
    { label: 'Register Family', icon: UserPlus, href: '/families' },
    { label: 'Record Expense', icon: Wallet, href: '/finance' },
    { label: 'Open TV Display', icon: Tv, href: '/tv-display' },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {actions.map(({ label, icon: Icon, href }) => (
        <Link key={label} href={href}>
          <a className="card flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
            <span className="rounded-lg bg-brand-50 p-2.5 text-brand-700">
              <Icon className="h-5 w-5" />
            </span>
            <span className="font-semibold text-slate-700">{label}</span>
            <ArrowUpRight className="ml-auto h-4 w-4 text-slate-300" />
          </a>
        </Link>
      ))}
    </div>
  );
}

function RecentTransactions({ donations, expenses }: { donations: Donation[]; expenses: Expense[] }) {
  const rows = [
    ...donations.map((d) => ({
      id: d.id, date: d.donated_at, label: d.donor_name, detail: d.fund + ' - ' + d.payment_mode,
      amount: Number(d.amount), type: 'income' as const,
    })),
    ...expenses.map((e) => ({
      id: e.id, date: e.spent_at, label: e.vendor_name, detail: e.category + ' - ' + e.payment_mode,
      amount: Number(e.amount), type: 'expense' as const,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return (
    <div className="card">
      <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-4">
        <h3 className="font-semibold text-slate-800">Recent Transactions</h3>
        <Link href="/finance" className="text-sm font-medium text-brand-700 hover:text-brand-800">
          View all
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">Date</th>
              <th className="table-th">Name</th>
              <th className="table-th hidden sm:table-cell">Detail</th>
              <th className="table-th text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.type + r.id} className="hover:bg-ivory-50">
                <td className="table-td whitespace-nowrap">{formatDate(r.date)}</td>
                <td className="table-td font-medium text-slate-800">{r.label}</td>
                <td className="table-td hidden sm:table-cell text-slate-500">{r.detail}</td>
                <td className={`table-td text-right font-semibold ${r.type === 'income' ? 'text-emerald2-700' : 'text-red-600'}`}>
                  {r.type === 'income' ? '+' : '-'}{formatINR(r.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
