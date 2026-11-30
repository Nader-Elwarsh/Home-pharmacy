import { describe, expect, it } from 'vitest';
import { mergeOptions, resolveTyped, searchOptions } from './pickLists';

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));

describe('قوايم الاختيار', () => {
  it('تدمج من غير تكرار', () => {
    expect(mergeOptions(['أقراص', 'شراب'], ['اقراص', 'جل', ' '], [undefined, 'بخاخ'])).toEqual(['أقراص', 'شراب', 'بخاخ', 'جل']);
  });
  it('البحث بيساوي الحروف ويعرض «إضافة» للجديد بس', () => {
    const o = opts(['أقراص', 'أقراص فوارة', 'شراب']);
    expect(searchOptions(o, 'اقراص').items.map((x) => x.label)).toEqual(['أقراص', 'أقراص فوارة']);
    expect(searchOptions(o, 'اقراص').canAdd).toBe(false);
    expect(searchOptions(o, 'لبوس')).toMatchObject({ items: [], canAdd: true, text: 'لبوس' });
    expect(searchOptions(o, '').canAdd).toBe(false);
  });
  it('ترك الخانة يختار المطابق، وEnter يضيف الجديد', () => {
    const o = [{ value: 'id1', label: 'د. أحمد' }];
    expect(resolveTyped(o, 'د. احمد', false)).toEqual({ pick: 'id1' });
    expect(resolveTyped(o, 'د. سامي', false)).toEqual({ pending: true });
    expect(resolveTyped(o, 'د. سامي', true)).toEqual({ add: 'د. سامي' });
    expect(resolveTyped(o, ' ', true)).toEqual({ none: true });
  });
});
