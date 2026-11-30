import { Link } from 'react-router-dom';
import { ErrorLine, Loading } from '@/components/Fields';
import { PageHeader } from '@/components/PageHeader';
import { listProfileOptions } from '@/core/services/healthService';
import { useLoader } from '@/hooks/useLoader';

export function HealthPage() {
  const { state } = useLoader(async () => {
    const p = await listProfileOptions();
    return p.length ? p : null;
  }, []);

  return (
    <>
      <PageHeader title="الصحة" subtitle="سجل كل فرد: زيارات، مستندات، روشتات، علاجات" />
      {state.status === 'loading' && <Loading />}
      {state.status === 'error' && <ErrorLine message={state.message} />}
      {state.status === 'empty' && (
        <section className="card">
          <p>أضف أفراد الأسرة أولًا.</p>
          <Link to="/family">الذهاب إلى صفحة الأسرة</Link>
        </section>
      )}
      {state.status === 'ready' && (
        <section className="card">
          <h2>اختر فردًا لفتح ملفه</h2>
          <div className="item-list">
            {state.data.map((p) => (
              <Link key={p.id} className="member-row" to={`/health/${p.id}`}>
                <span className="avatar">{p.name.trim().charAt(0)}</span>
                <b style={{ flex: 1 }}>{p.name}</b>
                <span className="muted">زيارات · روشتات · تحاليل ←</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="quick">
        <Link to="/treatments" className="btn btn-secondary btn-link">جرعات اليوم والعلاجات</Link>
        <Link to="/appointments" className="btn btn-secondary btn-link">المواعيد والمهام</Link>
      </div>
    </>
  );
}
