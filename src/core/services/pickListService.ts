import { UserInputError } from '../domain/errors';
import { CONTACT_LABELS, validateContact, EMPTY_CONTACT, type ContactKind } from '../domain/healthRules';
import { MAX_PICK_LEN, mergeOptions, PICK_DEFAULTS, type PickKind, type PickOpt } from '../domain/pickLists';
import { searchKey } from '../domain/searchKey';
import { catalogRepository, pickListRepository } from '../repositories/catalogRepository';
import { familyRepository } from '../repositories/familyRepository';
import { healthRepository } from '../repositories/healthRepository';
import { inventoryRepository } from '../repositories/inventoryRepository';
import { requireHousehold } from './common';

export { PICK_LABELS, searchOptions, resolveTyped, type PickKind, type PickOpt } from '../domain/pickLists';

/** خيارات قايمة: الثابتة + اللي اتضاف + اللي اتكتب قبل كده في الأدوية والعبوات والدليل. */
export async function loadPickOptions(kind: PickKind): Promise<PickOpt[]> {
  const h = await familyRepository.getHousehold();
  const defaults = PICK_DEFAULTS[kind];
  if (!h) return defaults.map((v) => ({ value: v, label: v }));
  const saved = (await pickListRepository.list(h.id)).filter((r) => r.kind === kind).map((r) => r.value);
  let used: Array<string | undefined> = [];
  if (kind === 'location') {
    used = (await inventoryRepository.listBatches(h.id)).map((b) => b.location);
  } else {
    const [items, catalog] = await Promise.all([inventoryRepository.listItems(h.id), catalogRepository.list(h.id)]);
    used = [...items.map((i) => i[kind]), ...catalog.map((c) => c[kind])];
  }
  return mergeOptions(defaults, saved, used).map((v) => ({ value: v, label: v }));
}

/** «➕ إضافة "…"»: يتحفظ كخيار دائم. بيرجّع القيمة النهائية. */
export async function addPickOption(kind: PickKind, raw: string): Promise<string> {
  const value = raw.trim();
  if (!value) throw new UserInputError('اكتب الاسم أولًا');
  if (value.length > MAX_PICK_LEN) throw new UserInputError('الاسم طويل جدًا');
  const h = await requireHousehold();
  const existing = (await loadPickOptions(kind)).find((o) => searchKey(o.label) === searchKey(value));
  if (existing) return existing.value;
  await pickListRepository.add(h.id, kind, value);
  return value;
}

/** الأطباء أو الصيدليات من الدليل كخيارات (القيمة = معرّف الجهة). */
export async function loadContactPick(kinds: ReadonlyArray<ContactKind>): Promise<PickOpt[]> {
  const h = await familyRepository.getHousehold();
  if (!h) return [];
  return (await healthRepository.listContacts(h.id))
    .filter((c) => kinds.includes(c.kind))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    .map((c) => ({ value: c.id, label: c.specialty ? `${c.name} — ${c.specialty}` : c.name }));
}

/** إضافة سريعة لطبيب/صيدلية من قايمة الاختيار (الاسم بس، والباقي يتكمّل من «دليلي»). */
export async function quickAddContact(kind: ContactKind, name: string): Promise<string> {
  const h = await requireHousehold();
  const v = validateContact({ ...EMPTY_CONTACT, kind, name });
  if (!v.ok) throw new UserInputError(v.error);
  const r = await healthRepository.addContact(h.id, v.value);
  return r.id;
}

export const CONTACT_KIND_LABELS = CONTACT_LABELS;
