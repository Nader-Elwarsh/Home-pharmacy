import { describe, expect, it } from 'vitest';
import { anyMatch, keyMatch, searchKey } from './searchKey';

describe('searchKey', () => {
  it('يساوي الأرقام العربية بالإنجليزية', () => {
    expect(searchKey('بنادول ٥٠٠')).toBe(searchKey('بنادول 500'));
  });
  it('يوحّد الحروف المتشابهة والتشكيل', () => {
    expect(searchKey('أَحمد')).toBe('احمد');
    expect(searchKey('إبرة')).toBe('ابره');
    expect(searchKey('مستشفى')).toBe('مستشفي');
    expect(searchKey('ثلاجة')).toBe(searchKey('تلاجه'));
    expect(searchKey('Panadol  EXTRA')).toBe('panadol extra');
  });
});

describe('keyMatch', () => {
  it('يجد الجملة متصلة أو الكلمات بأي ترتيب', () => {
    expect(keyMatch('بانادول اكسترا 500 مجم', 'اكسترا بانادول')).toBe(true);
    expect(keyMatch('Augmentin 1g', 'augmentin1')).toBe(true);
    expect(keyMatch('أموكسيسيلين', 'اموكسي')).toBe(true);
    expect(keyMatch('كونجستال', 'بانادول')).toBe(false);
  });
  it('البحث الفارغ يطابق الكل', () => {
    expect(keyMatch('أي شيء', '  ')).toBe(true);
    expect(anyMatch(['a', undefined, 'دواء'], '')).toBe(true);
    expect(anyMatch(['Brufen', 'إيبوبروفين'], 'ايبو')).toBe(true);
  });
});
