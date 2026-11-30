import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { getThemeChoice, setThemeChoice, type ThemeChoice } from '@/app/theme';
import { useUpdate, type CheckResult } from '@/app/useAppUpdate';

const THEMES: { id: ThemeChoice; label: string; icon: string }[] = [
  { id: 'light', label: 'نهاري', icon: 'sun' },
  { id: 'dark', label: 'ليلي', icon: 'moon' },
  { id: 'auto', label: 'تلقائي', icon: 'auto' },
];

const CHECK_TEXT: Record<CheckResult, string> = {
  idle: '',
  checking: 'جارٍ البحث عن تحديث…',
  latest: 'أنت على آخر إصدار ✓',
  found: 'تم تنزيل تحديث جديد. اضغط «تحديث الآن».',
  offline: 'لا يوجد اتصال بالإنترنت الآن. التطبيق يعمل كالمعتاد.',
  unsupported: 'التحديث التلقائي غير متاح في هذا المتصفح. أعد تحميل الصفحة.',
};

export function SettingsPage() {
  const [theme, setTheme] = useState<ThemeChoice>(getThemeChoice());
  const upd = useUpdate();

  function pick(t: ThemeChoice) {
    setTheme(t);
    setThemeChoice(t);
  }

  return (
    <>
      <PageHeader title="الإعدادات" />

      <section className="card">
        <h2>المظهر</h2>
        <div className="seg" role="group" aria-label="المظهر">
          {THEMES.map((t) => (
            <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => pick(t.id)}>
              <Icon n={t.icon} size={18} color={theme === t.id ? '#ffffff' : undefined} />
              {t.label}
            </button>
          ))}
        </div>
        <p className="muted">«تلقائي» يتبع وضع الهاتف.</p>
      </section>

      <section className="card">
        <h2>التحديثات</h2>
        <div className="kvr"><span>الإصدار الحالي</span><b dir="ltr">{__APP_VERSION__}</b></div>
        {!upd ? null : upd.needRefresh ? (
          <button type="button" className="btn btn-primary btn-wide" onClick={upd.applyUpdate}>تحديث الآن</button>
        ) : (
          <button type="button" className="btn btn-primary btn-wide" onClick={upd.checkNow} disabled={upd.check === 'checking'}>
            البحث عن تحديث
          </button>
        )}
        {upd && CHECK_TEXT[upd.check] && <p className="muted" role="status">{CHECK_TEXT[upd.check]}</p>}
      </section>

      <section className="card">
        <h2>العمل بدون إنترنت</h2>
        <p className="muted">
          التطبيق يعمل بالكامل بدون إنترنت، وكل بياناتك محفوظة على هذا الجهاز. احفظ نسخة احتياطية بانتظام حتى لا تضيع إذا مسحت بيانات المتصفح.
        </p>
        <Link to="/backup" className="btn btn-secondary btn-link btn-wide">النسخ الاحتياطي والاستعادة</Link>
      </section>

      <section className="card">
        <h2>تثبيت التطبيق على الهاتف</h2>
        <p className="muted">من متصفح Chrome: القائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
      </section>

      <section className="card">
        <h2>تنبيه مهم</h2>
        <p className="muted">
          هذا التطبيق لتنظيم ما لديك من أدوية ومستندات فقط. لا يقدم تشخيصًا ولا يصف علاجًا ولا يحدد جرعات. أي قرار علاجي يعود للطبيب أو الصيدلي.
        </p>
      </section>
    </>
  );
}
