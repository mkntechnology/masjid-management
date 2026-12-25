import { useCallback, useState } from 'react';
import type { PrayerTime } from './types';

export interface BulkPrayerTimes {
  adhan: string;
  iqamah: string;
}

// One generated day: midday slot is Dhuhr except on Friday (Jumu'ah).
export interface BulkDay {
  date: string; // YYYY-MM-DD
  fajr: BulkPrayerTimes;
  dhuhr: BulkPrayerTimes;
  jumah: BulkPrayerTimes;
  asr: BulkPrayerTimes;
  maghrib: BulkPrayerTimes;
  isha: BulkPrayerTimes;
  sunrise: string;
}

const KEY = 'prayer-30-day-schedule';

function read(): BulkDay[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is BulkDay => !!d && typeof d === 'object' && typeof (d as BulkDay).date === 'string',
    );
  } catch {
    return [];
  }
}

function write(days: BulkDay[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(days));
  } catch {
    // storage unavailable: caller keeps in-memory state
  }
}

export function useBulkSchedule() {
  const [days, setDays] = useState<BulkDay[]>(read);

  const save = useCallback((next: BulkDay[]) => {
    setDays(next);
    write(next);
  }, []);

  const clear = useCallback(() => {
    setDays([]);
    write([]);
  }, []);

  return { days, save, clear };
}

export function readBulkSchedule(): BulkDay[] {
  return read();
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function generateBulkRows(
  startDate: string,
  numDays: number,
  waqts: PrayerTime[],
  jumah: PrayerTime | undefined,
  sunrise: PrayerTime | undefined,
): BulkDay[] {
  const waqt = (name: string): BulkPrayerTimes => {
    const p = waqts.find((w) => w.prayer === name);
    return { adhan: p?.adhan ?? '', iqamah: p?.iqamah ?? '' };
  };

  const start = new Date(startDate + 'T00:00:00');
  const rows: BulkDay[] = [];
  for (let i = 0; i < numDays; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    rows.push({
      date: toISODate(d),
      fajr: waqt('Fajr'),
      dhuhr: waqt('Dhuhr'),
      jumah: { adhan: jumah?.adhan ?? '', iqamah: jumah?.iqamah ?? '' },
      asr: waqt('Asr'),
      maghrib: waqt('Maghrib'),
      isha: waqt('Isha'),
      sunrise: sunrise?.adhan ?? '',
    });
  }
  return rows;
}

// Overlay today's generated schedule onto the base prayer-time list.
// On Friday, Dhuhr is replaced by Jumu'ah (Adhan & Khutbah/Jamath).
export function applyBulkDay(times: PrayerTime[], now: Date, days: BulkDay[]): PrayerTime[] {
  const day = days.find((d) => d.date === toISODate(now));
  if (!day) return times;
  const isFriday = now.getDay() === 5;

  return times.map((p) => {
    if (p.kind === 'sunrise') return { ...p, adhan: day.sunrise || p.adhan };
    if (p.prayer === 'Fajr') return { ...p, adhan: day.fajr.adhan || p.adhan, iqamah: day.fajr.iqamah || null };
    if (p.prayer === 'Dhuhr') {
      if (isFriday) {
        return {
          ...p,
          prayer: "Jumu'ah",
          adhan: day.jumah.adhan || p.adhan,
          iqamah: day.jumah.iqamah || null,
        };
      }
      return { ...p, adhan: day.dhuhr.adhan || p.adhan, iqamah: day.dhuhr.iqamah || null };
    }
    if (p.prayer === 'Asr') return { ...p, adhan: day.asr.adhan || p.adhan, iqamah: day.asr.iqamah || null };
    if (p.prayer === 'Maghrib') return { ...p, adhan: day.maghrib.adhan || p.adhan, iqamah: day.maghrib.iqamah || null };
    if (p.prayer === 'Isha') return { ...p, adhan: day.isha.adhan || p.adhan, iqamah: day.isha.iqamah || null };
    return p;
  });
}
