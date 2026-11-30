import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { ErrorLine, Loading, SelectField, TextAreaField, TextField } from '@/components/Fields';
import { Icon } from '@/components/Icon';
import { ListSearch } from '@/components/input/ListSearch';
import { useContactPick } from '@/components/input/usePick';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { todayString } from '@/core/domain/dates';
import {
  APPT_KINDS,
  APPT_LABELS,
  EMPTY_APPT,
  EMPTY_SHOPPING,
  EMPTY_TASK,
  PRIORITIES,
  PRIORITY_LABELS,
  type ApptInput,
  type ShoppingInput,
  type TaskInput,
} from '@/core/domain/healthRules';
import { apptTone, dayText, relDay, TONE_COLORS } from '@/core/domain/planningView';
import { listProfileOptions } from '@/core/services/healthService';
import {
  addAppointment,
  addShopping,
  addTask,
  archiveAppointment,
  archiveShopping,
  archiveTask,
  listAppointments,
  listShopping,
  listTasks,
  setAppointmentStatus,
  setShoppingBought,
  setTaskDone,
  syncShortages,
  type ApptRow,
  type ShoppingRow,
  type TaskRow,
} from '@/core/services/planningService';
import { useLoader } from '@/hooks/useLoader';
import { useSubmit } from '@/hooks/useSubmit';

/** «⋯» فيها الحذف (مستخبي زي الورشة) */
function Tuck({ label, onDelete }: { label: string; onDelete: () => void }) {
  return (
    <details className="tuck">
      <summary aria-label="خيارات">⋯</summary>
      <button type="button" className="btn-link" onClick={() => { if (window.confirm(label)) onDelete(); }}>حذف</button>
    </details>
  );
}

function ApptForm({ onDone }: { onDone: () => void }) {
  const { state } = useLoader(async () => ({ p: await listProfileOptions() }), []);
  const docs = useContactPick(['doctor', 'clinic', 'lab'], 'doctor');
  const [f, setF] = useState<ApptInput>(EMPTY_APPT);
  const { busy, error, run } = useSubmit();
  const set = (k: keyof ApptInput) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  if (state.status !== 'ready') return <Loading />;
  return (
    <details className="card add-panel">
      <summary>+ إضافة موعد</summary>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => addAppointment({ ...f, time: '' }))) {
            setF(EMPTY_APPT);
            onDone();
          }
        }}
      >
        <SelectField label="الفرد" value={f.profileId} onChange={set('profileId')} emptyLabel="اختر" options={state.data.p.map((x) => ({ value: x.id, label: x.name }))} />
        <SelectField label="النوع" value={f.kind} onChange={set('kind')} options={APPT_KINDS.map((k) => ({ value: k, label: APPT_LABELS[k] }))} />
        <TextField label="العنوان" value={f.title} onChange={set('title')} placeholder="مثال: متابعة الضغط" />
        <TextField label="التاريخ" type="date" value={f.date} onChange={set('date')} />
        <ListSearch label="الطبيب أو الجهة (اختياري)" value={f.contactId} options={docs.options} onAdd={docs.onAdd} onChange={set('contactId')} addLabel="إلى دليلي" />
        <TextAreaField label="ملاحظات (اختياري)" value={f.notes} onChange={set('notes')} maxLength={500} />
        <ErrorLine message={error} />
        <Button type="submit" disabled={busy}>حفظ الموعد</Button>
      </form>
    </details>
  );
}

function ApptCard({ a, today, reload }: { a: ApptRow; today: string; reload: () => void }) {
  const tone = apptTone(a.date, a.status, today);
  return (
    <li className={`strip-card${a.status !== 'upcoming' ? ' done' : ''}`} style={{ '--strip': TONE_COLORS[tone] } as Record<string, string>}>
      <div className="strip-head">
        <div>
          <span className="strip-date"><Icon n="calendar" size={16} color="current" /> {dayText(a.date)}</span>
          <b style={{ display: 'block' }}>{a.title}</b>
        </div>
        {a.status === 'upcoming' ? <StatusBadge kind={tone === 'overdue' ? 'danger' : tone === 'today' ? 'warning' : 'info'} label={relDay(a.date, today)} /> : <StatusBadge kind={a.status === 'done' ? 'ok' : 'info'} label={a.status === 'done' ? 'تم' : 'ملغي'} />}
      </div>
      <div className="strip-meta">
        <span>{a.kindLabel}</span>
        {a.profileName && <span>{a.profileName}</span>}
        {a.contactName && <span>{a.contactName}</span>}
        {a.time && <span>{a.time}</span>}
      </div>
      {a.notes && <p className="muted">{a.notes}</p>}
      <div className="card-acts">
        {a.status === 'upcoming' && (
          <>
            <Button variant="secondary" onClick={async () => { await setAppointmentStatus(a.id, 'done'); reload(); }}><Icon n="check" /> تم</Button>
            <Button variant="secondary" onClick={async () => { await setAppointmentStatus(a.id, 'cancelled'); reload(); }}><Icon n="x" /> إلغاء</Button>
          </>
        )}
        <Tuck label="حذف الموعد؟" onDelete={async () => { await archiveAppointment(a.id); reload(); }} />
      </div>
    </li>
  );
}

function TaskForm({ onDone }: { onDone: () => void }) {
  const { state } = useLoader(async () => ({ p: await listProfileOptions() }), []);
  const [f, setF] = useState<TaskInput>(EMPTY_TASK);
  const { busy, error, run } = useSubmit();
  const set = (k: keyof TaskInput) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  if (state.status !== 'ready') return <Loading />;
  return (
    <details className="card add-panel">
      <summary>+ إضافة مهمة</summary>
      <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await run(() => addTask(f))) { setF(EMPTY_TASK); onDone(); } }}>
        <TextField label="المهمة (مثل: حجز موعد التحاليل)" value={f.title} onChange={set('title')} />
        <SelectField label="لـ (اختياري)" value={f.profileId} onChange={set('profileId')} emptyLabel="الجميع" options={state.data.p.map((x) => ({ value: x.id, label: x.name }))} />
        <TextField label="تاريخ الاستحقاق (اختياري)" type="date" clearable value={f.dueDate} onChange={set('dueDate')} />
        <ErrorLine message={error} />
        <Button type="submit" disabled={busy}>حفظ المهمة</Button>
      </form>
    </details>
  );
}

function TaskCard({ t, today, reload }: { t: TaskRow; today: string; reload: () => void }) {
  const tone = t.done ? 'done' : t.dueDate ? apptTone(t.dueDate, 'upcoming', today) : 'later';
  return (
    <li className={`strip-card${t.done ? ' done' : ''}`} style={{ '--strip': TONE_COLORS[tone] } as Record<string, string>}>
      <label className="check">
        <input type="checkbox" checked={t.done} onChange={async (e) => { await setTaskDone(t.id, e.currentTarget.checked); reload(); }} />
        <b style={t.done ? { textDecoration: 'line-through' } : undefined}>{t.title}</b>
      </label>
      <div className="strip-meta">
        {t.profileName && <span>{t.profileName}</span>}
        {t.dueDate && <span>حتى {dayText(t.dueDate)}{!t.done && ` (${relDay(t.dueDate, today)})`}</span>}
        <Tuck label="حذف المهمة؟" onDelete={async () => { await archiveTask(t.id); reload(); }} />
      </div>
    </li>
  );
}

export function AppointmentsPage() {
  const appts = useLoader(async () => listAppointments(), []);
  const tasks = useLoader(async () => listTasks(), []);
  const today = todayString();
  const list = appts.state.status === 'ready' ? appts.state.data : [];
  const upcoming = list.filter((a) => a.status === 'upcoming');
  const past = list.filter((a) => a.status !== 'upcoming').reverse();
  return (
    <>
      <PageHeader title="المواعيد والمهام" />
      <Link to="/health" className="back">→ الصحة</Link>
      <ApptForm onDone={appts.reload} />
      <section aria-labelledby="appts-title">
        <h2 id="appts-title" className="group-title">المواعيد القادمة</h2>
        {appts.state.status === 'ready' && upcoming.length === 0 && <p className="muted">لا توجد مواعيد قادمة.</p>}
        <ul className="plain-list card-list">
          {upcoming.map((a) => <ApptCard key={a.id} a={a} today={today} reload={appts.reload} />)}
        </ul>
        {past.length > 0 && (
          <details>
            <summary>المواعيد السابقة ({past.length})</summary>
            <ul className="plain-list card-list">
              {past.map((a) => <ApptCard key={a.id} a={a} today={today} reload={appts.reload} />)}
            </ul>
          </details>
        )}
      </section>
      <TaskForm onDone={tasks.reload} />
      <section aria-labelledby="tasks-title">
        <h2 id="tasks-title" className="group-title">المهام</h2>
        {tasks.state.status === 'ready' && tasks.state.data.length === 0 && <p className="muted">لا توجد مهام.</p>}
        {tasks.state.status === 'ready' && (
          <ul className="plain-list card-list">
            {tasks.state.data.map((t) => <TaskCard key={t.id} t={t} today={today} reload={tasks.reload} />)}
          </ul>
        )}
      </section>
    </>
  );
}

function ShoppingCard({ s, reload }: { s: ShoppingRow; reload: () => void }) {
  const navigate = useNavigate();
  const color = s.bought ? TONE_COLORS.done : s.priority === 'high' ? TONE_COLORS.overdue : TONE_COLORS.soon;
  async function bought() {
    await setShoppingBought(s.id, true);
    // دواء من الخزانة ⇒ افتح إضافة عبوة على طول
    if (s.itemId) navigate(`/cabinet/${s.itemId}?addBatch=1`);
    else reload();
  }
  return (
    <li className={`strip-card${s.bought ? ' done' : ''}`} style={{ '--strip': color } as Record<string, string>}>
      <div className="strip-head">
        <b style={s.bought ? { textDecoration: 'line-through' } : undefined}>{s.name}{s.qty && ` × ${s.qty}`}</b>
        {!s.bought && s.priority === 'high' && <StatusBadge kind="warning" label={s.priorityLabel} />}
        {s.bought && <StatusBadge kind="ok" label="تم الشراء" />}
      </div>
      <div className="strip-meta">
        {s.reason && <span>{s.reason}</span>}
        {s.profileName && <span>{s.profileName}</span>}
        {s.itemId && <span>من الخزانة</span>}
      </div>
      <div className="card-acts">
        {!s.bought ? (
          <Button variant="secondary" onClick={() => void bought()}><Icon n="check" /> اتشرى{s.itemId ? ' (إضافة عبوة)' : ''}</Button>
        ) : (
          <Button variant="secondary" onClick={async () => { await setShoppingBought(s.id, false); reload(); }}>إرجاع للقائمة</Button>
        )}
        {s.itemId && <Link className="btn btn-secondary btn-link" to={`/cabinet/${s.itemId}`}><Icon n="pill" /> الدواء</Link>}
        <Tuck label="حذف من القائمة؟" onDelete={async () => { await archiveShopping(s.id); reload(); }} />
      </div>
    </li>
  );
}

export function ShoppingPage() {
  const list = useLoader(async () => listShopping(), []);
  const { state } = useLoader(async () => ({ p: await listProfileOptions() }), []);
  const [f, setF] = useState<ShoppingInput>(EMPTY_SHOPPING);
  const [synced, setSynced] = useState(0);
  const { busy, error, run } = useSubmit();
  const set = (k: keyof ShoppingInput) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  // النواقص من الخزانة (نفد / كمية قليلة) بتتضاف لوحدها أول ما الصفحة تتفتح
  useEffect(() => {
    void syncShortages().then((n) => {
      if (n > 0) {
        setSynced(n);
        list.reload();
      }
    }).catch(() => undefined);
  }, []);
  const rows = list.state.status === 'ready' ? list.state.data : [];
  const pending = rows.filter((r) => !r.bought);
  const done = rows.filter((r) => r.bought);
  return (
    <>
      <PageHeader title="قائمة المشتريات" subtitle="النواقص من الخزانة تُضاف تلقائيًا. لا يتم أي شراء من التطبيق." />
      {synced > 0 && <p role="status" className="autosave-note">أُضيف {synced} من نواقص الخزانة.</p>}
      <details className="card add-panel">
        <summary>+ إضافة صنف</summary>
        <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await run(() => addShopping(f))) { setF(EMPTY_SHOPPING); list.reload(); } }}>
          <TextField label="اسم الصنف" value={f.name} onChange={set('name')} />
          <TextField label="الكمية (اختياري)" value={f.qty} onChange={set('qty')} />
          <SelectField label="لـ (اختياري)" value={f.profileId} onChange={set('profileId')} emptyLabel="للمنزل" options={(state.status === 'ready' ? state.data.p : []).map((x) => ({ value: x.id, label: x.name }))} />
          <SelectField label="الأولوية" value={f.priority} onChange={set('priority')} options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))} />
          <ErrorLine message={error} />
          <Button type="submit" disabled={busy}>إضافة</Button>
        </form>
      </details>
      {list.state.status === 'loading' && <Loading />}
      {list.state.status === 'ready' && rows.length === 0 && <section className="card"><p className="muted">القائمة فارغة.</p></section>}
      <ul className="plain-list card-list">
        {pending.map((s) => <ShoppingCard key={s.id} s={s} reload={list.reload} />)}
      </ul>
      {done.length > 0 && (
        <details>
          <summary>تم شراؤه ({done.length})</summary>
          <ul className="plain-list card-list">
            {done.map((s) => <ShoppingCard key={s.id} s={s} reload={list.reload} />)}
          </ul>
        </details>
      )}
    </>
  );
}
