import { useEffect, useState } from 'react';
import { checkFiles } from '@/core/services/attachmentService';
import { Icon } from './Icon';
import { SourceBtns } from './input/MediaPick';

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  accept?: string;
  /** مُهمل: الكاميرا متاحة دائمًا الآن */
  camera?: boolean;
  multiple?: boolean;
  onProblem?: (message: string | null) => void;
  label?: string;
}

/** معاينة صغيرة لملف مختار قبل الحفظ. */
function Preview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file.type.startsWith('image/')) return undefined;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <div className="pick-prev">
      {url ? <img src={url} alt={file.name} /> : <span className="pick-doc"><Icon n="report" size={28} /><small>{file.name}</small></span>}
      <button type="button" className="pick-x" aria-label={`إزالة ${file.name}`} onClick={onRemove}>
        <Icon n="x" size={16} color="current" />
      </button>
    </div>
  );
}

/** كل الصور في التطبيق: زرار «كاميرا» وزرار «من الصور» مع معاينة (زي الورشة). */
export function FilePicker({ files, onChange, accept = 'image/jpeg,image/png,image/webp,application/pdf', multiple = true, onProblem, label }: Props) {
  function add(list: File[]) {
    if (!list.length) return;
    const next = multiple ? [...files, ...list] : [list[0]];
    const problem = checkFiles(next);
    onProblem?.(problem);
    if (!problem) onChange(next);
  }
  const pdf = accept.includes('pdf');
  return (
    <div className="form">
      <SourceBtns
        label={label}
        accept={accept}
        multiple={multiple}
        onFiles={add}
        libLabel={pdf ? 'من الصور أو الملفات' : 'من الصور'}
        note={files.length ? `تم اختيار ${files.length}` : 'لم يتم اختيار ملف'}
      />
      {files.length > 0 && (
        <div className="pick-prevs">
          {files.map((f, i) => (
            <Preview key={`${f.name}-${f.size}-${i}`} file={f} onRemove={() => onChange(files.filter((_, j) => j !== i))} />
          ))}
        </div>
      )}
    </div>
  );
}
