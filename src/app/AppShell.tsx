import { Link, NavLink, Outlet } from 'react-router-dom';
import { Icon, Logo } from '@/components/Icon';
import { NAV_ITEMS } from './navigation';
import { UpdateContext, useAppUpdate } from './useAppUpdate';

export function AppShell() {
  const upd = useAppUpdate();
  return (
    <UpdateContext.Provider value={upd}>
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-logo"><Logo /></span>
          <Link to="/" className="brand-text">
            <b>صيدلية البيت</b>
            <small>ملف الأسرة الدوائي والصحي</small>
          </Link>
          <Link to="/settings" className="head-btn" aria-label="الإعدادات">
            <Icon n="gear" color="#ffffff" />
          </Link>
        </div>
      </header>
      <div className="app-body">
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              <Icon n={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      {upd.needRefresh && (
        <div className="update-bar" role="status">
          <Icon n="refresh" color="#ffffff" />
          <span>فيه تحديث جديد للتطبيق</span>
          <button type="button" className="btn" onClick={upd.applyUpdate}>تحديث الآن</button>
        </div>
      )}
    </div>
    </UpdateContext.Provider>
  );
}
