import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';

const LINKS = [
  { to: '/appointments', label: 'المواعيد والمهام', icon: 'calendar', g: 'g-purple' },
  { to: '/shopping', label: 'قائمة المشتريات', icon: 'cart', g: 'g-orange' },
  { to: '/contacts', label: 'دليلي (أطباء وصيدليات)', icon: 'book', g: 'g-sea' },
  { to: '/report', label: 'تقرير الأدوية', icon: 'report', g: 'g-gray' },
  { to: '/backup', label: 'النسخ الاحتياطي والاستعادة', icon: 'backup', g: 'g-blue' },
  { to: '/settings', label: 'الإعدادات', icon: 'gear', g: 'g-gray' },
];

export function MorePage() {
  return (
    <>
      <PageHeader title="المزيد" />
      <section className="card link-list">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to}>
            <i className={l.g}><Icon n={l.icon} size={20} color="#ffffff" /></i>
            <span>{l.label}</span>
          </Link>
        ))}
      </section>
      <section className="card">
        <h2>قريبًا</h2>
        <p className="muted">الحسابات والمزامنة بين الأجهزة، ومشاركة الأسرة، والدليل العام للأدوية.</p>
      </section>
    </>
  );
}
