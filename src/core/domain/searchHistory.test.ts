import { describe, expect, it } from 'vitest';
import { historyClear, historyForget, historyList, historyRemember } from './searchHistory';

describe('سجل البحث', () => {
  it('يحتفظ بآخر 5 فقط والأحدث أولًا', () => {
    let s = {};
    for (const q of ['بنادول', 'كونجستال', 'أوجمنتين', 'فيتامين د', 'بروفين', 'ديكلاك']) s = historyRemember(s, 'cab', q);
    expect(historyList(s, 'cab')).toEqual(['ديكلاك', 'بروفين', 'فيتامين د', 'أوجمنتين', 'كونجستال']);
  });
  it('يدمج المكرر ويستبدل إكمال الكتابة', () => {
    let s = historyRemember({}, 'k', 'بنا');
    s = historyRemember(s, 'k', 'بنادول');
    expect(historyList(s, 'k')).toEqual(['بنادول']);
    s = historyRemember(s, 'k', 'إبرة');
    s = historyRemember(s, 'k', 'ابره');
    expect(historyList(s, 'k')).toEqual(['ابره', 'بنادول']);
  });
  it('يتجاهل القصير جدًا، والحذف والمسح يعملان لكل خانة على حدة', () => {
    let s = historyRemember({}, 'a', 'x');
    expect(historyList(s, 'a')).toEqual([]);
    s = historyRemember(historyRemember(s, 'a', 'دواء'), 'b', 'طبيب');
    s = historyForget(s, 'a', 'دواء');
    expect(historyList(s, 'a')).toEqual([]);
    expect(historyList(historyClear(s, 'b'), 'b')).toEqual([]);
  });
});
