import { useRef, type ReactNode } from 'react';
import type { ItemInput } from '@/core/domain/inventoryRules';
import type { CatalogField } from '@/core/services/catalogService';
import { SelectField, TextAreaField, TextField } from '@/components/Fields';
import { ListSearch } from '@/components/input/ListSearch';
import { usePickList } from '@/components/input/usePick';
import type { ProfileOption } from '@/core/services/healthService';

interface Props {
  value: ItemInput;
  onChange: (value: ItemInput) => void;
  profiles: ProfileOption[];
  /** الخانات اللي اتملت من «دليل الأدوية» (عليها علامة) */
  filled?: ReadonlyArray<CatalogField>;
  /** بعد مسح الباركود جوه خانته (للبحث في الدليل) */
  onBarcode?: (code: string) => void;
  /** ترك أي خانة (للحفظ التلقائي في التعديل) */
  onCommit?: (value?: ItemInput) => void;
}

export function ItemFields({ value, onChange, profiles, filled = [], onBarcode, onCommit }: Props) {
  // آخر قيمة دايمًا (الإضافة في القوايم async، والمستخدم ممكن يكون كمّل كتابة في خانة تانية)
  const latest = useRef(value);
  latest.current = value;
  const set = (key: keyof ItemInput) => (v: string) => onChange({ ...latest.current, [key]: v });
  // القوايم بتختار على طول ⇒ الحفظ التلقائي بالقيمة الجديدة نفسها
  const pick = (key: keyof ItemInput) => (v: string) => {
    const next = { ...latest.current, [key]: v };
    onChange(next);
    onCommit?.(next);
  };
  const forms = usePickList('dosageForm');
  const units = usePickList('baseUnit');
  const companies = usePickList('manufacturer');
  const lbl = (text: string, k: CatalogField): ReactNode =>
    filled.includes(k) ? (
      <span>
        {text}
        <span className="from-cat">من دليلك</span>
      </span>
    ) : (
      text
    );
  const blur = onCommit ? () => onCommit() : undefined;

  return (
    <>
      <TextField label={lbl('الاسم التجاري', 'tradeName')} value={value.tradeName} onChange={set('tradeName')} onBlur={blur} maxLength={120} />
      <TextField label={lbl('المادة الفعالة (اختياري)', 'activeIngredient')} value={value.activeIngredient} onChange={set('activeIngredient')} onBlur={blur} maxLength={120} />
      <TextField label={lbl('التركيز (اختياري)', 'strength')} value={value.strength} onChange={set('strength')} onBlur={blur} maxLength={40} placeholder="مثال: 500 mg" />
      <ListSearch label="الشكل الدوائي (اختياري)" value={value.dosageForm} options={forms.options} onAdd={forms.onAdd} freeText onChange={pick('dosageForm')} />
      <ListSearch label="الشركة (اختياري)" value={value.manufacturer} options={companies.options} onAdd={companies.onAdd} freeText onChange={pick('manufacturer')} />
      <ListSearch label="وحدة القياس" value={value.baseUnit} options={units.options} onAdd={units.onAdd} freeText onChange={pick('baseUnit')} />
      <TextField
        label={lbl('عدد الوحدات في العبوة الواحدة', 'unitsPerPack')}
        value={value.unitsPerPack}
        onChange={set('unitsPerPack')}
        onBlur={blur}
        inputMode="numeric"
        hint="مثال: شريط 10 أقراص = 10، زجاجة 100 مل = 100. إن كنت تعدّ العبوات فقط فاترك 1."
      />
      <SelectField
        label="الدواء لـ (اختياري)"
        value={value.profileId}
        onChange={pick('profileId')}
        emptyLabel="للمنزل (غير محدد)"
        options={profiles.map((p) => ({ value: p.id, label: p.name }))}
      />
      <TextField
        label="تنبيه عند انخفاض الكمية إلى (اختياري)"
        value={value.lowStockAt}
        onChange={set('lowStockAt')}
        onBlur={blur}
        inputMode="numeric"
        hint={`بالوحدة الأساسية (${value.baseUnit.trim() || 'وحدة'}). يظهر تنبيه في الرئيسية وفي المشتريات عند الوصول لهذا الحد.`}
      />
      <TextField
        label="الباركود (اختياري)"
        value={value.barcode}
        onChange={set('barcode')}
        onBlur={onBarcode ? () => { if (value.barcode.trim()) onBarcode(value.barcode); } : blur}
        inputMode="numeric"
        id="item-barcode"
        onScan={(code) => {
          if (onBarcode) onBarcode(code);
          else {
            const next = { ...latest.current, barcode: code };
            onChange(next);
            onCommit?.(next);
          }
        }}
      />

      <details>
        <summary>بيانات إضافية (اختيارية)</summary>
        <div className="form">
          <TextField label="الاسم العلمي" value={value.scientificName} onChange={set('scientificName')} onBlur={blur} maxLength={120} />
          <TextAreaField label="ملاحظات" value={value.notes} onChange={set('notes')} onBlur={blur} maxLength={500} />
        </div>
      </details>
    </>
  );
}
