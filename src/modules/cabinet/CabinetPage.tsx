import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/Button';
import { InTools } from '@/components/input/InTools';
import { isoLtr } from '@/core/domain/report';
import { matchesQuery, type ItemRow } from '@/core/services/inventoryService';
import { AttachmentThumb } from '@/components/AttachmentView';
import { useCabinet } from './useCabinet';
import { Icon } from '@/components/Icon';
import { ITEM_STATUS } from './statusLabels';

type Filter = 'all' | 'expiring_soon' | 'expired' | 'empty' | 'low';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'expiring_soon', label: 'قريب الانتهاء' },
  { id: 'expired', label: 'منتهي' },
  { id: 'empty', label: 'نفد' },
  { id: 'low', label: 'كمية قليلة' },
];

function ItemCard({ item }: { item: ItemRow }) {
  const status = ITEM_STATUS[item.status];
  const kind = item.lowStock && status.kind === 'ok' ? 'warning' : status.kind;
  return (
    <li>
      <Link className={`med-card st-${kind}`} to={`/cabinet/${item.id}`}>
        <div className="bar" />
        <div className="med-body">
          <div className="med-thumb">
            {item.photoId ? <AttachmentThumb id={item.photoId} size={56} plain /> : <Icon n="pill" size={30} />}
          </div>
          <div className="med-meta">
            <b>{item.tradeName}</b>
            {(item.strength || item.dosageForm) && <small>{[isoLtr(item.strength), item.dosageForm].filter(Boolean).join(' · ')}</small>}
            {item.profileName && <small>لـ {item.profileName}</small>}
            <div className="tags">
              <span className="badge badge-ok">{item.qtyText}</span>
              {item.nearestExpiryText && <span className="badge badge-info">ينتهي {item.nearestExpiryText}</span>}
              {status.kind !== 'ok' && <StatusBadge kind={status.kind} label={status.label} />}
              {item.lowStock && <StatusBadge kind="warning" label="كمية قليلة" />}
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}

export function CabinetPage() {
  const { state } = useCabinet();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const items = state.status === 'ready' ? state.data.items : [];
  const visible = useMemo(
    () =>
      items.filter((i) => matchesQuery(i, query) && (filter === 'all' || (filter === 'low' ? i.lowStock : i.status === filter))),
    [items, query, filter],
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1>الخزانة</h1>
          <p className="muted">الأدوية والمستلزمات الطبية</p>
        </div>
        {state.status === 'ready' && <Link className="btn btn-primary btn-link" to="/cabinet/new">+ دواء</Link>}
      </div>

      {state.status === 'loading' && <StatusBadge kind="info" label="جارٍ التحميل" />}

      {state.status === 'error' && (
        <p role="alert">
          <StatusBadge kind="danger" label={state.message} />
        </p>
      )}

      {state.status === 'empty' && (
        <section className="card">
          <h2>أنشئ منزلك أولًا</h2>
          <p>تحتاج إلى منزل لتسجيل الأدوية فيه.</p>
          <Link to="/family">الذهاب إلى صفحة الأسرة</Link>
        </section>
      )}

      {state.status === 'ready' && (
        <>
          <div className="form">
            <InTools onScan={setQuery} scanTitle="بحث بالباركود">
              <input
                type="search"
                id="cabinet-search"
                aria-label="بحث"
                placeholder="ابحث بالاسم أو المادة الفعالة أو الشركة أو الباركود"
                value={query}
                onInput={(e) => setQuery(e.currentTarget.value)}
              />
            </InTools>
          </div>

          <div className="chips" role="group" aria-label="تصفية الأدوية">
            {FILTERS.map((f) => (
              <Button
                key={f.id}
                variant={filter === f.id ? 'primary' : 'secondary'}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label} <small>{f.id === 'all' ? items.length : items.filter((i) => (f.id === 'low' ? i.lowStock : i.status === f.id)).length}</small>
              </Button>
            ))}
          </div>

          {items.length === 0 ? (
            <section className="card">
              <p>لا توجد أدوية مسجلة بعد. اضغط "إضافة دواء" للبدء.</p>
            </section>
          ) : visible.length === 0 ? (
            <section className="card">
              <p>لا توجد نتائج مطابقة.</p>
            </section>
          ) : (
            <ul className="plain-list item-list">
              {visible.map((i) => (
                <ItemCard key={i.id} item={i} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
