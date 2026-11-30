import { normalizeDigits } from './numbers';

// مفتاح البحث الموحّد (نفس searchKey في «الورشة الفنية»): الأرقام العربية = الإنجليزية،
// والحروف المتشابهة واحدة (أ إ آ ← ا، ى ← ي، ة ← ه، ؤ ← و، ئ ← ي، ث ← ت، ظ ← ض)، ومن غير تشكيل.
export function searchKey(s: string | null | undefined): string {
  return normalizeDigits(String(s ?? ''))
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ث/g, 'ت')
    .replace(/ظ/g, 'ض')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * مطابقة البحث: الجملة متصلة (بدون اعتبار المسافات)، أو كل الكلمات موجودة بأي ترتيب.
 * hay = نص السجل (أي صيغة)، q = ما كتبه المستخدم.
 */
export function keyMatch(hay: string | null | undefined, q: string | null | undefined): boolean {
  const qk = searchKey(q);
  if (!qk) return true;
  const h = searchKey(hay).replace(/ /g, '');
  if (h.includes(qk.replace(/ /g, ''))) return true;
  const toks = qk.split(' ').filter(Boolean);
  return toks.length > 1 && toks.every((t) => h.includes(t));
}

/** يطابق إن تطابق أي حقل من الحقول. */
export function anyMatch(fields: ReadonlyArray<string | null | undefined>, q: string): boolean {
  if (!searchKey(q)) return true;
  return keyMatch(fields.filter(Boolean).join(' '), q);
}
