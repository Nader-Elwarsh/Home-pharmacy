import { useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorLine, Loading, SelectField, TextAreaField, TextField } from '@/components/Fields';
import { Icon } from '@/components/Icon';
import { LocationField } from '@/components/input/LocationField';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { CONTACT_KINDS, CONTACT_LABELS, EMPTY_CONTACT, type ContactInput, type ContactKind } from '@/core/domain/healthRules';
import { anyMatch } from '@/core/domain/searchKey';
import { addContact, archiveContact, listContacts, setContactMap, setFavorite, type ContactRow } from '@/core/services/directoryService';
import { useLoader } from '@/hooks/useLoader';
import { useSubmit } from '@/hooks/useSubmit';

const KIND_COLORS: Record<ContactKind, string> = {
  doctor: '#2a62c9',
  clinic: '#6d28d9',
  pharmacy: '#0f8a7e',
  lab: '#c0266e',
};

function ContactCard({ c, reload }: { c: ContactRow; reload: () => void }) {
  const [locOpen, setLocOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function saveMap(url: string) {
    try {
      await setContactMap(c.id, url);
      setErr(null);
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'تعذّر الحفظ');
    }
  }
  return (
    <li className="strip-card" style={{ '--strip': KIND_COLORS[c.kind] } as Record<string, string>}>
      <div className="strip-head">
        <div>
          <b>{c.name}</b>
          {c.specialty && <span className="muted" style={{ display: 'block' }}>{c.specialty}</span>}
        </div>
        <div className="tags">
          {c.favorite && <span title="مفضلة"><Icon n="star" size={18} /></span>}
          <StatusBadge kind="info" label={c.kindLabel} />
          {c.delivery && <StatusBadge kind="ok" label="توصيل" />}
        </div>
      </div>
      <div className="strip-meta">
        {c.address && <span>{c.address}</span>}
        {c.hours && <span>المواعيد: {c.hours}</span>}
        {c.fee && <span>الكشف: {c.fee}</span>}
        {c.phone && <span dir="ltr">{c.phone}</span>}
      </div>
      {c.notes && <p className="muted">{c.notes}</p>}
      <div className="card-acts">
        {c.phone && <a className="btn btn-secondary btn-link" href={`tel:${c.phone.replace(/\s/g, '')}`}><Icon n="phone" /> اتصال</a>}
        {c.whatsappUrl && <a className="btn btn-secondary btn-link" href={c.whatsappUrl} target="_blank" rel="noreferrer"><Icon n="chat" /> واتساب</a>}
        {c.mapUrl ? (
          <a className="btn btn-secondary btn-link" href={c.mapUrl} target="_blank" rel="noreferrer"><Icon n="pin" /> الخريطة</a>
        ) : (
          <Button variant="secondary" onClick={() => setLocOpen(!locOpen)}><Icon n="pin" /> تحديد الموقع</Button>
        )}
        <Button variant="secondary" onClick={async () => { await setFavorite(c.id, !c.favorite); reload(); }}>
          <Icon n="star" /> {c.favorite ? 'إزالة من المفضلة' : 'مفضلة'}
        </Button>
        <details className="tuck">
          <summary aria-label="خيارات">⋯</summary>
          {c.mapUrl && <button type="button" className="btn-link" onClick={() => setLocOpen(true)}>تغيير الموقع</button>}
          <button type="button" className="btn-link" onClick={async () => { if (window.confirm('حذف الجهة من دليلك؟')) { await archiveContact(c.id); reload(); } }}>حذف</button>
        </details>
      </div>
      {locOpen && <LocationField value={c.mapUrl ?? ''} onChange={(u) => void saveMap(u)} hint="الصق لينك الموقع، أو «موقعي الحالي» إن كنت عندهم." />}
      <ErrorLine message={err} />
    </li>
  );
}

export function ContactsPage() {
  const { state, reload } = useLoader(async () => listContacts(), []);
  const [f, setF] = useState<ContactInput>(EMPTY_CONTACT);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | ContactKind>('all');
  const { busy, error, run } = useSubmit();
  const set = (k: keyof ContactInput) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const all = state.status === 'ready' ? state.data : [];
  const rows = all.filter((c) => (kind === 'all' || c.kind === kind) && anyMatch([c.name, c.specialty, c.address, c.phone, c.notes], query));

  return (
    <>
      <PageHeader title="دليلي" subtitle="أطباء وعيادات وصيدليات ومعامل تتعامل معها. بياناتك أنت، ولا يوصي بها التطبيق." />
      <details className="card add-panel">
        <summary>+ إضافة جهة</summary>
        <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await run(() => addContact(f))) { setF(EMPTY_CONTACT); reload(); } }}>
          <SelectField label="النوع" value={f.kind} onChange={set('kind')} options={CONTACT_KINDS.map((k) => ({ value: k, label: CONTACT_LABELS[k] }))} />
          <TextField label="الاسم" value={f.name} onChange={set('name')} />
          {f.kind === 'doctor' && <TextField label="التخصص" value={f.specialty} onChange={set('specialty')} />}
          <TextField label="الهاتف" value={f.phone} onChange={set('phone')} inputMode="tel" />
          <TextField label="واتساب (إن كان مختلفًا عن الهاتف)" value={f.whatsapp} onChange={set('whatsapp')} inputMode="tel" />
          <TextField label="العنوان" value={f.address} onChange={set('address')} />
          <div className="field-box">
            <span>الموقع على الخريطة</span>
            <LocationField value={f.mapUrl} onChange={set('mapUrl')} hint="الصق لينك الموقع من واتساب أو خرائط جوجل، أو «موقعي الحالي» إن كنت عندهم." />
          </div>
          <TextField label="مواعيد العمل" value={f.hours} onChange={set('hours')} />
          {(f.kind === 'doctor' || f.kind === 'clinic') && <TextField label="سعر الكشف" value={f.fee} onChange={set('fee')} />}
          {f.kind === 'pharmacy' && (
            <label className="check">
              <input type="checkbox" checked={f.delivery} onChange={(e) => setF({ ...f, delivery: e.currentTarget.checked })} />
              توصيل للمنازل
            </label>
          )}
          <TextAreaField label="ملاحظات" value={f.notes} onChange={set('notes')} maxLength={500} />
          <ErrorLine message={error} />
          <Button type="submit" disabled={busy}>حفظ</Button>
        </form>
      </details>

      {state.status === 'loading' && <Loading />}
      {state.status === 'ready' && all.length > 0 && (
        <>
          <div className="form">
            <input type="search" id="contacts-search" aria-label="بحث في الدليل" placeholder="ابحث بالاسم أو التخصص أو العنوان" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
          </div>
          <div className="chips" role="group" aria-label="تصفية الدليل">
            {(['all', ...CONTACT_KINDS] as const).map((k) => (
              <Button key={k} variant={kind === k ? 'primary' : 'secondary'} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === 'all' ? 'الكل' : CONTACT_LABELS[k]} <small>{k === 'all' ? all.length : all.filter((c) => c.kind === k).length}</small>
              </Button>
            ))}
          </div>
        </>
      )}
      {state.status === 'ready' && all.length === 0 && <section className="card"><p className="muted">الدليل فارغ. أضف طبيبك أو صيدليتك.</p></section>}
      {state.status === 'ready' && all.length > 0 && rows.length === 0 && <p className="muted">لا توجد نتائج مطابقة.</p>}
      <ul className="plain-list card-list">
        {rows.map((c) => <ContactCard key={c.id} c={c} reload={reload} />)}
      </ul>
    </>
  );
}
