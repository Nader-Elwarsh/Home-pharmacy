import { UserInputError } from '../domain/errors';
import { normalizeDigits } from '../domain/numbers';
import { CONTACT_LABELS, validateContact, whatsappLink, type ContactInput, type ContactKind } from '../domain/healthRules';
import { familyRepository } from '../repositories/familyRepository';
import { healthRepository } from '../repositories/healthRepository';
import { requireHousehold } from './common';

export interface ContactRow {
  id: string;
  kind: ContactKind;
  kindLabel: string;
  name: string;
  specialty?: string;
  phone?: string;
  whatsappUrl?: string;
  address?: string;
  hours?: string;
  fee?: string;
  mapUrl?: string;
  delivery: boolean;
  notes?: string;
  favorite: boolean;
}

export async function addContact(input: ContactInput): Promise<void> {
  const h = await requireHousehold();
  const v = validateContact(input);
  if (!v.ok) throw new UserInputError(v.error);
  await healthRepository.addContact(h.id, v.value);
}
export const setFavorite = healthRepository.setFavorite;

/** حفظ/حذف لوكيشن الجهة (لينك خرائط أو موقعي الحالي). */
export async function setContactMap(id: string, mapUrl: string): Promise<void> {
  const url = mapUrl.trim();
  if (url && !/^https:\/\//.test(url)) throw new UserInputError('رابط الموقع غير صالح');
  await healthRepository.setContactMap(id, url || undefined);
}
export const archiveContact = healthRepository.archiveContact;

export async function listContacts(): Promise<ContactRow[]> {
  const h = await familyRepository.getHousehold();
  if (!h) return [];
  const rows = await healthRepository.listContacts(h.id);
  return rows
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name, 'ar'))
    .map((c) => ({
      id: c.id,
      kind: c.kind,
      kindLabel: CONTACT_LABELS[c.kind],
      name: c.name,
      specialty: c.specialty,
      phone: c.phone,
      // واتساب: رقمه لو مكتوب، وإلا رقم الموبايل نفسه لو شكله موبايل مصري
      whatsappUrl: c.whatsapp ? whatsappLink(c.whatsapp) : c.phone && /^(?:\+?20|0)?1[0125]\d{8}$/.test(normalizeDigits(c.phone).replace(/[\s-]/g, '')) ? whatsappLink(c.phone) : undefined,
      address: c.address,
      hours: c.hours,
      fee: c.fee,
      mapUrl: c.mapUrl,
      delivery: c.delivery,
      notes: c.notes,
      favorite: c.favorite,
    }));
}
