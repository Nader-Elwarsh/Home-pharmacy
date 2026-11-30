import { describe, expect, it } from 'vitest';
import {
  extractBatch,
  extractBoxFields,
  extractCount,
  extractDates,
  extractForm,
  extractStrength,
  leftoverLines,
  parseBoxDate,
} from './boxText';
import { parseExpiry } from './dates';

// نصوص بشكل ما بيطلع فعلًا من قراءة علب الأدوية (فيها أخطاء قراءة ومسافات غريبة)
const PANADOL = `Panadol Extra
Paracetamol 500mg Caffeine 65mg
24 Film-coated Tablets
GSK
BN: 2X7Q9
MFG: 03/2024
EXP: 02/2027
Store below 30°C`;

const AUGMENTIN_AR = `أوجمنتين ١ جم
أموكسيسيلين ٨٧٥ مجم + حمض الكلافيولانيك ١٢٥ مجم
١٤ قرص مغلف
رقم التشغيلة: AB1234
تاريخ الإنتاج: ٠١/٢٠٢٥
تاريخ الانتهاء: ٠١/٢٠٢٧
جلاكسو سميثكلاين`;

const SYRUP_MIXED = `Brufen
ibuprofen 100mg/5ml
Oral Suspension
بروفين شراب للأطفال
100 ml
Lot No. 4K21-B
Mfd 11.2024  Exp 10.2026
Abbott`;

const CREAM = `Fucidin
Fusidic acid 2% w/w
Cream
15 g
B.No. 7HG55
EXP. MAY 2027
LEO Pharma`;

const NOISY = `CONGESTAL
2 strips x 10 tablets
Batch: 23O45
EXP 1O/2O26 MFG O4/2O24
SIGMA`;

const NO_LABELS = `Antinal 200 mg
24 Capsules
Amoun
05/2024
05/2027`;

const DROPS_AR = `قطرة للعين
توبرادكس
عبوة ٥ مل
تشغيلة 9B771
صالح حتى 2026-08
الكون`;

describe('التواريخ', () => {
  it('صيغ التاريخ الشائعة على العلب', () => {
    expect(parseBoxDate('02/2027')).toBe('02/2027');
    expect(parseBoxDate('2/27')).toBe('02/2027');
    expect(parseBoxDate('10.2026 x')).toBe('10/2026');
    expect(parseBoxDate('2026-08')).toBe('08/2026');
    expect(parseBoxDate('15/03/2027')).toBe('15/3/2027');
    expect(parseBoxDate('MAY 2027')).toBe('05/2027');
    expect(parseBoxDate('MAY-27')).toBe('05/2027');
    expect(parseBoxDate('مايو ٢٠٢٧')).toBe('05/2027');
    expect(parseBoxDate('1O/2O26')).toBe('10/2026');
    expect(parseBoxDate('13/2027')).toBeUndefined();
  });

  it('كل تاريخ مستخرج مقبول في خانة الصلاحية', () => {
    for (const t of [PANADOL, AUGMENTIN_AR, SYRUP_MIXED, CREAM, NOISY, NO_LABELS, DROPS_AR]) {
      const { expiry } = extractDates(t);
      expect(expiry, t).toBeDefined();
      expect(parseExpiry(expiry as string).ok, `${expiry}`).toBe(true);
    }
  });

  it('بالعناوين إنجليزي وعربي', () => {
    expect(extractDates(PANADOL)).toEqual({ expiry: '02/2027', production: '03/2024' });
    expect(extractDates(AUGMENTIN_AR)).toEqual({ expiry: '01/2027', production: '01/2025' });
    expect(extractDates(SYRUP_MIXED)).toEqual({ expiry: '10/2026', production: '11/2024' });
    expect(extractDates(CREAM).expiry).toBe('05/2027');
    expect(extractDates(NOISY)).toEqual({ expiry: '10/2026', production: '04/2024' });
    expect(extractDates(DROPS_AR).expiry).toBe('08/2026');
  });

  it('من غير عناوين: الأحدث صلاحية والأقدم إنتاج', () => {
    expect(extractDates(NO_LABELS)).toEqual({ expiry: '05/2027', production: '05/2024' });
  });
});

describe('رقم التشغيلة', () => {
  it('LOT / BN / Batch / B.No / رقم التشغيلة', () => {
    expect(extractBatch(PANADOL)).toBe('2X7Q9');
    expect(extractBatch(AUGMENTIN_AR)).toBe('AB1234');
    expect(extractBatch(SYRUP_MIXED)).toBe('4K21-B');
    expect(extractBatch(CREAM)).toBe('7HG55');
    expect(extractBatch(NOISY)).toBe('23O45');
    expect(extractBatch(DROPS_AR)).toBe('9B771');
  });
  it('مايخترعش رقم لو مفيش عنوان', () => {
    expect(extractBatch(NO_LABELS)).toBeUndefined();
    expect(extractBatch('Batch: ABC')).toBeUndefined();
  });
});

describe('التركيز', () => {
  it('mg و% وml وتركيبات', () => {
    expect(extractStrength(PANADOL)).toBe('500 mg / 65 mg');
    expect(extractStrength(AUGMENTIN_AR)).toBe('875 mg / 125 mg');
    expect(extractStrength(SYRUP_MIXED)).toBe('100 mg/5ml');
    expect(extractStrength(CREAM)).toBe('2 %');
    expect(extractStrength(NO_LABELS)).toBe('200 mg');
  });
  it('الجرام لوحده يتحسب تركيز بس لو صغير ومفيش mg', () => {
    expect(extractStrength('Augmentin 1 g tablets')).toBe('1 g');
    expect(extractStrength('Cream 30 g')).toBeUndefined();
    expect(extractStrength('Vitamin D3 50000 IU')).toBe('50000 IU');
  });
});

describe('الشكل الدوائي', () => {
  it('إنجليزي وعربي', () => {
    expect(extractForm(PANADOL)).toEqual({ form: 'أقراص', unit: 'قرص' });
    expect(extractForm(AUGMENTIN_AR)).toEqual({ form: 'أقراص', unit: 'قرص' });
    expect(extractForm(SYRUP_MIXED)?.form).toBe('معلق');
    expect(extractForm(CREAM)).toEqual({ form: 'كريم', unit: 'جرام' });
    expect(extractForm(NO_LABELS)?.form).toBe('كبسولات');
    expect(extractForm(DROPS_AR)).toEqual({ form: 'قطرة', unit: 'مل' });
    expect(extractForm('Voltaren 75mg/3ml ampoules')?.unit).toBe('أمبول');
    expect(extractForm('بدون شكل')).toBeUndefined();
  });
});

describe('عدد الوحدات', () => {
  it('أقراص وشرائط', () => {
    expect(extractCount(PANADOL)).toBe('24');
    expect(extractCount(AUGMENTIN_AR)).toBe('14');
    expect(extractCount(NOISY)).toBe('20');
    expect(extractCount('3 شرائط × 10 أقراص')).toBe('30');
    expect(extractCount(NO_LABELS)).toBe('24');
  });
  it('سوائل وكريمات بحجم العبوة، ومايخلطش مع التركيز', () => {
    expect(extractCount(SYRUP_MIXED, extractForm(SYRUP_MIXED))).toBe('100');
    expect(extractCount(CREAM, extractForm(CREAM))).toBe('15');
    expect(extractCount(DROPS_AR, extractForm(DROPS_AR))).toBe('5');
    expect(extractCount('Paracetamol 500mg')).toBeUndefined();
  });
});

describe('باقي السطور', () => {
  it('يرجّع الاسم والمادة والشركة ويشيل سطور التواريخ والتشغيلة والتخزين', () => {
    const left = leftoverLines(PANADOL);
    expect(left).toContain('Panadol Extra');
    expect(left).toContain('GSK');
    expect(left.join(' ')).not.toMatch(/EXP|MFG|BN|Store/i);
    const ar = leftoverLines(AUGMENTIN_AR);
    expect(ar).toContain('جلاكسو سميثكلاين');
    expect(ar.join(' ')).not.toMatch(/التشغيلة|الانتهاء|الإنتاج/);
  });
});

describe('الاستخراج كامل', () => {
  it('علبة مختلطة', () => {
    const f = extractBoxFields(SYRUP_MIXED);
    expect(f).toMatchObject({
      expiry: '10/2026',
      production: '11/2024',
      batchNo: '4K21-B',
      strength: '100 mg/5ml',
      dosageForm: 'معلق',
      baseUnit: 'مل',
      unitsPerPack: '100',
    });
    expect(f.leftovers).toContain('Brufen');
    expect(f.leftovers).toContain('Abbott');
  });
  it('نص فاضي مايكسرش حاجة', () => {
    expect(extractBoxFields('')).toEqual({
      expiry: undefined,
      production: undefined,
      batchNo: undefined,
      strength: undefined,
      dosageForm: undefined,
      baseUnit: undefined,
      unitsPerPack: undefined,
      leftovers: [],
    });
  });
});
