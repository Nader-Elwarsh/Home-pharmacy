// اللوكيشن (زي LocationField في «الورشة الفنية»): موقعي الحالي / لصق لينك / فتح / حذف.
import { useState } from 'react';
import { hereHref, isMapsUrl, locHref, parseLoc } from '@/core/domain/location';
import { Icon } from '../Icon';

interface Props {
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}

export function LocationField({ value, onChange, hint }: Props) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');

  function here() {
    if (!navigator.geolocation) { setMsg('تحديد الموقع غير مدعوم في هذا المتصفح.'); return; }
    setBusy(true);
    setMsg('جارٍ تحديد موقعك… تأكد من تشغيل الـ GPS.');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const url = hereHref(p.coords.latitude, p.coords.longitude);
        setBusy(false);
        if (url) { onChange(url); setMsg(''); } else setMsg('تعذّر تحديد الموقع.');
      },
      () => { setBusy(false); setMsg('لم يُسمح بتحديد الموقع. فعّله من إعدادات المتصفح أو الصق لينك.'); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }
  function applyText(t: string) {
    setText(t);
    const l = parseLoc(t);
    if (l) {
      onChange(locHref(l));
      setPasting(false);
      setText('');
      setMsg('');
    } else if (t.trim()) setMsg('الصق لينك من خرائط جوجل أو واتساب، أو إحداثيات مثل 28.0871, 30.7618');
  }
  const ok = !!value && (isMapsUrl(value) || /^https:\/\//.test(value));
  return (
    <div className="loc-box" data-nomic="">
      <span className={`loc-st${ok ? ' ok' : ''}`}>{ok ? 'تم تحديد الموقع على الخريطة' : hint ?? 'اختياري: حدّد المكان على الخريطة.'}</span>
      {msg && <span className="field-err">{msg}</span>}
      <div className="card-acts">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={here}><Icon n="pin" /> موقعي الحالي</button>
        <button type="button" className="btn btn-secondary" onClick={() => setPasting(!pasting)}><Icon n="link" /> لصق لينك</button>
        {ok && <a className="btn btn-secondary btn-link" href={value} target="_blank" rel="noopener noreferrer"><Icon n="pin" /> فتح</a>}
        {ok && <button type="button" className="btn btn-secondary" onClick={() => { onChange(''); setMsg(''); }}><Icon n="x" /> حذف</button>}
      </div>
      {pasting && (
        <input
          type="url"
          inputMode="url"
          dir="ltr"
          aria-label="لينك الموقع"
          placeholder="https://maps.app.goo.gl/…"
          value={text}
          onInput={(e) => applyText(e.currentTarget.value)}
        />
      )}
    </div>
  );
}
