import { describe, expect, it } from 'vitest';
import { catalogChanged, catalogFromItem, fillFromCatalog, normalizeBarcode } from './catalog';
import { EMPTY_ITEM_INPUT } from './inventoryRules';

describe('دليل الأدوية', () => {
  it('يوحّد الباركود', () => {
    expect(normalizeBarcode(' ٦٢٢ ١٢٣٤٥٦٧٨٩ ')).toBe('622123456789');
    expect(normalizeBarcode('ab')).toBe('');
    expect(normalizeBarcode(undefined)).toBe('');
  });
  it('يكوّن سجل من الدواء بس لو ليه باركود واسم', () => {
    const base = { tradeName: 'بنادول', baseUnit: 'قرص', unitsPerPack: 24 };
    expect(catalogFromItem({ ...base })).toBeNull();
    expect(catalogFromItem({ ...base, barcode: '6221234567890', strength: '500 mg', manufacturer: 'GSK' })).toEqual({
      barcode: '6221234567890',
      tradeName: 'بنادول',
      activeIngredient: undefined,
      strength: '500 mg',
      dosageForm: undefined,
      manufacturer: 'GSK',
      baseUnit: 'قرص',
      unitsPerPack: 24,
    });
  });
  it('يملا الخانات ويحافظ على الخاص بالمستخدم', () => {
    const c = { barcode: '123456', tradeName: 'بروفين', strength: '400 mg', baseUnit: 'قرص', unitsPerPack: 20 };
    const r = fillFromCatalog({ ...EMPTY_ITEM_INPUT, notes: 'بعد الأكل', profileId: 'p1' }, c);
    expect(r.value).toMatchObject({ tradeName: 'بروفين', strength: '400 mg', unitsPerPack: '20', barcode: '123456', notes: 'بعد الأكل', profileId: 'p1' });
    expect(r.filled).toEqual(['tradeName', 'strength', 'baseUnit', 'unitsPerPack']);
  });
  it('يعرف لو البيانات اتغيرت', () => {
    const c = { barcode: '123456', tradeName: 'أ', baseUnit: 'قرص', unitsPerPack: 10 };
    expect(catalogChanged(c, { ...c })).toBe(false);
    expect(catalogChanged(c, { ...c, unitsPerPack: 20 })).toBe(true);
  });
});
