// اختيار صورة بزرارين في كل مكان (نسخة من MediaPick.jsx في «الورشة الفنية»):
// «كاميرا» تفتح الكاميرا على طول، و«من الصور» تفتح المعرض/الملفات.
import { Icon } from '../Icon';

/** يفتح اختيار الملفات. camera = الكاميرا مباشرة. */
export function pickFiles({ accept = 'image/*', camera = false, multiple = false } = {}): Promise<File[]> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.style.display = 'none';
    if (camera) inp.setAttribute('capture', 'environment');
    else if (multiple) inp.multiple = true;
    const done = () => { try { inp.remove(); } catch { /* مش مهم */ } };
    inp.addEventListener('change', () => {
      const f = Array.from(inp.files ?? []);
      done();
      if (f.length) resolve(f);
    });
    inp.addEventListener('cancel', done);
    document.body.appendChild(inp); // سفاري على الآيفون محتاجها في الصفحة
    inp.click();
  });
}

interface Props {
  label?: string;
  /** نوع الملفات في «من الصور» (ممكن يشمل PDF) */
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  busy?: boolean;
  disabled?: boolean;
  note?: string;
  libLabel?: string;
}

/** زرارين: كاميرا / من الصور. */
export function SourceBtns({ label, accept = 'image/*', multiple, onFiles, busy, disabled, note, libLabel = 'من الصور' }: Props) {
  const off = !!(busy || disabled);
  const go = (camera: boolean) => void pickFiles({ accept: camera ? 'image/*' : accept, camera, multiple }).then(onFiles);
  return (
    <div className="src-pick" data-nomic="">
      {label && <span className="src-pick-l">{label}</span>}
      <div className="src-pick-btns">
        <button type="button" className="btn btn-secondary src-btn" disabled={off} onClick={() => go(true)}>
          <Icon n="camera" size={20} /> كاميرا
        </button>
        <button type="button" className="btn btn-secondary src-btn" disabled={off} onClick={() => go(false)}>
          <Icon n="image" size={20} /> {libLabel}
        </button>
      </div>
      {note && <small className="src-pick-note">{note}</small>}
    </div>
  );
}
