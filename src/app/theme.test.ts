import { describe, expect, it } from 'vitest';
import { resolveTheme } from './theme';

describe('الوضع الليلي', () => {
  it('التلقائي يتبع الجهاز، والاختيار الصريح يغلبه', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
