// زرار التحديث: الـ Service Worker بيحمّل النسخة الجديدة في الخلفية، والتطبيق يعرض «تحديث متاح» ويستنى موافقتك.
import { useRegisterSW } from 'virtual:pwa-register/preact';
import { createContext, useContext, useState } from 'react';

let registration: ServiceWorkerRegistration | undefined;

export type CheckResult = 'idle' | 'checking' | 'latest' | 'found' | 'offline' | 'unsupported';

/** يتنادى مرة واحدة بس في AppShell؛ باقي الصفحات تستخدم useUpdate() */
export function useAppUpdate() {
  const { needRefresh: nr, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, r) {
      registration = r;
      // فحص تلقائي كل ساعة لو التطبيق مفتوح
      if (r) setInterval(() => { if (navigator.onLine) r.update().catch(() => undefined); }, 60 * 60 * 1000);
    },
  });
  const needRefresh = nr[0] as boolean;
  const setNeedRefresh = nr[1] as unknown as (v: boolean) => void;
  const [check, setCheck] = useState<CheckResult>('idle');

  async function checkNow(): Promise<void> {
    if (!registration) { setCheck('unsupported'); return; }
    if (!navigator.onLine) { setCheck('offline'); return; }
    setCheck('checking');
    try {
      await registration.update();
      const waiting = registration.waiting || registration.installing;
      setCheck(waiting ? 'found' : 'latest');
      if (waiting) setNeedRefresh(true);
    } catch {
      setCheck('offline');
    }
  }

  return {
    needRefresh,
    applyUpdate: () => updateServiceWorker(true),
    dismiss: () => setNeedRefresh(false),
    check,
    checkNow,
  };
}

export type AppUpdate = ReturnType<typeof useAppUpdate>;
export const UpdateContext = createContext<AppUpdate | null>(null);
export function useUpdate(): AppUpdate | null {
  return useContext(UpdateContext);
}
