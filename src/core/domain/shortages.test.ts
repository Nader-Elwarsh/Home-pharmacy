import { describe, expect, it } from 'vitest';
import { shortagesToAdd } from './shortages';

describe('النواقص من الخزانة', () => {
  const items = [
    { id: 'a', name: 'بنادول', empty: true, low: false, lastStockInAt: '2026-01-01T00:00:00Z' },
    { id: 'b', name: 'بروفين', empty: false, low: true, profileId: 'p1' },
    { id: 'c', name: 'فيتامين', empty: false, low: false },
  ];
  it('يضيف النافد والقليل بس', () => {
    expect(shortagesToAdd(items, [])).toEqual([
      { itemId: 'a', name: 'بنادول', profileId: undefined, reason: 'نفد' },
      { itemId: 'b', name: 'بروفين', profileId: 'p1', reason: 'كمية قليلة' },
    ]);
  });
  it('مايكررش لو فيه سطر بعد آخر إضافة كمية (حتى لو اتمسح)', () => {
    const r = shortagesToAdd(items, [{ itemId: 'a', createdAt: '2026-02-01T00:00:00Z' }, { itemId: 'b', createdAt: '2025-01-01T00:00:00Z' }]);
    expect(r.map((x) => x.itemId)).toEqual([]);
  });
  it('يرجع يضيفه لو اتشرى وخلص تاني', () => {
    const r = shortagesToAdd(items, [{ itemId: 'a', createdAt: '2025-12-01T00:00:00Z' }]);
    expect(r.map((x) => x.itemId)).toEqual(['a', 'b']);
  });
});
