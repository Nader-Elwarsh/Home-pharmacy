// «قراءة العلبة»: قراءة ضوئية على الجهاز نفسه بـ Tesseract.js (إنجليزي + عربي) — من غير ذكاء اصطناعي ولا سيرفر.
// ملفات المحرك واللغات مش بتتحمّل مع التطبيق: أول مرة بس لما المستخدم يضغط الزرار (بعد رسالة بالحجم)،
// وبعدها بتتخزن في كاش الـ Service Worker (ocr-files) وتشتغل من غير نت.
// الملفات بتتنسخ من node_modules وقت البناء لـ <base>/ocr/ (vite.config.ts) — مفيش اعتماد على أي موقع تاني.

/** الحجم التقريبي للتحميل أول مرة (المحرك مضغوط + الإنجليزي + العربي). */
export const OCR_DOWNLOAD_MB = 6;
export const OCR_CACHE = 'ocr-files';

const base = () => `${import.meta.env.BASE_URL}ocr/`;

async function corePath(): Promise<string> {
  let simd = false;
  try {
    const { simd: hasSimd } = await import('wasm-feature-detect');
    simd = await hasSimd();
  } catch {
    simd = false;
  }
  return `${base()}core/${simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'}`;
}

async function fileUrls(): Promise<string[]> {
  const b = base();
  return [`${b}worker.min.js`, await corePath(), `${b}lang/eng.traineddata.gz`, `${b}lang/ara.traineddata.gz`];
}

const READY_KEY = 'hp_ocr_ready';

/** هل ملفات القراءة موجودة على الجهاز (مش محتاجة تحميل)؟ */
export async function isOcrReady(): Promise<boolean> {
  try {
    if (typeof caches !== 'undefined') {
      const urls = await fileUrls();
      const hits = await Promise.all(urls.map((u) => caches.match(new URL(u, location.href).href)));
      if (hits.every(Boolean)) return true;
    }
  } catch {
    /* الكاش غير متاح */
  }
  try {
    return localStorage.getItem(READY_KEY) === '1' && typeof caches === 'undefined';
  } catch {
    return false;
  }
}

/* ---------- تحسين الصورة ---------- */

/** منطقة القص كنسب من الصورة (0..1). */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_SIDE = 2000;

async function loadBitmap(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    } catch {
      /* نجرب بالطريقة القديمة */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image_load'));
    };
    img.src = url;
  });
}

/**
 * قص اختياري + تدرّج رمادي + شد التباين (من 2% لـ 98% من الإضاءة) ⇒ صورة PNG جاهزة للقراءة.
 * الصور الصغيرة بتتكبّر شوية (القراءة أحسن على حروف أكبر).
 */
export async function enhanceForOcr(file: Blob, crop?: CropRect | null): Promise<Blob> {
  const src = await loadBitmap(file);
  const sw = 'naturalWidth' in src ? src.naturalWidth : src.width;
  const sh = 'naturalHeight' in src ? src.naturalHeight : src.height;
  const c = crop && crop.w > 0.05 && crop.h > 0.05 ? crop : { x: 0, y: 0, w: 1, h: 1 };
  const cx = Math.round(c.x * sw);
  const cy = Math.round(c.y * sh);
  const cw = Math.max(1, Math.round(c.w * sw));
  const ch = Math.max(1, Math.round(c.h * sh));
  const longest = Math.max(cw, ch);
  const scale = longest > MAX_SIDE ? MAX_SIDE / longest : longest < 1000 ? Math.min(2, 1000 / longest) : 1;
  const w = Math.round(cw * scale);
  const h = Math.round(ch * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas_unavailable');
  ctx.drawImage(src, cx, cy, cw, ch, 0, 0, w, h);
  if ('close' in src) src.close();
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = g;
    hist[g]++;
  }
  const total = w * h;
  let lo = 0;
  let hi = 255;
  for (let acc = 0, v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= total * 0.02) { lo = v; break; }
  }
  for (let acc = 0, v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= total * 0.02) { hi = v; break; }
  }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.max(0, Math.min(255, Math.round(((d[i] - lo) * 255) / span)));
    d[i] = g;
    d[i + 1] = g;
    d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
}

/* ---------- القراءة ---------- */

export interface OcrProgress {
  /** 0..1 */
  progress: number;
  stage: 'download' | 'read';
}

/** يقرأ النص من صورة (بعد التحسين). أول مرة بتحمّل الملفات. */
export async function recognizeBox(image: Blob, onProgress?: (p: OcrProgress) => void): Promise<string> {
  const { createWorker, OEM } = await import('tesseract.js');
  const b = base();
  const worker = await createWorker(['eng', 'ara'], OEM.LSTM_ONLY, {
    workerPath: `${b}worker.min.js`,
    corePath: await corePath(),
    langPath: `${b}lang`,
    gzip: true,
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (!onProgress) return;
      const reading = m.status === 'recognizing text';
      onProgress({ progress: m.progress ?? 0, stage: reading ? 'read' : 'download' });
    },
  });
  try {
    try { localStorage.setItem(READY_KEY, '1'); } catch { /* مش مهم */ }
    const { data } = await worker.recognize(image);
    return data.text ?? '';
  } finally {
    await worker.terminate();
  }
}
