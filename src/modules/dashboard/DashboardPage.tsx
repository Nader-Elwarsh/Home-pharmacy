import { Link } from 'react-router-dom';
import { ErrorLine, Loading } from '@/components/Fields';
import { Icon } from '@/components/Icon';
import { StatusBadge } from '@/components/StatusBadge';
import { DOSE_STATUS_LABELS } from '@/core/domain/schedule';
import { loadDashboard, type AlertItem } from '@/core/services/dashboardService';
import { setDose, type DoseRow } from '@/core/services/treatmentService';
import { useLoader } from '@/hooks/useLoader';
import { useLocalDbStatus } from './useLocalDbStatus';

export function greeting(now = new Date()): string {
  const h = now.getHours();
  const g = h < 12 ? 'صباح الخير' : 'مساء الخير';
  return `${g} — ${now.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })}`;
}

function AlertList({ title, kind, items }: { title: string; kind: 'danger' | 'warning' | 'info'; items: AlertItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="card">
      <h2>
        <StatusBadge kind={kind} label={`${title} (${items.length})`} />
      </h2>
      <ul className="plain-list">
        {items.map((i) => (
          <li key={i.id}>
            <Link to={`/cabinet/${i.id}`}>{i.name}</Link> {i.detail && <span className="muted">— {i.detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

const TIME_CLASS: Record<string, string> = { taken: 'badge-ok', overdue: 'badge-danger', pending: 'badge-warning' };

function DoseLine({ d, onTaken }: { d: DoseRow; onTaken: () => void }) {
  return (
    <div className="dose-row">
      <span className={`dose-time badge ${TIME_CLASS[d.state] ?? ''}`} dir="ltr">{d.time}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: 'block' }}>{d.name}</b>
        <small className="muted">{d.profileName}</small>
      </div>
      {d.state === 'pending' || d.state === 'overdue' ? (
        <button type="button" className="btn btn-primary" onClick={onTaken}>أخذها</button>
      ) : (
        <span className="muted">{DOSE_STATUS_LABELS[d.state]}</span>
      )}
    </div>
  );
}

export function DashboardPage() {
  const db = useLocalDbStatus();
  const { state, reload } = useLoader(async () => loadDashboard(), []);

  async function taken(d: DoseRow) {
    await setDose(d, 'taken');
    reload();
  }

  const d = state.status === 'ready' ? state.data : null;
  const soon = d ? d.expired.length + d.expiringSoon.length : 0;
  const lacking = d ? d.empty.length + d.lowStock.length : 0;
  const dosesLeft = d ? d.doses.filter((x) => x.state === 'pending' || x.state === 'overdue').length : 0;

  return (
    <>
      <p className="muted" style={{ margin: '0 0 10px' }}>{greeting()}</p>

      {!db.loading && !db.ready && <StatusBadge kind="danger" label="تعذر فتح قاعدة البيانات المحلية" />}
      {state.status === 'loading' && <Loading />}
      {state.status === 'error' && <ErrorLine message={state.message} />}

      {d && !d.hasHousehold && (
        <section className="card">
          <h2>ابدأ من هنا</h2>
          <p>أنشئ منزلك وأضف أفراد الأسرة، ثم سجّل أدويتك.</p>
          <Link to="/family" className="btn btn-primary btn-link btn-wide">إنشاء المنزل</Link>
        </section>
      )}

      {d && d.hasHousehold && (
        <>
          {d.backupReminder && (
            <section className="card warnbox">
              {d.backupReminder} <Link to="/backup">النسخ الاحتياطي</Link>
            </section>
          )}

          <section className="card">
            <h2>يحتاج انتباهك</h2>
            <div className="tiles">
              <Link to="/treatments" className="tile t-ok">
                <Icon n="clock" />
                <b>{dosesLeft}</b>
                <small>جرعات متبقية اليوم</small>
              </Link>
              <button type="button" className="tile t-warn" onClick={() => document.getElementById('expiry')?.scrollIntoView({ behavior: 'smooth' })}>
                <Icon n="alert" />
                <b>{soon}</b>
                <small>صلاحية قريبة أو منتهية</small>
              </button>
              <Link to="/shopping" className="tile t-danger">
                <Icon n="box" />
                <b>{lacking}</b>
                <small>نواقص</small>
              </Link>
            </div>
          </section>

          <div className="quick">
            <Link to="/cabinet/new" className="btn btn-primary btn-link">+ دواء جديد</Link>
            <Link to="/health" className="btn btn-primary btn-link">+ روشتة</Link>
          </div>

          {d.doses.length > 0 && (
            <section className="card">
              <div className="head-row">
                <h2>جرعات اليوم</h2>
                <Link to="/treatments">الكل</Link>
              </div>
              {d.doses.map((x) => (
                <DoseLine key={x.slotKey} d={x} onTaken={() => void taken(x)} />
              ))}
            </section>
          )}

          <div className="sections">
            <Link to="/cabinet" className="sec-card">
              <i className="g-teal"><Icon n="cabinet" size={28} color="#ffffff" /></i>
              <b>الخزانة</b>
              <small>{d.itemCount} دواء</small>
            </Link>
            <Link to="/family" className="sec-card">
              <i className="g-blue"><Icon n="family" size={28} color="#ffffff" /></i>
              <b>الأسرة</b>
              <small>{d.profileCount} أفراد</small>
            </Link>
            <Link to="/treatments" className="sec-card">
              <i className="g-orange"><Icon n="pill" size={28} color="#ffffff" /></i>
              <b>العلاجات</b>
              <small>{d.activeTreatments} علاج جارٍ</small>
            </Link>
            <Link to="/health" className="sec-card">
              <i className="g-pink"><Icon n="health" size={28} color="#ffffff" /></i>
              <b>الصحة</b>
              <small>زيارات · تحاليل · روشتات</small>
            </Link>
            <Link to="/appointments" className="sec-card">
              <i className="g-purple"><Icon n="calendar" size={28} color="#ffffff" /></i>
              <b>المواعيد</b>
              <small>{d.appointments.length} هذا الأسبوع</small>
            </Link>
            <Link to="/shopping" className="sec-card">
              <i className="g-green"><Icon n="cart" size={28} color="#ffffff" /></i>
              <b>المشتريات</b>
              <small>{d.shoppingPending} مطلوب</small>
            </Link>
          </div>

          <div id="expiry">
            <AlertList title="منتهية الصلاحية" kind="danger" items={d.expired} />
            <AlertList title="قريبة الانتهاء" kind="warning" items={d.expiringSoon} />
            <AlertList title="كمية قليلة" kind="warning" items={d.lowStock} />
            <AlertList title="نفدت" kind="info" items={d.empty} />
          </div>

          {d.tasks.length > 0 && (
            <section className="card">
              <div className="head-row">
                <h2>مهام قريبة</h2>
                <Link to="/appointments">الكل</Link>
              </div>
              <ul className="plain-list">
                {d.tasks.map((t) => (
                  <li key={t.id}>{t.title}{t.dueDate && <span className="muted"> — حتى {t.dueDate}</span>}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <p className="safety">التطبيق لتنظيم أدويتك فقط: لا يشخّص ولا يصف علاجًا ولا يحدد جرعات. القرار للطبيب أو الصيدلي.</p>
    </>
  );
}
