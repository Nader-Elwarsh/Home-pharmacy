// الكلام والباركود من المتصفح نفسه (نسخة من voiceScanCore.js في «الورشة الفنية»):
//  - الكلام: SpeechRecognition (كروم على أندرويد — يحتاج نت، واستهلاكه قليل)
//  - الباركود: BarcodeDetector (كروم على أندرويد — يعمل بدون نت). الكاميرا مباشرة، ولو اترفضت ⇒ صورة.
// مجاني بالكامل: لا ذكاء اصطناعي ولا خدمة مدفوعة. الملف ده DOM بس (من غير Preact).
import { iconSvg } from '../Icon';

interface SpeechAlt { transcript: string }
interface SpeechResult { isFinal: boolean; 0: SpeechAlt }
interface SpeechEvent { results: ArrayLike<SpeechResult> }
interface SpeechRec {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechCtor = new () => SpeechRec;
interface Detected { rawValue: string }
interface Detector { detect(src: CanvasImageSource | ImageBitmap): Promise<Detected[]> }
interface DetectorCtor {
  new (opts?: { formats?: string[] }): Detector;
  getSupportedFormats?: () => Promise<string[]>;
}

const W = (typeof window !== 'undefined' ? window : {}) as unknown as Record<string, unknown>;
const SRC = (): SpeechCtor | null => (W.SpeechRecognition ?? W.webkitSpeechRecognition ?? null) as SpeechCtor | null;
export const speechOk = (): boolean => !!SRC();
export const scanOk = (): boolean => typeof W.BarcodeDetector === 'function';

let active: SpeechRec | null = null;

export interface ListenOpts {
  onText?: (t: string) => void;
  onLive?: (t: string) => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

/** يسمع مرة واحدة ويرجّع stop(). */
export function listen({ onText, onLive, onEnd, onError }: ListenOpts = {}): () => void {
  if (active) {
    try { active.stop(); } catch { /* لا شيء */ }
    active = null;
  }
  const S = SRC();
  if (!S) {
    onError?.('الإدخال بالصوت غير متاح في هذا المتصفح. استخدم ميكروفون لوحة المفاتيح.');
    onEnd?.();
    return () => undefined;
  }
  let rec: SpeechRec;
  try { rec = new S(); } catch {
    onError?.('تعذّر تشغيل الميكروفون.');
    onEnd?.();
    return () => undefined;
  }
  rec.lang = 'ar-EG';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let fin = '';
  rec.onresult = (ev) => {
    let tmp = '';
    fin = '';
    for (let i = 0; i < ev.results.length; i++) {
      const t = ev.results[i][0].transcript;
      if (ev.results[i].isFinal) fin += `${t} `;
      else tmp += t;
    }
    onLive?.((fin + tmp).trim());
  };
  rec.onerror = (ev) => {
    const e = ev?.error;
    if (!onError || e === 'aborted') return;
    onError(
      e === 'not-allowed' || e === 'service-not-allowed'
        ? 'اسمح للتطبيق باستخدام الميكروفون من إعدادات المتصفح.'
        : e === 'network'
          ? 'الإدخال بالصوت يحتاج اتصالًا بالإنترنت.'
          : e === 'no-speech'
            ? 'لم يُسمع كلام. اضغط وتكلّم بوضوح.'
            : 'تعذّر التعرّف على الكلام. حاول مجددًا.',
    );
  };
  rec.onend = () => {
    if (active === rec) active = null;
    const t = fin.trim();
    if (t) onText?.(t);
    onEnd?.();
  };
  try {
    rec.start();
    active = rec;
  } catch {
    onEnd?.();
  }
  return () => {
    try { rec.stop(); } catch { /* لا شيء */ }
  };
}

let toastT: ReturnType<typeof setTimeout> | undefined;
/** رسالة قصيرة أسفل الشاشة. */
export function toastMsg(t: string): void {
  if (typeof document === 'undefined') return;
  let n = document.querySelector<HTMLDivElement>('.in-toast');
  if (!n) {
    n = document.createElement('div');
    n.className = 'in-toast';
    n.setAttribute('role', 'status');
    document.body.append(n);
  }
  n.textContent = t;
  clearTimeout(toastT);
  const node = n;
  toastT = setTimeout(() => node.remove(), 3500);
}

/* ---------- قارئ الباركود ---------- */
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'codabar', 'itf', 'qr_code', 'data_matrix'];
async function detector(): Promise<Detector> {
  const D = W.BarcodeDetector as DetectorCtor;
  let f = FORMATS;
  try {
    const s = D.getSupportedFormats ? await D.getSupportedFormats() : null;
    if (s && s.length) f = FORMATS.filter((x) => s.includes(x));
  } catch { /* الافتراضي */ }
  try { return new D({ formats: f.length ? f : undefined }); } catch { return new D(); }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string, icon?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (icon) e.append(iconSvg(icon, 18));
  if (text) e.append(document.createTextNode(icon ? ` ${text}` : text));
  return e;
}

/** يفتح الكاميرا ويقرأ أول باركود ⇒ النص (أو "" عند الإلغاء). */
export function scanBarcode(title = 'وجّه الكاميرا إلى الباركود'): Promise<string> {
  return new Promise((resolve) => {
    if (!scanOk()) {
      toastMsg('قراءة الباركود غير مدعومة في هذا المتصفح. استخدم Chrome على أندرويد أو اكتب الرقم.');
      resolve('');
      return;
    }
    const mask = el('div', 'scan-mask');
    const box = el('div', 'scan-box');
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('data-nomic', '');
    const head = el('div', 'scan-head', title, 'barcode');
    const video = el('video', 'scan-video');
    const frame = el('div', 'scan-frame');
    const msg = el('div', 'scan-msg', 'جارٍ تشغيل الكاميرا…');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.autoplay = true;
    const stage = el('div', 'scan-stage');
    stage.append(video, frame);
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.setAttribute('capture', 'environment');
    file.style.display = 'none';
    const row = el('div', 'scan-actions');
    const photo = el('button', 'btn btn-secondary', 'من صورة', 'image');
    const cancel = el('button', 'btn btn-secondary', 'إلغاء', 'x');
    photo.type = 'button';
    cancel.type = 'button';
    row.append(photo, cancel);
    box.append(head, stage, msg, row, file);
    mask.append(box);
    document.body.append(mask);
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let done = false;
    let det: Detector | null = null;
    const say = (t: string) => { msg.textContent = t; };
    const finish = (code: string) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => { try { t.stop(); } catch { /* لا شيء */ } });
      mask.remove();
      resolve(String(code || '').trim());
    };
    cancel.onclick = () => finish('');
    mask.onclick = (e) => { if (e.target === mask) finish(''); };
    photo.onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files?.[0];
      if (!f) return;
      file.value = '';
      say('جارٍ قراءة الصورة…');
      try {
        det = det ?? (await detector());
        const r = await det.detect(await createImageBitmap(f));
        if (r.length) { finish(r[0].rawValue); return; }
        say('لم يُعثر على باركود في الصورة. قرّب الكاميرا وحاول مجددًا.');
      } catch {
        say('تعذّرت قراءة الصورة.');
      }
    };
    const loop = async () => {
      if (done || !det) return;
      try {
        if (video.readyState >= 2) {
          const r = await det.detect(video);
          if (r.length) {
            try { navigator.vibrate?.(60); } catch { /* لا شيء */ }
            finish(r[0].rawValue);
            return;
          }
        }
      } catch { /* إطار غير جاهز */ }
      timer = setTimeout(loop, 220);
    };
    void (async () => {
      try {
        det = await detector();
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no_cam');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (done) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.srcObject = stream;
        try { await video.play(); } catch { /* autoplay */ }
        say('ضع الباركود داخل الإطار.');
        void loop();
      } catch {
        stage.style.display = 'none';
        say('تعذّر تشغيل الكاميرا مباشرة. صوّر الباركود بزر «من صورة».');
      }
    })();
  });
}
