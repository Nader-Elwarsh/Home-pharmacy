// أزرار جوه الخانة نفسها (نسخة من VoiceScan.jsx في «الورشة الفنية»): الباركود في آخر الخانة،
// والميكروفون العام (micPass) بيقف جنبه جوه نفس الخانة. المتصفح مايدعمش الأداة ⇒ الخانة زي ما هي.
import { useState, type ReactNode } from 'react';
import { Icon } from '../Icon';
import { scanBarcode, scanOk } from './voiceCore';

export function ScanBtn({ onCode, title = 'قراءة باركود بالكاميرا' }: { onCode: (code: string) => void; title?: string }) {
  const [busy, setBusy] = useState(false);
  if (!scanOk()) return null;
  return (
    <button
      type="button"
      className="in-btn in-scan"
      title={title}
      aria-label={title}
      disabled={busy}
      onPointerDown={(e) => e.preventDefault()}
      onClick={async () => {
        setBusy(true);
        try {
          const c = await scanBarcode();
          if (c) onCode(c);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Icon n="barcode" size={20} color="current" />
    </button>
  );
}

/** يلف خانة واحدة ويحط أدواتها جوه آخرها. */
export function InTools({ children, onScan, scanTitle, extra }: { children: ReactNode; onScan?: (code: string) => void; scanTitle?: string; extra?: ReactNode }) {
  const sc = !!onScan && scanOk();
  const n = (sc ? 1 : 0) + (extra ? 1 : 0);
  if (!n) return <>{children}</>;
  return (
    <span className="inwrap" style={{ '--in-tools': n } as Record<string, string | number>}>
      {children}
      <span className="in-tools">
        {extra}
        {sc && onScan && <ScanBtn onCode={onScan} title={scanTitle} />}
      </span>
    </span>
  );
}
