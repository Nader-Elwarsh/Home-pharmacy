import { catalogChanged, catalogFromItem, normalizeBarcode, type CatalogData } from '../domain/catalog';
import type { ItemData } from '../domain/inventoryRules';
import { catalogRepository } from '../repositories/catalogRepository';
import { familyRepository } from '../repositories/familyRepository';
import { inventoryRepository } from '../repositories/inventoryRepository';

export type { CatalogData };
export { fillFromCatalog, CATALOG_FIELDS, type CatalogField } from '../domain/catalog';

export interface BarcodeLookup {
  barcode: string;
  /** بيانات من «دليل الأدوية» (أو من دواء قديم بنفس الباركود) */
  data?: CatalogData;
  /** دواء موجود حاليًا في الخزانة بنفس الباركود */
  existingItemId?: string;
  existingName?: string;
}

/** بعد المسح: هل الباركود ده معروف؟ */
export async function lookupBarcode(raw: string): Promise<BarcodeLookup | null> {
  const barcode = normalizeBarcode(raw);
  if (!barcode) return null;
  const h = await familyRepository.getHousehold();
  if (!h) return { barcode };
  const [entry, item] = await Promise.all([
    catalogRepository.getByBarcode(barcode),
    inventoryRepository.findAnyByBarcode(h.id, barcode),
  ]);
  const active = item && !item.deletedAt ? item : undefined;
  let data: CatalogData | undefined;
  if (entry) {
    const { barcode: b, tradeName, activeIngredient, strength, dosageForm, manufacturer, baseUnit, unitsPerPack } = entry;
    data = { barcode: b, tradeName, activeIngredient, strength, dosageForm, manufacturer, baseUnit, unitsPerPack };
  } else if (item) {
    data = catalogFromItem(item) ?? undefined;
  }
  return { barcode, data, existingItemId: active?.id, existingName: active?.tradeName };
}

/** يسجّل (أو يحدّث) بيانات الدواء الثابتة في الدليل لو ليه باركود. مايوقفش الحفظ لو فشل. */
export async function rememberInCatalog(householdId: string, item: ItemData): Promise<void> {
  const data = catalogFromItem(item);
  if (!data) return;
  try {
    const prev = await catalogRepository.getByBarcode(data.barcode);
    if (prev && !catalogChanged(prev, data)) return;
    await catalogRepository.upsert(householdId, data);
  } catch {
    // الدليل تكميلي: فشله مايأثرش على حفظ الدواء
  }
}

export async function catalogCount(): Promise<number> {
  const h = await familyRepository.getHousehold();
  return h ? (await catalogRepository.list(h.id)).length : 0;
}
