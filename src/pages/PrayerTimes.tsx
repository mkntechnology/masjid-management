import { useEffect, useMemo, useState } from 'react';
import {
  Moon, Sunrise, CalendarClock, Megaphone, Plus, Trash2, Save, CalendarDays,
  TriangleAlert as AlertTriangle, Loader as Loader2, Check, Pencil, X, Monitor,
} from 'lucide-react';
import { PageHeader } from '../components/ui';
import { useToast } from '../components/Toast';
import { getDisplaySettings, setDisplaySetting } from '../lib/displaySettings';
import {
  getMasjid, getPrayerTimes, getSpecialSchedules, getAnnouncements,
  updatePrayerTime, updateSpecialSchedule, insertSpecialSchedule, deleteSpecialSchedule,
  insertAnnouncement, updateAnnouncement, deleteAnnouncement, updateHijriOffset,
} from '../lib/dataService';
import { hijriDate, gregorianDate } from '../lib/format';
import { formatTime12 } from '../lib/prayer';
import {
  generateBulkRows, toISODate, useBulkSchedule, type BulkDay,
} from '../lib/bulkSchedule';
import type { PrayerTime, SpecialSchedule, Announcement } from '../lib/types';

type Tab = 'daily' | 'bulk' | 'ramadan' | 'eid' | 'ticker' | 'display';

const TABS: { key: Tab; label: string; icon: typeof Moon }[] = [
  { key: 'daily', label: 'Daily Schedule', icon: CalendarClock },
  { key: 'bulk', label: '30-Day Schedule', icon: CalendarDays },
  { key: 'ramadan', label: 'Ramadan (Sehri/Iftar)', icon: Moon },
  { key: 'eid', label: 'Eid Prayers', icon: Sunrise },
  { key: 'ticker', label: 'TV Ticker Announcements', icon: Megaphone },
  { key: 'display', label: 'Display Settings', icon: Monitor },
];

export default function PrayerTimes() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('daily');
  const [prayerTimes, setPrayerTimes] = useState<PrayerTime[] | null>(null);
  const [schedules, setSchedules] = useState<SpecialSchedule[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [masjid, setMasjid] = useState<{ name: string; hijri_offset: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getPrayerTimes(), getSpecialSchedules(), getAnnouncements(), getMasjid()])
      .then(([pt, ss, ann, m]) => {
        setPrayerTimes(pt);
        setSchedules(ss);
        setAnnouncements(ann);
        setMasjid({ name: m.name, hijri_offset: m.hijri_offset ?? 0 });
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <p className="font-semibold text-slate-700">Could not load prayer data</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
      </div>
    );
  }
  if (!prayerTimes || !masjid) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  const waqts = prayerTimes.filter((p) => p.kind === 'waqt').sort((a, b) => a.sort - b.sort);
  const extras = prayerTimes.filter((p) => p.kind !== 'waqt').sort((a, b) => a.sort - b.sort);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prayer Times Manager"
        subtitle="Daily waqt timings, Ramadan and Eid schedules, and TV ticker messages."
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

      {tab === 'daily' && (
        <DailyTab
          waqts={waqts}
          extras={extras}
          hijriOffset={masjid.hijri_offset}
          onSaved={(p) =>
            setPrayerTimes((prev) => (prev ? prev.map((x) => (x.id === p.id ? p : x)) : prev))
          }
          onOffsetSaved={(off) => setMasjid({ ...masjid, hijri_offset: off })}
          toast={toast}
        />
      )}
      {tab === 'bulk' && (
        <BulkScheduleTab
          waqts={waqts}
          jumah={prayerTimes.find((p) => p.kind === 'jumah')}
          sunrise={prayerTimes.find((p) => p.kind === 'sunrise')}
          toast={toast}
        />
      )}
      {tab === 'ramadan' && (
        <ScheduleTab
          kind="Ramadan"
          rows={schedules.filter((s) => s.kind === 'Ramadan').sort((a, b) => a.sort - b.sort)}
          onChange={setSchedules}
          toast={toast}
        />
      )}
      {tab === 'eid' && (
        <ScheduleTab
          kind="Eid"
          rows={schedules.filter((s) => s.kind === 'Eid').sort((a, b) => a.sort - b.sort)}
          onChange={setSchedules}
          toast={toast}
        />
      )}
      {tab === 'ticker' && (
        <TickerTab rows={announcements} onChange={setAnnouncements} toast={toast} />
      )}
      {tab === 'display' && <DisplayTab toast={toast} />}
    </div>
  );
}

// ---------- Daily schedule ----------

function DailyTab({
  waqts,
  extras,
  hijriOffset,
  onSaved,
  onOffsetSaved,
  toast,
}: {
  waqts: PrayerTime[];
  extras: PrayerTime[];
  hijriOffset: number;
  onSaved: (p: PrayerTime) => void;
  onOffsetSaved: (off: number) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, { adhan: string; iqamah: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [offsetDraft, setOffsetDraft] = useState(String(hijriOffset));
  const [offsetSaving, setOffsetSaving] = useState(false);

  const draftFor = (p: PrayerTime) =>
    drafts[p.id] ?? { adhan: p.adhan, iqamah: p.iqamah ?? '' };

  function setDraft(p: PrayerTime, patch: Partial<{ adhan: string; iqamah: string }>) {
    setDrafts((prev) => ({ ...prev, [p.id]: { ...draftFor(p), ...patch } }));
  }

  async function save(p: PrayerTime) {
    const d = draftFor(p);
    setSavingId(p.id);
    try {
      await updatePrayerTime({ ...p, adhan: d.adhan, iqamah: d.iqamah || null });
      onSaved({ ...p, adhan: d.adhan, iqamah: d.iqamah || null });
      toast('success', `${p.prayer} timings updated.`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not save timings.');
    } finally {
      setSavingId(null);
    }
  }

  async function saveOffset() {
    const off = Number(offsetDraft);
    if (Number.isNaN(off) || off < -2 || off > 2) {
      toast('error', 'Hijri offset must be between -2 and +2 days.');
      return;
    }
    setOffsetSaving(true);
    try {
      await updateHijriOffset(off);
      onOffsetSaved(off);
      toast('success', 'Hijri date offset updated.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not save offset.');
    } finally {
      setOffsetSaving(false);
    }
  }

  const now = new Date();

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-800">Today's Preview</h3>
            <p className="mt-0.5 text-sm text-slate-500">{gregorianDate(now)}</p>
            <p className="text-sm font-medium text-brand-700">
              {hijriDate(now, hijriOffset)}
            </p>
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="label">Hijri Date Offset (days)</label>
              <select
                className="input sm:w-36"
                value={offsetDraft}
                onChange={(e) => setOffsetDraft(e.target.value)}
              >
                {[-2, -1, 0, 1, 2].map((o) => (
                  <option key={o} value={o}>{o > 0 ? `+${o}` : o}</option>
                ))}
              </select>
            </div>
            <button
              className="btn-secondary"
              onClick={saveOffset}
              disabled={offsetSaving || Number(offsetDraft) === hijriOffset}
            >
              <Save className="h-4 w-4" /> {offsetSaving ? 'Saving...' : 'Apply'}
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Daily Waqt Timings</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Prayer</th>
                <th className="table-th">Adhan</th>
                <th className="table-th">Iqamah</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {waqts.map((p) => {
                const d = draftFor(p);
                const dirty = d.adhan !== p.adhan || (d.iqamah || '') !== (p.iqamah ?? '');
                return (
                  <tr key={p.id} className="hover:bg-ivory-50">
                    <td className="table-td font-semibold text-slate-800">{p.prayer}</td>
                    <td className="table-td">
                      <input
                        type="time"
                        className="input sm:w-40"
                        value={d.adhan}
                        onChange={(e) => setDraft(p, { adhan: e.target.value })}
                      />
                    </td>
                    <td className="table-td">
                      <input
                        type="time"
                        className="input sm:w-40"
                        value={d.iqamah}
                        onChange={(e) => setDraft(p, { iqamah: e.target.value })}
                      />
                    </td>
                    <td className="table-td text-right">
                      <button
                        className={`btn-secondary !py-1.5 text-xs ${dirty ? '!bg-brand-700 !text-white !border-brand-700' : ''}`}
                        onClick={() => dirty && save(p)}
                        disabled={savingId === p.id || !dirty}
                      >
                        {savingId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : dirty ? <Save className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                        {dirty ? 'Save' : 'Saved'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Sunrise & Jumu'ah</h3>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          {extras.map((p) => {
            const d = draftFor(p);
            const dirty = d.adhan !== p.adhan || (d.iqamah || '') !== (p.iqamah ?? '');
            return (
              <div key={p.id} className="rounded-xl border border-ivory-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-semibold text-slate-800">{p.prayer}</p>
                  <button
                    className={`btn-secondary !py-1.5 text-xs ${dirty ? '!bg-brand-700 !text-white !border-brand-700' : ''}`}
                    onClick={() => dirty && save(p)}
                    disabled={savingId === p.id || !dirty}
                  >
                    {dirty ? <Save className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    {dirty ? 'Save' : 'Saved'}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">{p.kind === 'sunrise' ? 'Sunrise Time' : 'Adhan'}</label>
                    <input
                      type="time"
                      className="input"
                      value={d.adhan}
                      onChange={(e) => setDraft(p, { adhan: e.target.value })}
                    />
                  </div>
                  {p.kind === 'jumah' && (
                    <div>
                      <label className="label">Khutbah / Jamath</label>
                      <input
                        type="time"
                        className="input"
                        value={d.iqamah}
                        onChange={(e) => setDraft(p, { iqamah: e.target.value })}
                      />
                    </div>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Current: {formatTime12(d.adhan)}{p.kind === 'jumah' && d.iqamah ? ` / ${formatTime12(d.iqamah)}` : ''}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- 30-Day bulk schedule ----------

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MIDDAY_FIELDS: { key: 'dhuhr' | 'jumah'; sub: [string, string] }[] = [
  { key: 'dhuhr', sub: ['Adhan', 'Iqamah'] },
  { key: 'jumah', sub: ['Adhan', 'Khutbah'] },
];

function BulkScheduleTab({
  waqts,
  jumah,
  sunrise,
  toast,
}: {
  waqts: PrayerTime[];
  jumah: PrayerTime | undefined;
  sunrise: PrayerTime | undefined;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const saved = useBulkSchedule();
  const [startDate, setStartDate] = useState(toISODate(new Date()));
  const [numDays, setNumDays] = useState(30);
  const [rows, setRows] = useState<BulkDay[]>(() =>
    generateBulkRows(toISODate(new Date()), 30, waqts, jumah, sunrise),
  );
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draft, setDraft] = useState<BulkDay | null>(null);

  function regenerate(start: string, count: number) {
    setRows(generateBulkRows(start, count, waqts, jumah, sunrise));
  }

  function startEdit(day: BulkDay) {
    setEditingDate(day.date);
    setDraft({ ...day });
  }

  function saveEdit() {
    if (!draft) return;
    setRows((prev) => prev.map((d) => (d.date === editingDate ? draft : d)));
    setEditingDate(null);
    setDraft(null);
  }

  function saveSchedule() {
    saved.save(rows);
    toast('success', `Saved ${rows.length}-day schedule. Home Page and TV Display now follow it.`);
  }

  function clearSchedule() {
    saved.clear();
    toast('info', 'Saved schedule cleared. Daily Schedule timings are used again.');
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label className="label">Start Date</label>
              <input
                type="date"
                className="input sm:w-44"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (e.target.value) regenerate(e.target.value, numDays);
                }}
              />
            </div>
            <div>
              <label className="label">Number of Days (max 30)</label>
              <select
                className="input sm:w-36"
                value={numDays}
                onChange={(e) => {
                  const n = Math.min(30, Math.max(1, Number(e.target.value)));
                  setNumDays(n);
                  regenerate(startDate, n);
                }}
              >
                {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n} day{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={clearSchedule} disabled={saved.days.length === 0}>
              <Trash2 className="h-4 w-4" /> Clear Saved
            </button>
            <button className="btn-primary" onClick={saveSchedule}>
              <Save className="h-4 w-4" /> Save 30-Day Schedule
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Timings come from your Daily Schedule. Fridays automatically use the Jumu'ah timings
          (Adhan &amp; Khutbah/Jamath) instead of Dhuhr. Currently saved: {saved.days.length} day{saved.days.length === 1 ? '' : 's'}.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Schedule Preview</h3>
          <p className="text-xs text-slate-400">Edit any date's timings before saving, if needed.</p>
        </div>
        <div className="max-h-[32rem] overflow-y-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-ivory-50 shadow-[0_1px_0_0_#e7e5e4]">
              <tr>
                <th className="table-th">Date</th>
                <th className="table-th">Day</th>
                <th className="table-th">Fajr</th>
                <th className="table-th">Dhuhr / Jumu'ah</th>
                <th className="table-th">Asr</th>
                <th className="table-th">Maghrib</th>
                <th className="table-th">Isha</th>
                <th className="table-th">Sunrise</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {rows.map((day) => {
                const date = new Date(day.date + 'T00:00:00');
                const isFriday = date.getDay() === 5;
                if (editingDate === day.date && draft) {
                  const timeField = (
                    value: string,
                    onChange: (v: string) => void,
                  ) => (
                    <input
                      type="time"
                      className="input w-24 px-2"
                      value={value}
                      onChange={(e) => onChange(e.target.value)}
                    />
                  );
                  return (
                    <tr key={day.date} className="bg-brand-50/50">
                      <td className="table-td whitespace-nowrap font-mono text-xs">{day.date}</td>
                      <td className="table-td">{DAY_LABELS[date.getDay()]}</td>
                      <td className="table-td">
                        {timeField(draft.fajr.adhan, (v) => setDraft({ ...draft, fajr: { ...draft.fajr, adhan: v } }))}
                      </td>
                      {MIDDAY_FIELDS.filter((f) => f.key === (isFriday ? 'jumah' : 'dhuhr')).map(({ key, sub }) => (
                        <td key={key} className="table-td">
                          <div className="flex items-center gap-1">
                            {timeField(draft[key].adhan, (v) => setDraft({ ...draft, [key]: { ...draft[key], adhan: v } }))}
                            {timeField(draft[key].iqamah, (v) => setDraft({ ...draft, [key]: { ...draft[key], iqamah: v } }))}
                          </div>
                          <p className="mt-0.5 text-[10px] text-slate-400">{sub[0]} / {sub[1]}</p>
                        </td>
                      ))}
                      <td className="table-td">
                        {timeField(draft.asr.adhan, (v) => setDraft({ ...draft, asr: { ...draft.asr, adhan: v } }))}
                      </td>
                      <td className="table-td">
                        {timeField(draft.maghrib.adhan, (v) => setDraft({ ...draft, maghrib: { ...draft.maghrib, adhan: v } }))}
                      </td>
                      <td className="table-td">
                        {timeField(draft.isha.adhan, (v) => setDraft({ ...draft, isha: { ...draft.isha, adhan: v } }))}
                      </td>
                      <td className="table-td">
                        {timeField(draft.sunrise, (v) => setDraft({ ...draft, sunrise: v }))}
                      </td>
                      <td className="table-td text-right">
                        <div className="flex justify-end gap-1">
                          <button className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" title="Save" onClick={saveEdit}>
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            title="Cancel"
                            onClick={() => { setEditingDate(null); setDraft(null); }}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={day.date} className={`hover:bg-ivory-50 ${isFriday ? 'bg-brand-50/40' : ''}`}>
                    <td className="table-td whitespace-nowrap font-mono text-xs">{day.date}</td>
                    <td className="table-td">{DAY_LABELS[date.getDay()]}</td>
                    <td className="table-td whitespace-nowrap">{formatTime12(day.fajr.iqamah || day.fajr.adhan)}</td>
                    <td className="table-td whitespace-nowrap">
                      {isFriday ? (
                        <span className="badge bg-brand-700 text-white">
                          Jumu'ah {formatTime12(day.jumah.adhan)} / {formatTime12(day.jumah.iqamah)}
                        </span>
                      ) : (
                        <>{formatTime12(day.dhuhr.adhan)} / {formatTime12(day.dhuhr.iqamah)}</>
                      )}
                    </td>
                    <td className="table-td whitespace-nowrap">{formatTime12(day.asr.adhan)}</td>
                    <td className="table-td whitespace-nowrap">{formatTime12(day.maghrib.adhan)}</td>
                    <td className="table-td whitespace-nowrap">{formatTime12(day.isha.adhan)}</td>
                    <td className="table-td whitespace-nowrap">{formatTime12(day.sunrise)}</td>
                    <td className="table-td text-right">
                      <button
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                        title="Edit this date"
                        onClick={() => startEdit(day)}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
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

// ---------- Ramadan / Eid schedules ----------

function ScheduleTab({
  kind,
  rows,
  onChange,
  toast,
}: {
  kind: 'Ramadan' | 'Eid';
  rows: SpecialSchedule[];
  onChange: (updater: (prev: SpecialSchedule[]) => SpecialSchedule[]) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ label: string; time_value: string }>({ label: '', time_value: '' });
  const [newRow, setNewRow] = useState({ label: '', time_value: '' });
  const [saving, setSaving] = useState(false);

  function startEdit(s: SpecialSchedule) {
    setEditingId(s.id);
    setDraft({ label: s.label, time_value: s.time_value });
  }

  async function saveEdit(s: SpecialSchedule) {
    if (!draft.label.trim() || !draft.time_value.trim()) {
      toast('error', 'Label and time are required.');
      return;
    }
    setSaving(true);
    try {
      const updated = { ...s, label: draft.label.trim(), time_value: draft.time_value };
      await updateSpecialSchedule(updated);
      onChange((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
      toast('success', `${kind} schedule updated.`);
      setEditingId(null);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  async function addRow() {
    if (!newRow.label.trim() || !newRow.time_value.trim()) {
      toast('error', 'Enter a label and time.');
      return;
    }
    setSaving(true);
    try {
      const maxSort = rows.reduce((m, r) => Math.max(m, r.sort), 0);
      const created = await insertSpecialSchedule({
        kind, label: newRow.label.trim(), time_value: newRow.time_value, sort: maxSort + 1,
      });
      onChange((prev) => [...prev, created]);
      setNewRow({ label: '', time_value: '' });
      toast('success', 'Schedule entry added.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not add entry.');
    } finally {
      setSaving(false);
    }
  }

  async function removeRow(s: SpecialSchedule) {
    try {
      await deleteSpecialSchedule(s.id);
      onChange((prev) => prev.filter((x) => x.id !== s.id));
      toast('success', 'Schedule entry removed.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not remove entry.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">
            {kind === 'Ramadan' ? 'Ramadan Schedule (Sehri / Iftar / Taraweeh)' : 'Eid Prayer Schedule'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ivory-50">
              <tr>
                <th className="table-th">Label</th>
                <th className="table-th">Time</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {rows.map((s) =>
                editingId === s.id ? (
                  <tr key={s.id} className="bg-brand-50/50">
                    <td className="table-td">
                      <input
                        className="input"
                        value={draft.label}
                        onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                      />
                    </td>
                    <td className="table-td">
                      <input
                        type="time"
                        className="input sm:w-36"
                        value={draft.time_value}
                        onChange={(e) => setDraft({ ...draft, time_value: e.target.value })}
                      />
                    </td>
                    <td className="table-td text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"
                          title="Save"
                          disabled={saving}
                          onClick={() => saveEdit(s)}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                          title="Cancel"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={s.id} className="hover:bg-ivory-50">
                    <td className="table-td font-medium text-slate-800">{s.label}</td>
                    <td className="table-td text-slate-600">{s.time_value}</td>
                    <td className="table-td text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          title="Edit"
                          onClick={() => startEdit(s)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                          onClick={() => removeRow(s)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ),
              )}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-sm text-slate-400">
                    No {kind} schedule entries yet.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t border-ivory-200 bg-ivory-50/60">
              <tr>
                <td className="px-4 py-3">
                  <input
                    className="input"
                    placeholder="New entry label (e.g. Iftar)"
                    value={newRow.label}
                    onChange={(e) => setNewRow({ ...newRow, label: e.target.value })}
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="time"
                    className="input sm:w-36"
                    value={newRow.time_value}
                    onChange={(e) => setNewRow({ ...newRow, time_value: e.target.value })}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="btn-primary !py-1.5 text-xs" onClick={addRow} disabled={saving}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- Home page display settings ----------

function DisplayTab({ toast }: { toast: (kind: 'success' | 'error' | 'info', msg: string) => void }) {
  const [settings, setSettings] = useState(getDisplaySettings);

  function toggle(key: 'showRamadan' | 'showEid') {
    setSettings(setDisplaySetting(key, !settings[key]));
    toast(
      'success',
      settings[key]
        ? 'Section hidden from the Home Page.'
        : 'Section is now shown on the Home Page.',
    );
  }

  const items: { key: 'showRamadan' | 'showEid'; title: string; description: string }[] = [
    {
      key: 'showRamadan',
      title: 'Show Ramadan Schedule on Home Page',
      description: 'Displays the Ramadan (Sehri/Iftar) schedule on the public TV Display.',
    },
    {
      key: 'showEid',
      title: 'Show Eid Schedule on Home Page',
      description: 'Displays the Eid prayer schedule on the public TV Display.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Home Page Sections</h3>
          <p className="text-xs text-slate-400">
            Choose which special schedule sections appear on the public Home Page / TV Display.
          </p>
        </div>
        <ul className="divide-y divide-ivory-200">
          {items.map(({ key, title, description }) => (
            <li key={key} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">{title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{description}</p>
              </div>
              <button
                onClick={() => toggle(key)}
                title={settings[key] ? 'Shown — click to hide' : 'Hidden — click to show'}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  settings[key] ? 'bg-brand-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings[key] ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------- Ticker announcements ----------

function TickerTab({
  rows,
  onChange,
  toast,
}: {
  rows: Announcement[];
  onChange: (updater: (prev: Announcement[]) => Announcement[]) => void;
  toast: (kind: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [newText, setNewText] = useState('');
  const [saving, setSaving] = useState(false);

  async function addRow() {
    if (!newText.trim()) {
      toast('error', 'Enter an announcement message.');
      return;
    }
    setSaving(true);
    try {
      const created = await insertAnnouncement({ text: newText.trim(), active: true });
      onChange((prev) => [...prev, created]);
      setNewText('');
      toast('success', 'Announcement added to the TV ticker.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not add announcement.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(a: Announcement) {
    const updated = { ...a, active: !a.active };
    onChange((prev) => prev.map((x) => (x.id === a.id ? updated : x)));
    try {
      await updateAnnouncement(updated);
    } catch (e) {
      onChange((prev) => prev.map((x) => (x.id === a.id ? a : x)));
      toast('error', e instanceof Error ? e.message : 'Could not update announcement.');
    }
  }

  async function removeRow(a: Announcement) {
    try {
      await deleteAnnouncement(a.id);
      onChange((prev) => prev.filter((x) => x.id !== a.id));
      toast('success', 'Announcement removed.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not remove announcement.');
    }
  }

  async function saveEdit(a: Announcement) {
    if (!draftText.trim()) {
      toast('error', 'Message cannot be empty.');
      return;
    }
    const updated = { ...a, text: draftText.trim() };
    onChange((prev) => prev.map((x) => (x.id === a.id ? updated : x)));
    setEditingId(null);
    try {
      await updateAnnouncement(updated);
      toast('success', 'Announcement updated.');
    } catch (e) {
      onChange((prev) => prev.map((x) => (x.id === a.id ? a : x)));
      toast('error', e instanceof Error ? e.message : 'Could not save.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-4">
          <div>
            <h3 className="font-semibold text-slate-800">TV Ticker Announcements</h3>
            <p className="text-xs text-slate-400">These messages scroll along the bottom of the TV Display.</p>
          </div>
          <span className="badge bg-emerald2-50 text-emerald2-700 ring-1 ring-emerald2-100">
            {rows.filter((r) => r.active).length} active
          </span>
        </div>
        <ul className="divide-y divide-ivory-200">
          {rows.map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-3 hover:bg-ivory-50">
              <button
                onClick={() => toggleActive(a)}
                title={a.active ? 'Shown on TV — click to hide' : 'Hidden from TV — click to show'}
                className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  a.active ? 'bg-brand-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    a.active ? 'translate-x-4' : ''
                  }`}
                />
              </button>
              {editingId === a.id ? (
                <>
                  <input
                    className="input flex-1"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit(a)}
                  />
                  <button
                    className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"
                    title="Save"
                    onClick={() => saveEdit(a)}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                    title="Cancel"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <p className={`flex-1 text-sm ${a.active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                    {a.text}
                  </p>
                  <button
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-700"
                    title="Edit"
                    onClick={() => {
                      setEditingId(a.id);
                      setDraftText(a.text);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                    onClick={() => removeRow(a)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          ))}
          {rows.length === 0 && (
            <li className="px-4 py-12 text-center text-sm text-slate-400">No announcements yet.</li>
          )}
        </ul>
        <div className="flex gap-2 border-t border-ivory-200 bg-ivory-50/60 p-4">
          <input
            className="input flex-1"
            placeholder="New announcement for the TV ticker..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addRow()}
          />
          <button className="btn-primary" onClick={addRow} disabled={saving}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
