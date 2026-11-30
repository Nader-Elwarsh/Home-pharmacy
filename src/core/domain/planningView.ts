import { daysBetween } from './dates';

// عرض المواعيد (بالتاريخ فقط) زي كروت توزيع الأوامر في الورشة: شريط لون حسب القرب.

export type Tone = 'today' | 'soon' | 'later' | 'overdue' | 'done' | 'cancelled';

export const TONE_COLORS: Record<Tone, string> = {
  today: '#e85d04',
  soon: '#0f8a7e',
  later: '#2a62c9',
  overdue: '#dc2626',
  done: '#16a34a',
  cancelled: '#94a3b8',
};

export function apptTone(date: string, status: 'upcoming' | 'done' | 'cancelled', today: string): Tone {
  if (status === 'done') return 'done';
  if (status === 'cancelled') return 'cancelled';
  const d = daysBetween(today, date);
  if (d < 0) return 'overdue';
  if (d === 0) return 'today';
  return d <= 7 ? 'soon' : 'later';
}

/** «اليوم» / «غدًا» / «بعد 3 أيام» / «منذ يومين». */
export function relDay(date: string, today: string): string {
  const d = daysBetween(today, date);
  if (d === 0) return 'اليوم';
  if (d === 1) return 'غدًا';
  if (d === -1) return 'أمس';
  const n = Math.abs(d);
  const unit = n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يومًا`;
  return d > 0 ? `بعد ${unit}` : `منذ ${unit}`;
}

/** «السبت 24 أكتوبر 2026» بأرقام 0-9. */
export function dayText(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return date;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt);
}
