import { useEffect, useMemo, useState } from 'react';
import {
  MoonStar, Sun, Moon, Wifi, WifiOff, Loader as Loader2, Sunrise, LogIn,
} from 'lucide-react';
import { getDisplaySettings } from '../lib/displaySettings';
import { useLocation } from 'wouter';
import { getPrayerTimes, getAnnouncements, getMasjid, getSpecialSchedules } from '../lib/dataService';
import { hijriDate, gregorianDate } from '../lib/format';
import { nextPrayerEvent, nextWaqt, formatTime12, countdownParts } from '../lib/prayer';
import { applyBulkDay, readBulkSchedule, toISODate } from '../lib/bulkSchedule';
import type { PrayerTime, SpecialSchedule, Announcement } from '../lib/types';

export default function TvDisplay() {
  const [dark, setDark] = useState(false);
  const [displaySettings] = useState(getDisplaySettings);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTime[] | null>(null);
  const [schedules, setSchedules] = useState<SpecialSchedule[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [masjid, setMasjid] = useState<{ name: string; hijri_offset: number } | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    Promise.all([getPrayerTimes(), getAnnouncements(), getMasjid(), getSpecialSchedules()])
      .then(([pt, ann, m, ss]) => {
        setPrayerTimes(pt);
        setAnnouncements(ann);
        setMasjid({ name: m.name, hijri_offset: m.hijri_offset ?? 0 });
        setSchedules(ss);
      })
      .catch(() => setOffline(true));
  }, []);

  if (!prayerTimes || !masjid) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        {offline ? (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <WifiOff className="h-10 w-10" />
            <p className="text-lg">Could not load display data.</p>
          </div>
        ) : (
          <Loader2 className="h-10 w-10 animate-spin text-brand-400" />
        )}
      </div>
    );
  }

  return (
    <TvScreen
      dark={dark}
      onToggleTheme={() => setDark((d) => !d)}
      showRamadan={displaySettings.showRamadan}
      showEid={displaySettings.showEid}
      masjidName={masjid.name}
      hijriOffset={masjid.hijri_offset}
      prayerTimes={prayerTimes}
      schedules={schedules}
      announcements={announcements.filter((a) => a.active)}
    />
  );
}

function TvScreen({
  dark,
  onToggleTheme,
  showRamadan,
  showEid,
  masjidName,
  hijriOffset,
  prayerTimes,
  schedules,
  announcements,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  showRamadan: boolean;
  showEid: boolean;
  masjidName: string;
  hijriOffset: number;
  prayerTimes: PrayerTime[];
  schedules: SpecialSchedule[];
  announcements: Announcement[];
}) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const [, navigate] = useLocation();

  // Override today's timings with the admin's saved 30-day schedule (if one exists for today).
  const effectiveTimes = useMemo(() => {
    const days = readBulkSchedule();
    return days.length ? applyBulkDay(prayerTimes, now, days) : prayerTimes;
    // Recompute when the calendar day changes, not every second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prayerTimes, toISODate(now)]);

  const waqts = useMemo(
    () => effectiveTimes.filter((p) => p.kind === 'waqt').sort((a, b) => a.sort - b.sort),
    [effectiveTimes],
  );
  const jumah = effectiveTimes.find((p) => p.kind === 'jumah' || p.prayer === "Jumu'ah");
  const sunrise = effectiveTimes.find((p) => p.kind === 'sunrise');

  const next = useMemo(() => nextPrayerEvent(effectiveTimes, now), [effectiveTimes, now]);
  const nextWaqtName = useMemo(() => nextWaqt(effectiveTimes, now), [effectiveTimes, now]);
  const cd = next ? countdownParts(next.secondsLeft) : null;

  const activeNextName = nextWaqtName;
  const isDark = dark;
  const bg = isDark ? 'bg-slate-950' : 'bg-[#f4f7f6]';
  const cardBg = isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200';
  const textMain = isDark ? 'text-white' : 'text-slate-900';
  const textSub = isDark ? 'text-slate-400' : 'text-slate-500';

  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const ramadan = schedules.filter((s) => s.kind === 'Ramadan').sort((a, b) => a.sort - b.sort);
  const eid = schedules.filter((s) => s.kind === 'Eid').sort((a, b) => a.sort - b.sort);

  return (
    <div className={`flex h-screen flex-col overflow-hidden transition-colors ${bg}`}>
      {/* top bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-700 shadow-lg sm:h-14 sm:w-14`}>
            <MoonStar className="h-6 w-6 text-white sm:h-8 sm:w-8" />
          </div>
          <div className="flex h-full items-center">
            <h1 className={`truncate font-display text-2xl font-bold sm:text-4xl ${textMain}`}>{masjidName}</h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            onClick={onToggleTheme}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors sm:px-4 sm:py-2.5 ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-300 text-slate-600 hover:bg-white'
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-2 rounded-xl bg-brand-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-800 sm:px-4 sm:py-2.5"
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">Login</span>
          </button>
        </div>
      </div>

      {/* main content: stacked + scrollable on small screens, side-by-side on large */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[30px] pt-4 sm:px-8 sm:pt-6">
        <div className="flex flex-col gap-4 lg:h-full lg:flex-row lg:gap-6">
          {/* left: clock + countdown */}
          <div className="flex w-full shrink-0 flex-col gap-4 lg:w-[30%] lg:min-w-0 lg:gap-6">
          <div className={`flex flex-col items-center justify-center rounded-3xl border p-8 shadow-sm ${cardBg}`}>
            <div className={`flex items-baseline font-display font-bold tabular-nums ${textMain}`}>
              <span className="text-6xl leading-none tracking-tight sm:text-[5.5rem] lg:text-[6.5rem]">{clock}</span>
              <span className={`ml-2 text-2xl sm:text-3xl ${textSub}`}>{seconds}</span>
            </div>
            <p className={`mt-4 text-center text-base ${textSub}`}>{gregorianDate(now)}</p>
            <p className="mt-1 text-center text-lg font-semibold text-brand-600 dark:text-brand-400">
              {hijriDate(now, hijriOffset)}
            </p>
          </div>

          {next && cd && (
            <div className="flex flex-col items-center justify-center rounded-3xl border bg-brand-700 p-8 text-white shadow-lg">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                Next {next.kind}
              </p>
              <p className="mt-2 font-display text-4xl font-bold">{next.prayer}</p>
              <p className="mt-1 text-xl text-white/80">{formatTime12(next.time)}</p>
              <div className="mt-5 flex items-center gap-2 tabular-nums">
                {[
                  { v: cd.h, l: 'HRS' },
                  { v: cd.m, l: 'MIN' },
                  { v: cd.s, l: 'SEC' },
                ].map(({ v, l }, i) => (
                  <div key={l} className="flex items-center gap-2">
                    {i > 0 && <span className="text-2xl text-white/50">:</span>}
                    <div className="flex flex-col items-center">
                      <span className="rounded-xl bg-white/10 px-4 py-2 font-display text-3xl font-bold">
                        {v}
                      </span>
                      <span className="mt-1 text-[10px] font-semibold tracking-widest text-white/60">{l}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* right: prayer grid */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-6">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
            {waqts.map((p) => {
              const isNext = activeNextName === p.prayer;
              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all ${
                    isNext
                      ? 'border-brand-600 bg-brand-700 text-white shadow-lg'
                      : `${cardBg} ${textMain}`
                  }`}
                >
                  {isNext && (
                    <span className="absolute right-3 top-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                      Next
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    {p.prayer === 'Fajr' && <Moon className={`h-5 w-5 ${isNext ? 'text-white' : 'text-brand-600'}`} />}
                    {p.prayer === 'Maghrib' && <Sunrise className={`h-5 w-5 ${isNext ? 'text-white' : 'text-amber-500'}`} />}
                    <p className={`text-lg font-bold ${isNext ? 'text-white' : ''}`}>{p.prayer}</p>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium uppercase tracking-wide ${isNext ? 'text-white/70' : textSub}`}>
                        Adhan
                      </span>
                      <span className={`text-lg font-semibold ${isNext ? 'text-white' : ''}`}>
                        {formatTime12(p.adhan)}
                      </span>
                    </div>
                    <div className={`flex items-center justify-between border-t pt-2 ${isNext ? 'border-white/20' : 'border-ivory-200'}`}>
                      <span className={`text-xs font-medium uppercase tracking-wide ${isNext ? 'text-white/70' : textSub}`}>
                        Iqamah
                      </span>
                      <span className={`text-2xl font-bold ${isNext ? 'text-white' : 'text-brand-600'}`}>
                        {formatTime12(p.iqamah)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {sunrise && (
              <div className={`flex flex-col justify-between rounded-2xl border p-5 ${cardBg}`}>
                <div className="flex items-center gap-2">
                  <Sun className="h-5 w-5 text-amber-500" />
                  <p className={`text-lg font-bold ${textMain}`}>Sunrise</p>
                </div>
                <p className={`mt-4 text-2xl font-bold ${textMain}`}>{formatTime12(sunrise.adhan)}</p>
                <p className={`mt-2 text-xs ${textSub}`}>End of Fajr window</p>
              </div>
            )}
            {jumah && now.getDay() !== 5 && (
              <div className={`flex flex-col justify-between rounded-2xl border p-5 ${cardBg}`}>
                <div className="flex items-center gap-2">
                  <MoonStar className="h-5 w-5 text-brand-600" />
                  <p className={`text-lg font-bold ${textMain}`}>Jumu'ah</p>
                </div>
                <p className={`mt-4 text-2xl font-bold ${textMain}`}>{formatTime12(jumah.iqamah ?? jumah.adhan)}</p>
                <p className={`mt-2 text-xs ${textSub}`}>Friday Jamath</p>
              </div>
            )}
          </div>

          {(showRamadan || showEid) && ramadan.length + eid.length > 0 && (
            <div className={`flex flex-col gap-4 rounded-2xl border p-4 md:flex-row md:overflow-x-auto lg:shrink-0 ${cardBg}`}>
              {showRamadan && ramadan.length > 0 && (
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Ramadan</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5">
                    {ramadan.map((s) => (
                      <span key={s.id} className={`text-sm ${textSub}`}>
                        {s.label} <span className={`font-semibold ${textMain}`}>{s.time_value}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {showEid && eid.length > 0 && (
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Eid</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5">
                    {eid.map((s) => (
                      <span key={s.id} className={`text-sm ${textSub}`}>
                        {s.label} <span className={`font-semibold ${textMain}`}>{s.time_value}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>

      {/* bottom ticker */}
      <div className="relative flex h-14 shrink-0 items-center overflow-hidden bg-brand-800 text-white sm:h-16">
        <div className="z-10 hidden h-full shrink-0 items-center bg-brand-950 px-6 sm:flex">
          <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
            <Wifi className="h-4 w-4" /> Announcements
          </span>
        </div>
        <div className="relative flex-1 overflow-hidden">
          {announcements.length > 0 ? (
            <div className="animate-ticker whitespace-nowrap px-4 text-base font-medium sm:px-6 sm:text-lg">
              {announcements.map((a) => (
                <span key={a.id} className="mr-12">
                  <span className="mr-3 text-white/50">◆</span>
                  {a.text}
                </span>
              ))}
            </div>
          ) : (
            <span className={`px-6 text-sm ${textSub}`}>No announcements</span>
          )}
        </div>
      </div>
    </div>
  );
}
