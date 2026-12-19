import type { PrayerTime } from './types';

export function toMinutes(t: string): number {
  const parts = t.split(':');
  return Number(parts[0]) * 60 + Number(parts[1] ?? 0);
}

export function formatTime12(t: string | null | undefined): string {
  if (!t) return '—';
  const parts = t.split(':');
  let h = Number(parts[0]);
  const m = (parts[1] ?? '00').padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export interface NextPrayerEvent {
  prayer: string;
  kind: 'Adhan' | 'Iqamah';
  time: string;
  secondsLeft: number;
}

export function nextPrayerEvent(times: PrayerTime[], now: Date): NextPrayerEvent | null {
  type Ev = { prayer: string; kind: 'Adhan' | 'Iqamah'; time: string; minutes: number };
  const events: Ev[] = [];
  for (const t of times) {
    if (t.adhan) events.push({ prayer: t.prayer, kind: 'Adhan', time: t.adhan, minutes: toMinutes(t.adhan) });
    if (t.iqamah) events.push({ prayer: t.prayer, kind: 'Iqamah', time: t.iqamah, minutes: toMinutes(t.iqamah) });
  }
  if (events.length === 0) return null;
  events.sort((a, b) => a.minutes - b.minutes);
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const upcoming = events.find((e) => e.minutes > nowMin);
  const chosen = upcoming ?? events[0];
  const at = new Date(now);
  at.setHours(Math.floor(chosen.minutes / 60), chosen.minutes % 60, 0, 0);
  if (!upcoming) at.setDate(at.getDate() + 1);
  const secondsLeft = Math.max(0, Math.round((at.getTime() - now.getTime()) / 1000));
  return { prayer: chosen.prayer, kind: chosen.kind, time: chosen.time, secondsLeft };
}

export function nextWaqt(times: PrayerTime[], now: Date): string | null {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const waqts = times.filter((t) => t.kind === 'waqt').sort((a, b) => a.sort - b.sort);
  const next = waqts.find((t) => toMinutes(t.adhan) > nowMin);
  return (next ?? waqts[0])?.prayer ?? null;
}

export function countdownParts(totalSeconds: number): { h: string; m: string; s: string } {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return { h: pad2(h), m: pad2(m), s: pad2(s) };
}
