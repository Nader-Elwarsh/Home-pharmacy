import { useRef } from 'react';
import type { BatchInput } from '@/core/domain/inventoryRules';
import { PACK_STATE_LABELS, SELECTABLE_PACK_STATES } from '@/core/domain/inventoryTypes';
import { SelectField, TextField } from '@/components/Fields';
import { ListSearch } from '@/components/input/ListSearch';
import { usePickList } from '@/components/input/usePick';

interface Props {
  value: BatchInput;
  onChange: (value: BatchInput) => void;
  unitsPerPack: number;
  baseUnit: string;
  /** الخانات اللي اتقرت من العلبة (عليها علامة) */
  fromBox?: ReadonlyArray<keyof BatchInput>;
}

export function BatchFields({ value, onChange, unitsPerPack, baseUnit, fromBox = [] }: Props) {
  const latest = useRef(value);
  latest.current = value;
  const set = (key: keyof BatchInput) => (v: string) => onChange({ ...latest.current, [key]: v });
  const places = usePickList('location');
  const lbl = (text: string, k: keyof BatchInput) =>
    fromBox.includes(k) ? (
      <span>
        {text}
        <span className="from-cat">من العلبة</span>
      </span>
    ) : (
      text
    );

  return (
    <>
      <TextField
        label={lbl('تاريخ الصلاحية', 'expiry')}
        value={value.expiry}
        onChange={set('expiry')}
        placeholder="مثال: 06/2027"
        hint="اكتب الشهر والسنة كما على العبوة، أو التاريخ الكامل."
      />
      <TextField label={lbl('تاريخ الإنتاج (اختياري)', 'productionDate')} value={value.productionDate} onChange={set('productionDate')} placeholder="مثال: 06/2024" />

      {unitsPerPack === 1 ? (
        <TextField label={`العدد (${baseUnit})`} value={value.packs} onChange={set('packs')} inputMode="numeric" />
      ) : (
        <>
          <TextField label={`عدد العبوات (كل عبوة ${unitsPerPack} ${baseUnit})`} value={value.packs} onChange={set('packs')} inputMode="numeric" />
          <TextField label={`${baseUnit} سائبة إضافية (اختياري)`} value={value.units} onChange={set('units')} inputMode="numeric" />
        </>
      )}

      <TextField label={lbl('رقم التشغيلة المطبوع على العبوة (اختياري)', 'batchNo')} value={value.batchNo} onChange={set('batchNo')} maxLength={60} dir="ltr" />
      <TextField label="تاريخ الشراء (اختياري)" type="date" clearable value={value.purchaseDate} onChange={set('purchaseDate')} />
      <ListSearch label="مكان التخزين (اختياري)" value={value.location} options={places.options} onAdd={places.onAdd} freeText onChange={set('location')} />
      <SelectField
        label="حالة العبوة"
        value={value.packState}
        onChange={set('packState')}
        options={SELECTABLE_PACK_STATES.map((s) => ({ value: s, label: PACK_STATE_LABELS[s] }))}
      />
    </>
  );
}
