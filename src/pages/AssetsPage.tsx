import { useEffect, useMemo, useState } from 'react';
import {
  Building2, Wrench, Store, CalendarDays, Plus,
  TriangleAlert as AlertTriangle, Loader as Loader2,
} from 'lucide-react';
import { PageHeader, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  getAssets, getMaintenanceLogs, getHallBookings, getRentals,
  insertHallBooking, updateHallBookingStatus, insertMaintenanceLog,
  insertAsset, updateRentalStatus,
} from '../lib/dataService';
import { formatINR, formatDate } from '../lib/format';
import { ASSET_CATEGORIES } from '../lib/constants';
import type { Asset, MaintenanceLog, HallBooking, Rental } from '../lib/types';

type Tab = 'bookings' | 'maintenance' | 'rentals';

const TABS: { key: Tab; label: string; icon: typeof Building2 }[] = [
  { key: 'bookings', label: 'Hall Bookings', icon: CalendarDays },
  { key: 'maintenance', label: 'Assets & Maintenance', icon: Wrench },
  { key: 'rentals', label: 'Waqf / Rental Shops', icon: Store },
];

const BOOKING_STYLES: Record<HallBooking['status'], string> = {
  Confirmed: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
  Completed: 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100',
  Cancelled: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
};

const CONDITION_STYLES: Record<Asset['condition'], string> = {
  Good: 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100',
  'Needs Repair': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  'Out of Service': 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

export default function AssetsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('bookings');
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [bookings, setBookings] = useState<HallBooking[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);

  useEffect(() => {
    Promise.all([getAssets(), getMaintenanceLogs(), getHallBookings(), getRentals()])
      .then(([a, m, b, r]) => {
        setAssets(a);
        setLogs(m);
        setBookings(b);
        setRentals(r);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load asset data</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!assets) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assets & Facilities"
        subtitle="Hall bookings, asset maintenance logs, and Waqf rental shop tracking."
        actions={
          <>
            {tab === 'bookings' && (
              <button className="btn-primary" onClick={() => setBookingOpen(true)}>
                <Plus className="h-4 w-4" /> New Booking
              </button>
            )}
            {tab === 'maintenance' && (
              <>
                <button className="btn-primary" onClick={() => setLogOpen(true)}>
                  <Plus className="h-4 w-4" /> Log Maintenance
                </button>
                <button className="btn-secondary" onClick={() => setAssetOpen(true)}>
                  <Plus className="h-4 w-4" /> Add Asset
                </button>
              </>
            )}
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

      {tab === 'bookings' && (
        <BookingsTab
          bookings={bookings}
          onStatus={(id, status) => {
            setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
          }}
          toast={toast}
        />
      )}
      {tab === 'maintenance' && (
        <MaintenanceTab
          assets={assets}
          logs={logs}
          onLog={(m) => setLogs((prev) => [m, ...prev])}
          onAsset={(a) => setAssets((prev) => (prev ? [...prev, a] : [a]))}
        />
      )}
      {tab === 'rentals' && (
        <RentalsTab
          rentals={rentals}
          onStatus={(id, status) => {
            setRentals((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
          }}
          toast={toast}
        />
      )}

      {bookingOpen && (
        <BookingForm
          onClose={() => setBookingOpen(false)}
          onSaved={(b) => {
            setBookings((prev) => [b, ...prev]);
            setBookingOpen(false);
          }}
        />
      )}
      {logOpen && (
        <MaintenanceLogForm
          assets={assets}
          onClose={() => setLogOpen(false)}
          onSaved={(m) => {
            setLogs((prev) => [m, ...prev]);
            setLogOpen(false);
          }}
        />
      )}
      {assetOpen && (
        <AssetForm
          onClose={() => setAssetOpen(false)}
          onSaved={(a) => {
            setAssets((prev) => (prev ? [...prev, a] : [a]));
            setAssetOpen(false);
          }}
        />
      )}
    </div>
  );
}

function BookingsTab({
  bookings,
  onStatus,
  toast,
}: {
  bookings: HallBooking[];
  onStatus: (id: string, status: HallBooking['status']) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const sorted = [...bookings].sort((a, b) => b.booking_date.localeCompare(a.booking_date));
  const upcoming = bookings
    .filter((b) => b.status === 'Confirmed')
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date));

  async function change(id: string, status: HallBooking['status']) {
    onStatus(id, status);
    try {
      await updateHallBookingStatus(id, status);
      toast('success', `Booking marked ${status.toLowerCase()}.`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not update booking.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Upcoming Bookings</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-800">{upcoming.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Confirmed Revenue</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald2-700">
            {formatINR(upcoming.reduce((s, b) => s + Number(b.amount), 0))}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Completed Events</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-800">
            {bookings.filter((b) => b.status === 'Completed').length}
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Event</th>
                <th className="table-th">Booked By</th>
                <th className="table-th">Date</th>
                <th className="table-th text-right">Amount</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {sorted.map((b) => (
                <tr key={b.id} className="hover:bg-ivory-50">
                  <td className="table-td font-medium text-slate-800">{b.event_name}</td>
                  <td className="table-td text-slate-600">{b.booked_by}</td>
                  <td className="table-td whitespace-nowrap text-slate-600">{formatDate(b.booking_date)}</td>
                  <td className="table-td text-right font-semibold text-slate-800">
                    {Number(b.amount) > 0 ? formatINR(b.amount) : 'Free'}
                  </td>
                  <td className="table-td">
                    <span className={`badge ${BOOKING_STYLES[b.status]}`}>{b.status}</span>
                  </td>
                  <td className="table-td text-right">
                    <select
                      className="input w-36 py-1.5 text-xs"
                      value={b.status}
                      onChange={(e) => change(b.id, e.target.value as HallBooking['status'])}
                    >
                      <option>Confirmed</option>
                      <option>Completed</option>
                      <option>Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                    No hall bookings recorded yet.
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

function MaintenanceTab({
  assets,
  logs,
  onLog,
  onAsset,
}: {
  assets: Asset[];
  logs: MaintenanceLog[];
  onLog: (m: MaintenanceLog) => void;
  onAsset: (a: Asset) => void;
}) {
  const assetName = useMemo(() => new Map(assets.map((a) => [a.id, a.name])), [assets]);
  const totalCost = logs.reduce((s, l) => s + Number(l.cost), 0);
  const needsAttention = assets.filter((a) => a.condition !== 'Good');
  const sortedLogs = [...logs].sort((a, b) => b.logged_at.localeCompare(a.logged_at));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Assets', value: String(assets.length), tone: 'text-slate-800', bar: 'bg-brand-700' },
          { label: 'Needs Attention', value: String(needsAttention.length), tone: 'text-amber-600', bar: 'bg-amber-500' },
          { label: 'Maintenance Spend', value: formatINR(totalCost), tone: 'text-slate-800', bar: 'bg-brand-700' },
          { label: 'Log Entries', value: String(logs.length), tone: 'text-slate-800', bar: 'bg-brand-700' },
        ].map(({ label, value, tone, bar }) => (
          <div key={label} className="card relative overflow-hidden p-5">
            <div className={`absolute inset-x-0 top-0 h-1 ${bar}`} />
            <div className="pt-1">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className={`mt-1.5 text-2xl font-bold ${tone}`}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="border-b border-ivory-200 px-5 py-4">
            <h3 className="font-semibold text-slate-800">Asset Register</h3>
          </div>
          <ul className="divide-y divide-ivory-200">
            {assets.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Wrench className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{a.name}</p>
                  <p className="text-xs text-slate-400">
                    {a.category}
                    {a.purchased_at ? ` • since ${formatDate(a.purchased_at)}` : ''}
                  </p>
                </div>
                <span className={`badge ${CONDITION_STYLES[a.condition]}`}>{a.condition}</span>
              </li>
            ))}
            {assets.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-slate-400">No assets registered yet.</li>
            )}
          </ul>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-ivory-200 px-5 py-4">
            <h3 className="font-semibold text-slate-800">Maintenance Log</h3>
          </div>
          <ul className="divide-y divide-ivory-200">
            {sortedLogs.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory-50">
                <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {assetName.get(l.asset_id) ?? 'Unknown asset'}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {l.description}
                    {l.vendor ? ` • ${l.vendor}` : ''} • {formatDate(l.logged_at)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-red-600">-{formatINR(l.cost)}</span>
              </li>
            ))}
            {sortedLogs.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-slate-400">No maintenance logged yet.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

function RentalsTab({
  rentals,
  onStatus,
  toast,
}: {
  rentals: Rental[];
  onStatus: (id: string, status: Rental['status']) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const occupied = rentals.filter((r) => r.status === 'Occupied');
  const monthlyIncome = occupied.reduce((s, r) => s + Number(r.monthly_rent), 0);

  async function toggle(r: Rental) {
    const next: Rental['status'] = r.status === 'Occupied' ? 'Vacant' : 'Occupied';
    onStatus(r.id, next);
    try {
      await updateRentalStatus(r.id, next);
      toast('success', `Shop marked ${next.toLowerCase()}.`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not update shop.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Shops</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-800">
            {occupied.length} <span className="text-base font-medium text-slate-400">of {rentals.length} occupied</span>
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Expected Monthly Rent</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald2-700">{formatINR(monthlyIncome)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Vacant Shops</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-600">
            {rentals.filter((r) => r.status === 'Vacant').length}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {rentals.map((r) => (
          <div key={r.id} className="card relative overflow-hidden p-5 transition-shadow hover:shadow-md">
            <div className={`absolute inset-x-0 top-0 h-1 ${r.status === 'Occupied' ? 'bg-brand-700' : 'bg-amber-400'}`} />
            <div className="pt-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-800">{r.shop_name}</p>
                <span
                  className={`badge ${
                    r.status === 'Occupied'
                      ? 'bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{r.tenant_name}</p>
              <p className="mt-3 text-lg font-bold text-slate-800">
                {formatINR(r.monthly_rent)}
                <span className="text-xs font-normal text-slate-400">/month</span>
              </p>
              <button
                onClick={() => toggle(r)}
                className="mt-3 w-full rounded-lg border border-ivory-200 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-ivory-100"
              >
                Mark {r.status === 'Occupied' ? 'Vacant' : 'Occupied'}
              </button>
            </div>
          </div>
        ))}
        {rentals.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-400 sm:col-span-2 xl:col-span-4">
            No rental shops recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}

function BookingForm({ onClose, onSaved }: { onClose: () => void; onSaved: (b: HallBooking) => void }) {
  const toast = useToast();
  const [eventName, setEventName] = useState('');
  const [bookedBy, setBookedBy] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!eventName.trim()) return toast('error', 'Event name is required.');
    if (!bookedBy.trim()) return toast('error', 'Booked-by name is required.');
    setSaving(true);
    try {
      const saved = await insertHallBooking({
        event_name: eventName.trim(), booked_by: bookedBy.trim(),
        booking_date: date, amount: Number(amount) || 0, status: 'Confirmed',
      });
      onSaved(saved);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="New Hall Booking">
      <div className="space-y-4">
        <div>
          <label className="label">Event Name *</label>
          <input className="input" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="e.g. Walima Reception" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Booked By *</label>
            <input className="input" value={bookedBy} onChange={(e) => setBookedBy(e.target.value)} placeholder="Family / committee name" />
          </div>
          <div>
            <label className="label">Date *</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Hall Charge (₹)</label>
            <input type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function MaintenanceLogForm({
  assets,
  onClose,
  onSaved,
}: {
  assets: Asset[];
  onClose: () => void;
  onSaved: (m: MaintenanceLog) => void;
}) {
  const toast = useToast();
  const [assetId, setAssetId] = useState(assets[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!assetId) return toast('error', 'Select an asset.');
    if (!description.trim()) return toast('error', 'Describe the work done.');
    const amt = Number(cost);
    if (!cost || Number.isNaN(amt) || amt < 0) return toast('error', 'Enter a valid cost.');
    setSaving(true);
    try {
      const saved = await insertMaintenanceLog({
        asset_id: assetId, description: description.trim(),
        cost: amt, vendor: vendor.trim() || null, logged_at: date,
      });
      onSaved(saved);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Log Maintenance">
      <div className="space-y-4">
        <div>
          <label className="label">Asset *</label>
          <select className="input" value={assetId} onChange={(e) => setAssetId(e.target.value)}>
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Work Description *</label>
          <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Gas refill and servicing" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Cost (₹) *</label>
            <input type="number" min="0" className="input" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label">Vendor</label>
            <input className="input" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="e.g. Coolfix Services" />
          </div>
          <div>
            <label className="label">Date *</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Save Log'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function AssetForm({ onClose, onSaved }: { onClose: () => void; onSaved: (a: Asset) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<(typeof ASSET_CATEGORIES)[number]>('Other');
  const [condition, setCondition] = useState<Asset['condition']>('Good');
  const [purchased, setPurchased] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) return toast('error', 'Asset name is required.');
    setSaving(true);
    try {
      const saved = await insertAsset({
        name: name.trim(), category, condition, purchased_at: purchased || null,
      });
      onSaved(saved);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Add Asset">
      <div className="space-y-4">
        <div>
          <label className="label">Asset Name *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. AC - Main Hall (2 Ton)" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Category *</label>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof ASSET_CATEGORIES)[number])}
            >
              {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Condition</label>
            <select className="input" value={condition} onChange={(e) => setCondition(e.target.value as Asset['condition'])}>
              <option>Good</option>
              <option>Needs Repair</option>
              <option>Out of Service</option>
            </select>
          </div>
          <div>
            <label className="label">Purchased On</label>
            <input type="date" className="input" value={purchased} onChange={(e) => setPurchased(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-ivory-200 pt-4">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Add Asset'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
