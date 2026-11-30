// قايمة اختيار بالبحث اللحظي (نسخة من ListSearch.jsx في «الورشة الفنية»)
// مع «إضافة "…"» لما مفيش نتيجة، والخيار الجديد بيتحفظ.
import { useEffect, useState } from 'react';
import { resolveTyped, searchOptions, type PickOpt } from '@/core/domain/pickLists';
import { Icon } from '../Icon';

interface Props {
  label: string;
  /** القيمة المختارة (للقوايم النصية = النص نفسه، وللأطباء/الصيدليات = المعرّف) */
  value: string;
  options: ReadonlyArray<PickOpt>;
  onChange: (value: string) => void;
  /** يضيف خيارًا جديدًا ويرجّع قيمته */
  onAdd?: (text: string) => Promise<string>;
  /** قوايم نصية: ترك الخانة على اسم جديد = يتضاف لوحده */
  freeText?: boolean;
  placeholder?: string;
  hint?: string;
  addLabel?: string;
}

export function ListSearch({ label, value, options, onChange, onAdd, freeText, placeholder, hint, addLabel = 'كخيار جديد' }: Props) {
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? (freeText ? v : '');
  const [text, setText] = useState(labelOf(value));
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setText(labelOf(value));
  }, [value, options]);

  const r = searchOptions(options, text);
  const pick = (v: string) => {
    setErr('');
    setText(labelOf(v) || v);
    setOpen(false);
    onChange(v);
  };
  async function add(name: string) {
    if (busy) return;
    if (!onAdd) { if (freeText) pick(name); return; }
    setBusy(true);
    setErr('');
    try {
      const v = await onAdd(name);
      setText(name);
      setOpen(false);
      onChange(v);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'تعذّرت الإضافة');
    } finally {
      setBusy(false);
    }
  }
  const settle = (enter: boolean) => {
    const t = text.trim();
    if (!t) { if (value) onChange(''); return; }
    if (value && t === labelOf(value)) return;
    const res = resolveTyped(options, t, enter || !!freeText);
    if ('pick' in res) pick(res.pick);
    else if ('add' in res) void add(res.add);
    else if ('pending' in res) setErr(`«${t}» غير مختار. اختره من القائمة أو اضغط «إضافة» ليُضاف كخيار جديد.`);
  };
  const hold = (fn: () => void) => (e: Event) => {
    e.preventDefault();
    fn();
  };
  return (
    <label className="field ls">
      {label}
      <span className="ls-box">
        <input
          type="text"
          className="ls-input"
          autoComplete="off"
          aria-label={label}
          placeholder={placeholder ?? `اكتب للبحث في ${label}`}
          value={text}
          onInput={(e) => {
            const t = e.currentTarget.value;
            setText(t);
            setOpen(true);
            setErr('');
            if (value && !freeText && t.trim() !== labelOf(value)) onChange('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              settle(true);
            }
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => { setOpen(false); settle(false); }, 150)}
        />
        {open && (
          <div className="ls-results" role="listbox">
            {r.items.length ? (
              r.items.map((x) => (
                <div key={x.value} role="option" aria-selected={x.value === value} className="ls-item" onMouseDown={hold(() => pick(x.value))}>
                  {x.label}
                </div>
              ))
            ) : (
              <div className="ls-empty">لا توجد نتائج مطابقة</div>
            )}
            {r.canAdd && (onAdd || freeText) && (
              <div className="ls-item ls-add" onMouseDown={hold(() => void add(r.text))}>
                <Icon n="plus" size={16} color="current" /> إضافة "{r.text}" {addLabel}
              </div>
            )}
          </div>
        )}
      </span>
      {hint && <span className="muted">{hint}</span>}
      {err && <span className="field-err">{err}</span>}
    </label>
  );
}
