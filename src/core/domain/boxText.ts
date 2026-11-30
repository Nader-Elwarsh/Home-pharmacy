import { normalizeDigits } from './numbers';

// استخراج بيانات علبة الدواء من نص القراءة الضوئية (OCR) بالأنماط فقط — من غير ذكاء اصطناعي.
// كل دالة هنا نقية وليها اختبار على نصوص علب حقيقية الشكل (إنجليزي وعربي ومختلط).
// القاعدة: لو مش متأكدين من القيمة نسيبها فاضية، والمستخدم يكمّل بالكتابة أو الميكروفون.

export interface FormInfo {
  /** الشكل الدوائي كما يُعرض في التطبيق */
  form: string;
  /** الوحدة الأساسية المناسبة له */
  unit: string;
}

export interface BoxFields {
  /** MM/YYYY أو D/M/YYYY (نفس الصيغ اللي خانة الصلاحية بتقبلها) */
  expiry?: string;
  production?: string;
  batchNo?: string;
  strength?: string;
  dosageForm?: string;
  baseUnit?: string;
  unitsPerPack?: string;
  /** باقي السطور: المستخدم يختار لكل سطر خانته (الاسم التجاري، المادة الفعالة، الشركة) */
  leftovers: string[];
}

// ---------- تنظيف ----------

/** أرقام عربية ⇒ إنجليزية، والفاصلة العشرية العربية ⇒ نقطة، والمسافات الغريبة ⇒ مسافة. */
export function cleanOcr(raw: string): string {
  return normalizeDigits(String(raw ?? ''))
    .replace(/٫/g, '.')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/[|¦]/g, ' ')
    .replace(/[ \t\u00a0]+/g, ' ');
}

/** داخل رقم/تاريخ: O ⇒ 0 وl/I ⇒ 1 (أخطاء القراءة الشائعة). */
function fixDigits(tok: string): string {
  return tok.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1').replace(/[Ss](?=\d)/g, '5');
}

// ---------- التواريخ ----------

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  يناير: 1, فبراير: 2, مارس: 3, ابريل: 4, أبريل: 4, إبريل: 4, مايو: 5, يونيو: 6, يونيه: 6, يوليو: 7, يوليه: 7,
  أغسطس: 8, اغسطس: 8, سبتمبر: 9, أكتوبر: 10, اكتوبر: 10, نوفمبر: 11, ديسمبر: 12,
};
const MONTH_WORDS = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

const yyyy = (y: string): number => (y.length === 2 ? 2000 + Number(y) : Number(y));
const okYear = (y: number) => y >= 2000 && y <= 2100;
const pad = (n: number) => String(n).padStart(2, '0');

/** يقرأ تاريخًا من بداية النص ⇒ MM/YYYY أو D/M/YYYY. */
export function parseBoxDate(text: string): string | undefined {
  const t = cleanOcr(text).trim();
  // شهر بالحروف: MAY 2027 / MAY-27 / 05 MAY 2027 / مايو ٢٠٢٧
  let m = new RegExp(`^(?:(\\d{1,2})[\\s./-]*)?(${MONTH_WORDS})[a-z]*\\.?[\\s./-]*(\\d{4}|\\d{2})(?![\\d])`, 'i').exec(t);
  if (m) {
    const mo = MONTHS[m[2].toLowerCase()];
    const y = yyyy(m[3]);
    if (mo && okYear(y)) return m[1] ? `${Number(m[1])}/${mo}/${y}` : `${pad(mo)}/${y}`;
  }
  const s = fixDigits(t.slice(0, 14));
  // يوم/شهر/سنة
  m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/.exec(s);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = yyyy(m[3]);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && okYear(y)) return `${d}/${mo}/${y}`;
  }
  // سنة/شهر(/يوم)
  m = /^(\d{4})[./-](\d{1,2})(?:[./-](\d{1,2}))?(?!\d)/.exec(s);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    if (okYear(y) && mo >= 1 && mo <= 12) return m[3] ? `${Number(m[3])}/${mo}/${y}` : `${pad(mo)}/${y}`;
  }
  // شهر/سنة
  m = /^(\d{1,2})\s?[./-]\s?(\d{4}|\d{2})(?![\d./-])/.exec(s);
  if (m) {
    const mo = Number(m[1]);
    const y = yyyy(m[2]);
    if (mo >= 1 && mo <= 12 && okYear(y)) return `${pad(mo)}/${y}`;
  }
  return undefined;
}

/** للمقارنة: YYYYMMDD تقريبي */
function dateRank(d: string): number {
  const p = d.split('/').map(Number);
  return p.length === 3 ? p[2] * 10000 + p[1] * 100 + p[0] : p[1] * 10000 + p[0] * 100 + 31;
}

const EXP_LABEL = String.raw`(?:exp(?:iry|\.?\s*date|ires?)?|e\.?x\.?p\.?|use\s*(?:before|by)|best\s*before|تاريخ\s*الانتهاء|تاريخ\s*الصلاحية|الصلاحية|صلاحية|ينتهي|انتهاء|صالح\s*حتى|صالح\s*لغاية)`;
const MFG_LABEL = String.raw`(?:m\.?f\.?g\.?(?:\s*date)?|m\.?f\.?d\.?|mfd|manufactur(?:ed|ing)?(?:\s*date)?|prod(?:uction)?(?:\s*date)?|m\.?d\.?|تاريخ\s*الإنتاج|تاريخ\s*الانتاج|تاريخ\s*التصنيع|الإنتاج|الانتاج|إنتاج|انتاج|تصنيع)`;
const SEP = String.raw`\s*[:.\-=]?\s*`;
const DATE_START = String.raw`(?=[\dOoIl]|${MONTH_WORDS})`;

function labeledDate(text: string, label: string): string | undefined {
  const re = new RegExp(`${label}${SEP}${DATE_START}`, 'gi');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const d = parseBoxDate(text.slice(m.index + m[0].length));
    if (d) return d;
  }
  return undefined;
}

function allDates(text: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`(?<![\\d./-])(?=\\d{1,4}[./-]\\d|(?:\\d{1,2}[\\s./-]*)?(?:${MONTH_WORDS}))`, 'gi');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const d = parseBoxDate(text.slice(m.index));
    if (d && !out.includes(d)) out.push(d);
    re.lastIndex = m.index + 1;
  }
  return out;
}

/** الصلاحية والإنتاج. لو مفيش عناوين واضحة وفيه تاريخين: الأحدث صلاحية والأقدم إنتاج. */
export function extractDates(raw: string): { expiry?: string; production?: string } {
  const text = cleanOcr(raw);
  let expiry = labeledDate(text, EXP_LABEL);
  let production = labeledDate(text, MFG_LABEL);
  if (!expiry || !production) {
    const rest = allDates(text).filter((d) => d !== expiry && d !== production);
    if (!expiry && !production && rest.length >= 2) {
      const sorted = [...rest].sort((a, b) => dateRank(a) - dateRank(b));
      production = sorted[0];
      expiry = sorted[sorted.length - 1];
    } else if (!expiry && production) {
      expiry = rest.find((d) => dateRank(d) > dateRank(production as string));
    }
  }
  return { expiry, production };
}

// ---------- رقم التشغيلة ----------

const BATCH_LABEL = String.raw`(?:batch\s*(?:no|number|#)?|lot\s*(?:no|number|#)?|b\.?\s*no|b\s*\.?\s*n|bn|رقم\s*التشغيلة|رقم\s*التشغيله|التشغيلة|التشغيله|تشغيلة|تشغيله|رقم\s*الدفعة|الدفعة)`;

export function extractBatch(raw: string): string | undefined {
  const text = cleanOcr(raw);
  const re = new RegExp(`(?:^|[^a-z])${BATCH_LABEL}\\.?${SEP}([A-Za-z0-9][A-Za-z0-9/-]{1,19})`, 'gi');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const v = m[1].replace(/[-/]+$/, '');
    // لازم يكون فيه رقم واحد على الأقل، ومايكونش كلمة عنوان تانية
    if (/\d/.test(v) && !new RegExp(`^(?:${MFG_LABEL}|${EXP_LABEL})$`, 'i').test(v)) return v.toUpperCase();
  }
  return undefined;
}

// ---------- التركيز ----------

const S_UNIT = String.raw`(?:mcg|µg|ug|mg|g(?![a-z])|iu|i\.u\.|%|مجم|ملجم|مللجم|ميكروجرام|جم|جرام|وحدة\s*دولية)`;
const PER = String.raw`(?:\s*\/\s*(?:\d+(?:\.\d+)?\s*)?(?:ml|مل|g|جم|tab|cap|dose|قرص))?`;

function normUnit(u: string): string {
  const k = u.toLowerCase().replace(/\s+/g, ' ');
  if (k === 'µg' || k === 'ug' || k === 'ميكروجرام') return 'mcg';
  if (k === 'مجم' || k === 'ملجم' || k === 'مللجم') return 'mg';
  if (k === 'جم' || k === 'جرام') return 'g';
  if (k === 'i.u.' || k === 'وحدة دولية') return 'IU';
  if (k === 'iu') return 'IU';
  return k;
}
function normPer(p: string): string {
  return p
    .replace(/\s+/g, '')
    .replace(/مل/g, 'ml')
    .replace(/جم/g, 'g')
    .replace(/قرص/g, 'tab')
    .toLowerCase();
}

export function extractStrength(raw: string): string | undefined {
  const text = cleanOcr(raw);
  const re = new RegExp(`(?<![\\w.])(\\d+(?:\\.\\d+)?)\\s*(${S_UNIT})(${PER})`, 'gi');
  const strong: string[] = [];
  const grams: string[] = [];
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const unit = normUnit(m[2]);
    const v = `${m[1]} ${unit}${m[3] ? normPer(m[3]) : ''}`;
    if (unit === 'g' && !m[3]) {
      // الجرام لوحده غالبًا حجم العبوة (أنبوبة 30 جم). يتحسب تركيز بس لو قيمته صغيرة (أوجمنتين 1 جم)
      if (Number(m[1]) <= 2 && !grams.includes(v)) grams.push(v);
    } else if (!strong.includes(v)) strong.push(v);
  }
  // تركيبات زي 875 mg + 125 mg
  const list = strong.length ? strong : grams;
  if (!list.length) return undefined;
  return list.slice(0, 3).join(' / ');
}

// ---------- الشكل الدوائي ----------

const FORMS: ReadonlyArray<[RegExp, FormInfo]> = [
  [/effervescent|فوار/i, { form: 'أقراص فوارة', unit: 'قرص' }],
  [/lozenge|استحلاب/i, { form: 'أقراص استحلاب', unit: 'قرص' }],
  [/eye\s*drops?|قطرة\s*(?:للعين|عين)|قطرة/i, { form: 'قطرة', unit: 'مل' }],
  [/oral\s*drops?|drops|نقط/i, { form: 'نقط', unit: 'مل' }],
  [/\bf\.?\s*c\.?\s*tab|tablets?\b|tabs?\b|caplets?|أقراص|اقراص|قرص/i, { form: 'أقراص', unit: 'قرص' }],
  [/capsules?|caps?\b|كبسولات|كبسولة|كبسوله/i, { form: 'كبسولات', unit: 'كبسولة' }],
  [/suspension|معلق/i, { form: 'معلق', unit: 'مل' }],
  [/syrup|شراب/i, { form: 'شراب', unit: 'مل' }],
  [/solution|محلول/i, { form: 'محلول', unit: 'مل' }],
  [/cream|كريم/i, { form: 'كريم', unit: 'جرام' }],
  [/ointment|مرهم/i, { form: 'مرهم', unit: 'جرام' }],
  [/\bgel\b|جل|جيل/i, { form: 'جل', unit: 'جرام' }],
  [/suppositor|لبوس|أقماع|اقماع/i, { form: 'لبوس', unit: 'لبوسة' }],
  [/vials?\b|فيال/i, { form: 'فيال', unit: 'فيال' }],
  [/ampoules?|amp\b|أمبول|امبول/i, { form: 'حقن', unit: 'أمبول' }],
  [/injection|inj\b|حقن/i, { form: 'حقن', unit: 'أمبول' }],
  [/inhaler|nasal\s*spray|spray|بخاخ/i, { form: 'بخاخ', unit: 'جرعة' }],
  [/sachets?|أكياس|اكياس|كيس/i, { form: 'أكياس', unit: 'كيس' }],
  [/powder|بودرة/i, { form: 'بودرة', unit: 'جرام' }],
];

export function extractForm(raw: string): FormInfo | undefined {
  const text = cleanOcr(raw);
  for (const [re, info] of FORMS) if (re.test(text)) return info;
  return undefined;
}

// ---------- عدد الوحدات في العبوة ----------

const COUNT_WORDS = String.raw`(?:(?:f\.?\s*c\.?|film[\s-]*coated|coated|enteric[\s-]*coated|hard|soft|chewable|مغلفة?)\s*)?(?:tablets?|tabs?|caplets?|capsules?|caps?|sachets?|suppositor(?:y|ies)|ampoules?|amps?|vials?|lozenges?|أقراص|اقراص|قرص|كبسولات|كبسولة|كبسوله|أكياس|اكياس|كيس|لبوس|لبوسة|أمبول|امبول|أمبولات|فيال)`;
const PACK_WORDS = String.raw`(?:strips?|blisters?|شرائط|شريط|شرائح)`;

/** عدد الوحدات: 2 strips x 10 tablets ⇒ 20، 20 F.C. Tablets ⇒ 20، 100 ml ⇒ 100 (مل). */
export function extractCount(raw: string, form?: FormInfo): string | undefined {
  const text = cleanOcr(raw);
  let m = new RegExp(`(?<![\\w.])(\\d{1,2})\\s*${PACK_WORDS}?\\s*[x×*]\\s*(\\d{1,3})(?:\\s*${COUNT_WORDS}|(?![\\w]))`, 'i').exec(text);
  if (m) {
    const n = Number(m[1]) * Number(m[2]);
    if (n > 0 && n <= 1000) return String(n);
  }
  m = new RegExp(`(\\d{1,3})\\s*${PACK_WORDS}\\s*(?:of|من|كل\\s*شريط|\\W)*\\s*(\\d{1,3})\\s*${COUNT_WORDS}`, 'i').exec(text);
  if (m) {
    const n = Number(m[1]) * Number(m[2]);
    if (n > 0 && n <= 1000) return String(n);
  }
  m = new RegExp(`(?:pack\\s*of|عبوة\\s*(?:بها|تحتوي\\s*على)?)\\s*(\\d{1,3})`, 'i').exec(text);
  if (m && Number(m[1]) > 0) return String(Number(m[1]));
  m = new RegExp(`(?<![\\d.])(\\d{1,3})\\s*${COUNT_WORDS}(?![a-z])`, 'i').exec(text);
  if (m && Number(m[1]) > 0 && !/^0/.test(m[1])) return String(Number(m[1]));
  // سوائل وكريمات: حجم العبوة بالمل أو الجرام
  if (form && (form.unit === 'مل' || form.unit === 'جرام')) {
    const re = form.unit === 'مل' ? /(?<![\d./])(\d{1,4})\s*(?:ml|مل|مللي|ملل)(?![a-z/])/gi : /(?<![\d./])(\d{1,4})\s*(?:g|gm|gram|جم|جرام)(?![a-z/])/gi;
    let best = 0;
    for (let x = re.exec(text); x; x = re.exec(text)) {
      // نتجاهل «/5 ml» (جزء من التركيز)
      const before = text.slice(Math.max(0, x.index - 2), x.index);
      if (/\//.test(before)) continue;
      best = Math.max(best, Number(x[1]));
    }
    if (best >= 3) return String(best);
  }
  return undefined;
}

// ---------- باقي السطور ----------

const NOISE_LINE = new RegExp(
  [
    EXP_LABEL,
    MFG_LABEL,
    BATCH_LABEL,
    String.raw`store|keep|protect|reg\.?\s*no|registration|price|سعر|يحفظ|احفظ|بعيدا|بعيدًا|الأطفال|الاطفال|درجة|°c|rx|only|ج\.م|l\.e`,
  ].join('|'),
  'i',
);

/** سطور مرشحة للاسم التجاري / المادة الفعالة / الشركة. */
export function leftoverLines(raw: string, used: ReadonlyArray<string | undefined> = []): string[] {
  const out: string[] = [];
  const usedKeys = used.filter(Boolean).map((u) => String(u).toLowerCase().replace(/\s+/g, ''));
  for (const line0 of cleanOcr(raw).split(/\r?\n/)) {
    const line = line0.replace(/[^\p{L}\p{N}\s.,%+/&()-]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (line.length < 3 || line.length > 60) continue;
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    if (letters < 3 || letters / line.length < 0.5) continue;
    if (NOISE_LINE.test(line)) continue;
    const key = line.toLowerCase().replace(/\s+/g, '');
    if (usedKeys.some((u) => u && key === u)) continue;
    if (out.some((o) => o.toLowerCase().replace(/\s+/g, '') === key)) continue;
    out.push(line);
    if (out.length >= 15) break;
  }
  return out;
}

/** كل الاستخراج مرة واحدة. */
export function extractBoxFields(raw: string): BoxFields {
  const { expiry, production } = extractDates(raw);
  const batchNo = extractBatch(raw);
  const strength = extractStrength(raw);
  const form = extractForm(raw);
  const unitsPerPack = extractCount(raw, form);
  return {
    expiry,
    production,
    batchNo,
    strength,
    dosageForm: form?.form,
    baseUnit: form?.unit,
    unitsPerPack,
    leftovers: leftoverLines(raw),
  };
}
