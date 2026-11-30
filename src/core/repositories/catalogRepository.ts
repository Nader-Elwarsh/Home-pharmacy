import type { CatalogData } from '../domain/catalog';
import { db, SCHEMA_VERSION, type CatalogRecord, type PickListRecord } from '../database/db';
import { listActive, nowIso } from './records';

export const catalogRepository = {
  async getByBarcode(barcode: string): Promise<CatalogRecord | undefined> {
    const r = await db.catalog.where('barcode').equals(barcode).first();
    return r && !r.deletedAt ? r : undefined;
  },

  /** إضافة أو تحديث سجل الدليل لنفس الباركود. */
  async upsert(householdId: string, data: CatalogData): Promise<void> {
    const now = nowIso();
    const prev = await db.catalog.get(data.barcode);
    const record: CatalogRecord = {
      ...data,
      id: data.barcode,
      householdId,
      schemaVersion: SCHEMA_VERSION,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
      source: 'local',
      verification: prev?.verification ?? 'unverified',
    };
    await db.catalog.put(record);
  },

  list: (householdId: string) => listActive(db.catalog, householdId),
};

export const pickListRepository = {
  list: (householdId: string) => listActive(db.pickLists, householdId),
  async add(householdId: string, kind: PickListRecord['kind'], value: string): Promise<void> {
    const now = nowIso();
    await db.pickLists.add({ id: crypto.randomUUID(), householdId, kind, value, schemaVersion: SCHEMA_VERSION, createdAt: now, updatedAt: now });
  },
};
