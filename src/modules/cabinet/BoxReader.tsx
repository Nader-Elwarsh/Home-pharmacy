import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { SourceBtns } from '@/components/input/MediaPick';
import { extractBoxFields, type BoxFields } from '@/core/domain/boxText';
import { enhanceForOcr, isOcrReady, OCR_DOWNLOAD_MB, recognizeBox, type CropRect } from '@/utils/ocr';

/** الخانات اللي المستخدم يقدر يوجّه لها سطر من اللي اتقرا. */
export type LineTarget = 'tradeName' | 'activeIngredient' | 'manufacturer';
const TARGETS: ReadonlyArray<[LineTarget, string]> = [
  ['tradeName', 'الاسم التجاري'],
  ['activeIngredient', 'المادة الفعالة'],
  ['manufacturer', 'الشركة'],
];

const FOUND_LABELS: ReadonlyArray<[keyof BoxFields, string]> = [
  ['expiry', 'الصلاحية'],
  ['production', 'الإنتاج'],
  ['batchNo', 'رقم التشغيلة'],
  ['strength', 'التركيز'],
  ['dosageForm', 'الشكل الدوائي'],
  ['unitsPerPack', 'عدد الوحدات'],
];

interface Props {
  /** القيم المستخرجة تلقائيًا (بتتطبق على طول) */
  onFields: (f: BoxFields) => void;
  /** المستخدم اختار سطر لخانة */
  onLine: (target: LineTarget, text: string) => void;
}

type Phase = 'idle' | 'confirm' | 'photo' | 'reading' | 'done';

/** «قراءة العلبة»: صورة ⇒ قص اختياري ⇒ تحسين (رمادي + تباين) ⇒ قراءة على الجهاز ⇒ استخراج بالأنماط. */
export function BoxReader({ onFields, onLine }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [progress, setProgress] = useState<{ p: number; stage: string }>({ p: 0, stage: '' });
  const [result, setResult] = useState<BoxFields | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [used, setUsed] = useState<Record<string, LineTarget>>({});
  const [err, setErr] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!file) return undefined;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  async function start() {
    setErr(null);
    setPhase((await isOcrReady()) ? 'photo' : 'confirm');
  }

  const rel = (e: PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  async function read() {
    if (!file) return;
    setPhase('reading');
    setErr(null);
    setProgress({ p: 0, stage: 'تجهيز الصورة…' });
    try {
      const img = await enhanceForOcr(file, crop);
      const text = await recognizeBox(img, ({ progress: p, stage: s }) =>
        setProgress({ p, stage: s === 'read' ? 'جارٍ قراءة النص…' : 'جارٍ تجهيز محرك القراءة…' }),
      );
      const f = extractBoxFields(text);
      setResult(f);
      setUsed({});
      onFields(f);
      setPhase('done');
    } catch {
      setErr(navigator.onLine === false ? 'ملفات القراءة غير محمّلة بعد، وتحتاج اتصالًا بالإنترنت أول مرة فقط.' : 'تعذّرت القراءة. جرّب صورة أوضح أو اكتب البيانات.');
      setPhase('photo');
    }
  }

  if (phase === 'idle') {
    return (
      <Button variant="secondary" onClick={() => void start()}>
        <Icon n="scantext" /> قراءة العلبة
      </Button>
    );
  }

  if (phase === 'confirm') {
    return (
      <div className="card warnbox form" role="dialog" aria-label="تحميل ملفات القراءة">
        <p>
          قراءة العلبة تعمل على جهازك بدون إنترنت، لكنها تحتاج تحميل ملفات القراءة (العربية والإنجليزية) <b>مرة واحدة فقط</b>، وحجمها نحو{' '}
          <b>{OCR_DOWNLOAD_MB} ميجابايت</b>. يُفضَّل استخدام شبكة واي فاي.
        </p>
        <div className="row">
          <Button onClick={() => setPhase('photo')}>موافق، متابعة</Button>
          <Button variant="secondary" onClick={() => setPhase('idle')}>ليس الآن</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="form">
      <SourceBtns label="صورة العلبة (وجه البيانات: الاسم والصلاحية والتشغيلة)" onFiles={(fs) => { setFile(fs[0]); setCrop(null); setResult(null); setPhase('photo'); }} busy={phase === 'reading'} />
      {url && phase !== 'done' && (
        <>
          <div
            ref={stage}
            className="ocr-stage"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = rel(e);
              setCrop(null);
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const p = rel(e);
              const s = drag.current;
              setCrop({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
            }}
            onPointerUp={() => { drag.current = null; }}
          >
            <img src={url} alt="صورة العلبة" draggable={false} />
            {crop && crop.w > 0.02 && (
              <span className="ocr-crop" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} />
            )}
          </div>
          <p className="muted">
            <Icon n="crop" size={16} /> اختياري: اسحب بإصبعك على الصورة لتحديد جزء البيانات فقط، فتصبح القراءة أدق.
            {crop && (
              <button type="button" className="btn-link" onClick={() => setCrop(null)}> إلغاء التحديد</button>
            )}
          </p>
          {phase === 'reading' ? (
            <div className="form" role="status">
              <span>{progress.stage}</span>
              <div className="ocr-progress"><i style={{ width: `${Math.round(progress.p * 100)}%` }} /></div>
            </div>
          ) : (
            <Button onClick={() => void read()}><Icon n="scantext" color="#ffffff" /> قراءة البيانات</Button>
          )}
        </>
      )}
      {err && <p role="alert" className="field-err">{err}</p>}

      {phase === 'done' && result && (
        <>
          <section className="ocr-found" aria-label="ما تمت قراءته">
            {FOUND_LABELS.filter(([k]) => result[k]).map(([k, l]) => (
              <div key={k} className="kvr">
                <span>{l}</span>
                <b dir="ltr">{String(result[k])}</b>
              </div>
            ))}
            {!FOUND_LABELS.some(([k]) => result[k]) && <p className="muted">لم تُستخرج بيانات تلقائيًا. اختر من السطور التالية أو اكتب البيانات.</p>}
            <p className="muted">ما قُرئ تلقائيًا وُضع في خاناته بالأسفل. راجعه قبل الحفظ.</p>
          </section>
          {result.leftovers.length > 0 && (
            <>
              <p><b>سطور أخرى من العلبة:</b> اضغط على السطر ثم اختر خانته.</p>
              <div className="ocr-lines">
                {result.leftovers.map((line) => (
                  <button
                    key={line}
                    type="button"
                    className={`ocr-line${used[line] ? ' used' : ''}`}
                    aria-pressed={active === line}
                    onClick={() => setActive(active === line ? null : line)}
                  >
                    {line}
                  </button>
                ))}
              </div>
              {active && (
                <div className="ocr-assign" role="group" aria-label={`ضع «${active}» في`}>
                  {TARGETS.map(([t, l]) => (
                    <Button
                      key={t}
                      variant="secondary"
                      onClick={() => {
                        onLine(t, active);
                        setUsed({ ...used, [active]: t });
                        setActive(null);
                      }}
                    >
                      {l}
                    </Button>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="row">
            <Button variant="secondary" onClick={() => { setPhase('photo'); setResult(null); }}>قراءة صورة أخرى</Button>
          </div>
        </>
      )}
    </div>
  );
}
