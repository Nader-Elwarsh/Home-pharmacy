import type { ItemData, ItemInput } from './inventoryRules';
import { normalizeDigits } from './numbers';

// «دليل الأدوية»: بيانات الدواء الثابتة مربوطة بالباركود (الاسم، المادة، التركيز، الشكل، الشركة، الوحدات).
// دلوقتي محلي على الجهاز. الحقول source / verification / addedAt موجودة من الأول
// عشان الدليل يتنقل بعدين لـ Firebase كدليل مشترك من غير تغيير في الشكل.

export type CatalogSource = 'local' | 'shared';
export type CatalogVerification = 'unverified' | 'confirmed';

export interface CatalogData {
  barcode: string;
  tradeName: string;
  activeIngredient?: string;
  strength?: string;
  dosageForm?: string;
  manufacturer?: string;
  baseUnit: string;
  unitsPerPack: number;
}

/** الحقول اللي بتتملى من الدليل (بالترتيب ده تظهر علامة «من دليلك»). */
export const CATALOG_FIELDS = ['tradeName', 'activeIngredient', 'strength', 'dosageForm', 'manufacturer', 'baseUnit', 'unitsPerPack'] as const;
export type CatalogField = (typeof CATALOG_FIELDS)[number];

/** باركود موحّد: أرقام إنجليزية من غير مسافات (6 إلى 14 رقم زي خانة الباركود). فاضي = مش صالح. */
export function normalizeBarcode(raw: string | undefined): string {
  const v = normalizeDigits(String(raw ?? '')).replace(/\s+/g, '');
  return /^\d{6,14}$/.test(v) ? v : '';
}

/** من بيانات دواء متسجّل ⇒ سجل دليل (لو ليه باركود). */
export function catalogFromItem(item: ItemData): CatalogData | null {
  const barcode = normalizeBarcode(item.barcode);
  if (!barcode || !item.tradeName.trim()) return null;
  return {
    barcode,
    tradeName: item.tradeName.trim(),
    activeIngredient: item.activeIngredient || undefined,
    strength: item.strength || undefined,
    dosageForm: item.dosageForm || undefined,
    manufacturer: item.manufacturer || undefined,
    baseUnit: item.baseUnit,
    unitsPerPack: item.unitsPerPack,
  };
}

/** هل فيه فرق يستاهل تحديث الدليل؟ */
export function catalogChanged(a: CatalogData, b: CatalogData): boolean {
  return CATALOG_FIELDS.some((k) => String(a[k] ?? '') !== String(b[k] ?? ''));
}

/** يملا خانات الإضافة من الدليل. بيرجّع النموذج الجديد وأسماء الخانات اللي اتملت. */
export function fillFromCatalog(input: ItemInput, c: CatalogData): { value: ItemInput; filled: CatalogField[] } {
  const value: ItemInput = { ...input, barcode: c.barcode };
  const filled: CatalogField[] = [];
  for (const k of CATALOG_FIELDS) {
    const v = c[k];
    if (v === undefined || v === '') continue;
    value[k] = String(v);
    filled.push(k);
  }
  return { value, filled };
}
