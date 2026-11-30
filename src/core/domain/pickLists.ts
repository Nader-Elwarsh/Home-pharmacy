import { searchKey, keyMatch } from './searchKey';

// قوايم الاختيار بالبحث اللحظي (زي ListSearch في الورشة): خيارات ثابتة + اللي المستخدم أضافه + اللي اتكتب قبل كده.

export const PICK_KINDS = ['dosageForm', 'baseUnit', 'manufacturer', 'location'] as const;
export type PickKind = (typeof PICK_KINDS)[number];

export const PICK_LABELS: Record<PickKind, { what: string; empty: string }> = {
  dosageForm: { what: 'الشكل الدوائي', empty: 'لا يوجد شكل مطابق' },
  baseUnit: { what: 'وحدة القياس', empty: 'لا توجد وحدة مطابقة' },
  manufacturer: { what: 'الشركة', empty: 'لا توجد شركة مطابقة' },
  location: { what: 'مكان التخزين', empty: 'لا يوجد مكان مطابق' },
};

export const PICK_DEFAULTS: Record<PickKind, readonly string[]> = {
  dosageForm: ['أقراص', 'كبسولات', 'شراب', 'معلق', 'نقط', 'قطرة', 'كريم', 'مرهم', 'جل', 'حقن', 'فيال', 'لبوس', 'بخاخ', 'أكياس', 'أقراص فوارة', 'أقراص استحلاب', 'محلول', 'بودرة'],
  baseUnit: ['قرص', 'كبسولة', 'مل', 'جرام', 'أمبول', 'فيال', 'لبوسة', 'جرعة', 'كيس', 'علبة', 'وحدة'],
  manufacturer: [],
  location: ['خزانة الأدوية', 'الثلاجة', 'المطبخ', 'غرفة النوم', 'الحقيبة'],
};

export interface PickOpt {
  value: string;
  label: string;
}

export const MAX_PICK_LEN = 60;

/** دمج من غير تكرار (بمفتاح البحث)، بالترتيب: الثابتة ثم الباقي أبجديًا. */
export function mergeOptions(...lists: ReadonlyArray<ReadonlyArray<string | undefined>>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const extra: string[] = [];
  lists.forEach((list, i) => {
    for (const raw of list) {
      const v = String(raw ?? '').trim();
      const k = searchKey(v);
      if (!v || seen.has(k)) continue;
      seen.add(k);
      (i === 0 ? out : extra).push(v);
    }
  });
  return [...out, ...extra.sort((a, b) => a.localeCompare(b, 'ar'))];
}

export interface PickSearch {
  items: PickOpt[];
  canAdd: boolean;
  text: string;
}

/** البحث اللحظي. canAdd = المكتوب مش موجود بالظبط ⇒ يظهر «إضافة "…"». */
export function searchOptions(opts: ReadonlyArray<PickOpt>, q: string, limit = 40): PickSearch {
  const text = String(q ?? '').trim().slice(0, MAX_PICK_LEN);
  const items = opts.filter((o) => keyMatch(o.label, text)).slice(0, limit);
  const exact = !!text && opts.some((o) => searchKey(o.label) === searchKey(text));
  return { items, canAdd: !!text && !exact, text };
}

export type Resolved = { pick: string } | { add: string } | { pending: true } | { none: true };

/** ترك الخانة / Enter: المطابق بالظبط يتختار، وEnter على اسم جديد = إضافة. */
export function resolveTyped(opts: ReadonlyArray<PickOpt>, q: string, enter: boolean): Resolved {
  const text = String(q ?? '').trim();
  if (!text) return { none: true };
  const hit = opts.find((o) => searchKey(o.label) === searchKey(text));
  if (hit) return { pick: hit.value };
  if (enter) return { add: text.slice(0, MAX_PICK_LEN) };
  return { pending: true };
}
