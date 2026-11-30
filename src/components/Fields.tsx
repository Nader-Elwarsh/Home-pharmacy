import type { ReactNode } from 'react';
import { InTools } from './input/InTools';
import { StatusBadge } from './StatusBadge';

interface BaseProps {
  label: ReactNode;
  hint?: string;
}

interface TextProps extends BaseProps {
  value: string;
  onChange: (v: string) => void;
  type?: 'text' | 'search' | 'date' | 'tel' | 'url';
  inputMode?: 'text' | 'numeric' | 'tel' | 'url';
  placeholder?: string;
  maxLength?: number;
  list?: string;
  /** زرار باركود جوه الخانة */
  onScan?: (code: string) => void;
  /** ترك الخانة (للحفظ التلقائي) */
  onBlur?: () => void;
  /** خانة تاريخ اختيارية: زرار «مسح» جنبها */
  clearable?: boolean;
  /** بدون ميكروفون */
  noMic?: boolean;
  id?: string;
  dir?: 'ltr' | 'rtl';
}

export function TextField({ label, hint, value, onChange, onScan, onBlur, clearable, noMic, type, ...rest }: TextProps) {
  const attrs: Record<string, unknown> = { ...rest, type, onBlur, 'data-nomic': noMic ? '' : undefined };
  const input = <input value={value} onInput={(e) => onChange(e.currentTarget.value)} {...attrs} />;
  const date = type === 'date';
  return (
    <label>
      {label}
      {date && clearable ? (
        <span className="date-row">
          {input}
          {value && (
            <button
              type="button"
              className="btn btn-secondary date-clear"
              onClick={(e) => {
                e.preventDefault();
                onChange('');
                onBlur?.();
              }}
            >
              مسح
            </button>
          )}
        </span>
      ) : onScan ? (
        <InTools onScan={onScan}>{input}</InTools>
      ) : (
        input
      )}
      {hint && <span className="muted">{hint}</span>}
    </label>
  );
}

export function TextAreaField({ label, hint, value, onChange, maxLength = 1000, onBlur }: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  onBlur?: () => void;
}) {
  return (
    <label>
      {label}
      <textarea value={value} onInput={(e) => onChange(e.currentTarget.value)} onBlur={onBlur} rows={3} maxLength={maxLength} />
      {hint && <span className="muted">{hint}</span>}
    </label>
  );
}

export interface Option {
  value: string;
  label: string;
}

export function SelectField({ label, hint, value, onChange, options, emptyLabel, onBlur }: BaseProps & {
  onBlur?: () => void;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<Option>;
  /** إن وُجد تُضاف خيار فارغ بهذا النص */
  emptyLabel?: string;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.currentTarget.value)} onBlur={onBlur}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <span className="muted">{hint}</span>}
    </label>
  );
}

export function ErrorLine({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert">
      <StatusBadge kind="danger" label={message} />
    </p>
  );
}

export function Loading() {
  return <StatusBadge kind="info" label="جارٍ التحميل" />;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
