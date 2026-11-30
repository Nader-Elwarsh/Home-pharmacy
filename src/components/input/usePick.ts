import { useEffect, useState } from 'react';
import type { ContactKind } from '@/core/domain/healthRules';
import { addPickOption, loadContactPick, loadPickOptions, quickAddContact, type PickKind, type PickOpt } from '@/core/services/pickListService';

/** خيارات قايمة نصية + دالة الإضافة اللي بتحدّث الخيارات. */
export function usePickList(kind: PickKind) {
  const [options, setOptions] = useState<PickOpt[]>([]);
  const reload = () => void loadPickOptions(kind).then(setOptions).catch(() => undefined);
  useEffect(reload, [kind]);
  const onAdd = async (text: string) => {
    const v = await addPickOption(kind, text);
    reload();
    return v;
  };
  return { options, onAdd };
}

/** الأطباء أو الصيدليات من «دليلي»، والإضافة السريعة بتسجّل جهة جديدة. */
export function useContactPick(kinds: ReadonlyArray<ContactKind>, addKind: ContactKind) {
  const [options, setOptions] = useState<PickOpt[]>([]);
  const key = kinds.join(',');
  const reload = () => void loadContactPick(kinds).then(setOptions).catch(() => undefined);
  useEffect(reload, [key]);
  const onAdd = async (text: string) => {
    const id = await quickAddContact(addKind, text);
    reload();
    return id;
  };
  return { options, onAdd };
}
