import { describe, expect, it } from 'vitest';
import { apptTone, dayText, relDay } from './planningView';

describe('عرض المواعيد', () => {
  const today = '2026-11-30';
  it('لون الشريط حسب القرب والحالة', () => {
    expect(apptTone('2026-11-30', 'upcoming', today)).toBe('today');
    expect(apptTone('2026-12-03', 'upcoming', today)).toBe('soon');
    expect(apptTone('2027-01-10', 'upcoming', today)).toBe('later');
    expect(apptTone('2026-11-20', 'upcoming', today)).toBe('overdue');
    expect(apptTone('2026-11-20', 'done', today)).toBe('done');
    expect(apptTone('2026-12-20', 'cancelled', today)).toBe('cancelled');
  });
  it('نص نسبي', () => {
    expect(relDay('2026-11-30', today)).toBe('اليوم');
    expect(relDay('2026-12-01', today)).toBe('غدًا');
    expect(relDay('2026-12-02', today)).toBe('بعد يومين');
    expect(relDay('2026-12-05', today)).toBe('بعد 5 أيام');
    expect(relDay('2026-11-28', today)).toBe('منذ يومين');
  });
  it('التاريخ بالأرقام الإنجليزية', () => {
    expect(dayText('2026-11-30')).toMatch(/30/);
    expect(dayText('2026-11-30')).not.toMatch(/[٠-٩]/);
  });
});
