import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../database/db';
import { EMPTY_BATCH_INPUT, EMPTY_ITEM_INPUT } from '../domain/inventoryRules';
import { lookupBarcode } from './catalogService';
import { createLocalHousehold } from './familyService';
import { addBatch, archiveItem, createItem, updateItem, loadItemInput } from './inventoryService';
import { addPickOption, loadPickOptions } from './pickListService';
import { archiveShopping, listShopping, syncShortages } from './planningService';

const NOW = new Date(2026, 10, 11);
const item = (over = {}) => ({ ...EMPTY_ITEM_INPUT, tradeName: 'بنادول', ...over });
const batch = (over = {}) => ({ ...EMPTY_BATCH_INPUT, expiry: '06/2027', packs: '1', ...over });

beforeEach(async () => {
  await db.open();
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('دليل الأدوية', () => {
  it('أول تسجيل بباركود يحفظ البيانات الثابتة، والمسح بعدها يملا منها حتى بعد أرشفة الدواء', async () => {
    await createLocalHousehold('بيتنا');
    const id = await createItem(
      item({ barcode: '6221234567890', strength: '500 mg', dosageForm: 'أقراص', manufacturer: 'GSK', unitsPerPack: '24', notes: 'خاص بي' }),
      null,
      NOW,
    );
    const hit = await lookupBarcode('٦٢٢١٢٣٤٥٦٧٨٩٠');
    expect(hit?.existingItemId).toBe(id);
    expect(hit?.data).toMatchObject({ tradeName: 'بنادول', strength: '500 mg', manufacturer: 'GSK', unitsPerPack: 24 });
    expect(hit?.data).not.toHaveProperty('notes');
    const rec = await db.catalog.get('6221234567890');
    expect(rec).toMatchObject({ source: 'local', verification: 'unverified' });

    await updateItem(id, { ...(await loadItemInput(id))!, strength: '1000 mg' });
    expect((await lookupBarcode('6221234567890'))?.data?.strength).toBe('1000 mg');

    await archiveItem(id);
    const after = await lookupBarcode('6221234567890');
    expect(after?.existingItemId).toBeUndefined();
    expect(after?.data?.tradeName).toBe('بنادول');
  });

  it('باركود مش معروف أو غلط', async () => {
    await createLocalHousehold('بيتنا');
    expect(await lookupBarcode('123456789')).toEqual({ barcode: '123456789', data: undefined, existingItemId: undefined, existingName: undefined });
    expect(await lookupBarcode('abc')).toBeNull();
  });
});

describe('قوايم الاختيار', () => {
  it('الإضافة تتحفظ ومفيش تكرار، والمستخدم في الأدوية بيظهر', async () => {
    await createLocalHousehold('بيتنا');
    await createItem(item({ manufacturer: 'فاركو' }), null, NOW);
    expect(await addPickOption('manufacturer', 'إيبيكو')).toBe('إيبيكو');
    expect(await addPickOption('manufacturer', 'ايبيكو')).toBe('إيبيكو');
    const opts = (await loadPickOptions('manufacturer')).map((o) => o.label);
    expect(opts).toEqual(['إيبيكو', 'فاركو']);
    expect((await loadPickOptions('dosageForm')).map((o) => o.label)).toContain('أقراص');
  });
});

describe('النواقص في المشتريات', () => {
  it('النافد والقليل يتضافوا مرة واحدة، والمحذوف مايرجعش لحد ما يتشرى ويخلص تاني', async () => {
    await createLocalHousehold('بيتنا');
    const a = await createItem(item({ tradeName: 'كونجستال', lowStockAt: '5' }), batch({ packs: '4' }), NOW);
    await createItem(item({ tradeName: 'فيتامين' }), batch({ packs: '30' }), NOW);
    expect(await syncShortages(NOW)).toBe(1);
    expect(await syncShortages(NOW)).toBe(0);
    const rows = await listShopping();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'كونجستال', itemId: a, reason: 'كمية قليلة' });

    await archiveShopping(rows[0].id);
    expect(await syncShortages(NOW)).toBe(0);

    // اتشرى عبوة جديدة وفضلت قليلة ⇒ يرجع يتضاف
    await addBatch(a, batch({ packs: '1' }), NOW);
    expect(await syncShortages(NOW)).toBe(1);
  });
});
