// المشتريات من الخزانة: الأدوية اللي نفدت أو قلت عن حد التنبيه بتتضاف للقايمة لوحدها.
// القاعدة: مايتضافش تاني لو فيه سطر مشتريات لنفس الدواء اتعمل بعد آخر مرة اتضافت له كمية
// (حتى لو المستخدم حذفه أو علّمه «اتشرى») — عشان اللي اتمسح مايرجعش كل ما الصفحة تتفتح.

export type ShortageReason = 'نفد' | 'كمية قليلة';

export interface ShortItemInfo {
  id: string;
  name: string;
  profileId?: string;
  empty: boolean;
  low: boolean;
  /** آخر وقت اتضافت فيه كمية (UTC ISO)، لو موجود */
  lastStockInAt?: string;
}

export interface ShoppingTrace {
  itemId?: string;
  createdAt: string;
}

export interface ShortageToAdd {
  itemId: string;
  name: string;
  profileId?: string;
  reason: ShortageReason;
}

export function shortagesToAdd(items: ReadonlyArray<ShortItemInfo>, shopping: ReadonlyArray<ShoppingTrace>): ShortageToAdd[] {
  const out: ShortageToAdd[] = [];
  for (const it of items) {
    if (!it.empty && !it.low) continue;
    const since = it.lastStockInAt ?? '';
    const covered = shopping.some((s) => s.itemId === it.id && s.createdAt >= since);
    if (covered) continue;
    out.push({ itemId: it.id, name: it.name, profileId: it.profileId, reason: it.empty ? 'نفد' : 'كمية قليلة' });
  }
  return out;
}
