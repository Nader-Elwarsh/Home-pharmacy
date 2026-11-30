import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { ErrorLine, Loading } from '@/components/Fields';
import { FilePicker } from '@/components/FilePicker';
import { Icon } from '@/components/Icon';
import { scanBarcode, scanOk } from '@/components/input/voiceCore';
import { PageHeader } from '@/components/PageHeader';
import type { BoxFields } from '@/core/domain/boxText';
import {
  EMPTY_BATCH_INPUT,
  EMPTY_ITEM_INPUT,
  previewUnitsPerPack,
  type BatchInput,
  type ItemInput,
} from '@/core/domain/inventoryRules';
import { fillFromCatalog, lookupBarcode, type CatalogField } from '@/core/services/catalogService';
import { listProfileOptions } from '@/core/services/healthService';
import { addItemPhotos, createItem } from '@/core/services/inventoryService';
import { useLoader } from '@/hooks/useLoader';
import { useSubmit } from '@/hooks/useSubmit';
import { BatchFields } from './BatchFields';
import { BoxReader, type LineTarget } from './BoxReader';
import { ItemFields } from './ItemFields';

type ScanNote = { kind: 'found' | 'new' | 'exists' | 'bad'; text: string; itemId?: string } | null;

export function NewItemPage() {
  const navigate = useNavigate();
  const { state } = useLoader(async () => ({ profiles: await listProfileOptions() }), []);
  const [item, setItem] = useState<ItemInput>(EMPTY_ITEM_INPUT);
  const [batch, setBatch] = useState<BatchInput>(EMPTY_BATCH_INPUT);
  const [withBatch, setWithBatch] = useState(true);
  const [photos, setPhotos] = useState<File[]>([]);
  const [filled, setFilled] = useState<CatalogField[]>([]);
  const [fromBox, setFromBox] = useState<Array<keyof BatchInput>>([]);
  const [note, setNote] = useState<ScanNote>(null);
  const looked = useRef('');
  const { busy, error, setError, run } = useSubmit();

  /** بعد قراءة الباركود: من «دليل الأدوية» لو معروف. */
  async function onBarcode(code: string) {
    // نفس الباركود اتدوّر عليه قبل كده (ترك الخانة أكتر من مرة) ⇒ مفيش داعي
    if (code === looked.current) return;
    looked.current = code;
    setError(null);
    const hit = await lookupBarcode(code);
    if (!hit) {
      setItem((v) => ({ ...v, barcode: code }));
      setNote({ kind: 'bad', text: 'الرقم المقروء ليس باركود دواء صالحًا. تأكد منه في خانة الباركود.' });
      return;
    }
    if (hit.existingItemId) {
      setItem((v) => ({ ...v, barcode: hit.barcode }));
      setNote({ kind: 'exists', text: `هذا الدواء مسجل في الخزانة باسم «${hit.existingName}».`, itemId: hit.existingItemId });
      return;
    }
    if (hit.data) {
      const r = fillFromCatalog({ ...item, barcode: hit.barcode }, hit.data);
      setItem(r.value);
      setFilled(r.filled);
      setNote({ kind: 'found', text: 'تم ملء البيانات من دليل الأدوية على جهازك. راجعها ثم أكمل الصلاحية والكمية.' });
      return;
    }
    setItem((v) => ({ ...v, barcode: hit.barcode }));
    setNote({ kind: 'new', text: 'باركود جديد على دليلك. جرّب «قراءة العلبة» أو اكتب البيانات، وسيُحفظ في الدليل للمرة القادمة.' });
  }

  async function scanNow() {
    const c = await scanBarcode();
    if (c) await onBarcode(c);
  }

  /** القيم المستخرجة من العلبة: بتتحط في الخانات الفاضية بس (مابتمسحش اللي المستخدم أو الدليل كتبه). */
  function onBoxFields(f: BoxFields) {
    setItem((v) => {
      const next = { ...v };
      if (f.strength && !v.strength.trim()) next.strength = f.strength;
      if (f.dosageForm && !v.dosageForm.trim()) next.dosageForm = f.dosageForm;
      if (f.baseUnit && f.dosageForm && (v.baseUnit === EMPTY_ITEM_INPUT.baseUnit || !v.baseUnit.trim())) next.baseUnit = f.baseUnit;
      if (f.unitsPerPack && (v.unitsPerPack === '1' || !v.unitsPerPack.trim())) next.unitsPerPack = f.unitsPerPack;
      return next;
    });
    const got: Array<keyof BatchInput> = [];
    const nextBatch = { ...batch };
    if (f.expiry && !batch.expiry.trim()) { nextBatch.expiry = f.expiry; got.push('expiry'); }
    if (f.production && !batch.productionDate.trim()) { nextBatch.productionDate = f.production; got.push('productionDate'); }
    if (f.batchNo && !batch.batchNo.trim()) { nextBatch.batchNo = f.batchNo; got.push('batchNo'); }
    setBatch(nextBatch);
    if (f.expiry || f.batchNo) setWithBatch(true);
    setFromBox((x) => [...x, ...got]);
  }

  function onLine(target: LineTarget, text: string) {
    setItem((v) => ({ ...v, [target]: text }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    let newId = '';
    const ok = await run(async () => {
      newId = await createItem(item, withBatch ? batch : null);
      await addItemPhotos(newId, photos);
    });
    if (ok) navigate(`/cabinet/${newId}`);
  }

  return (
    <>
      <PageHeader title="إضافة دواء" />
      <p>
        <Link to="/cabinet" className="back">→ الخزانة</Link>
      </p>
      {state.status === 'loading' && <Loading />}
      {state.status !== 'loading' && (
        <form onSubmit={onSubmit} className="form">
          <section className="card form" aria-labelledby="cam-title">
            <h2 id="cam-title">إضافة سريعة بالكاميرا</h2>
            <div className="cam-steps">
              <div className="cam-step">
                <span className="num">1</span>
                <div className="body">
                  <b>مسح الباركود</b>
                  <span className="muted">إن كان الدواء في دليل الأدوية على جهازك تُملأ البيانات وحدها.</span>
                  {scanOk() ? (
                    <Button variant="secondary" onClick={() => void scanNow()}>
                      <Icon n="barcode" /> مسح الباركود
                    </Button>
                  ) : (
                    <span className="muted">مسح الباركود بالكاميرا غير مدعوم في هذا المتصفح. اكتب الرقم في خانة الباركود.</span>
                  )}
                  {note && (
                    <p role="status" className={note.kind === 'found' ? 'autosave-note' : 'muted'}>
                      {note.text}{' '}
                      {note.itemId && <Link to={`/cabinet/${note.itemId}?addBatch=1`}>إضافة عبوة له</Link>}
                    </p>
                  )}
                </div>
              </div>
              <div className="cam-step">
                <span className="num">2</span>
                <div className="body">
                  <b>قراءة العلبة</b>
                  <span className="muted">قراءة على الجهاز للصلاحية والتشغيلة والتركيز والشكل وعدد الوحدات.</span>
                  <BoxReader onFields={onBoxFields} onLine={onLine} />
                </div>
              </div>
              <div className="cam-step">
                <span className="num">3</span>
                <div className="body">
                  <b>الكتابة أو الميكروفون</b>
                  <span className="muted">إن لم تكن القراءة واضحة: اكتب في الخانات أو اضغط الميكروفون داخل أي خانة.</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card form">
            <h2>بيانات الدواء</h2>
            <ItemFields
              value={item}
              onChange={(v) => { setItem(v); }}
              profiles={state.status === 'ready' ? state.data.profiles : []}
              filled={filled}
              onBarcode={(c) => void onBarcode(c)}
            />
          </section>

          <section className="card form">
            <h2>صور الدواء (اختياري)</h2>
            <FilePicker files={photos} onChange={setPhotos} accept="image/jpeg,image/png,image/webp" onProblem={setError} />
          </section>

          <section className="card form">
            <label className="check">
              <input type="checkbox" checked={withBatch} onChange={(e) => setWithBatch(e.currentTarget.checked)} />
              تسجيل الكمية وتاريخ الصلاحية الآن
            </label>
            {withBatch && (
              <BatchFields
                value={batch}
                onChange={setBatch}
                unitsPerPack={previewUnitsPerPack(item.unitsPerPack)}
                baseUnit={item.baseUnit.trim() || 'وحدة'}
                fromBox={fromBox}
              />
            )}
          </section>

          <ErrorLine message={error} />
          <Button type="submit" disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ'}
          </Button>
        </form>
      )}
    </>
  );
}
