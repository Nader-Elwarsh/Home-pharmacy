import { expect, test, type Page } from '@playwright/test';

// 0.6.0: طرق الإدخال من الورشة، دليل الأدوية، قراءة العلبة، والأقسام الجديدة

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** خانة نص باسمها (الاسم بيبدأ بالعنوان، وممكن يكمّل بالشرح) */
const tb = (page: Page, name: string | RegExp) =>
  page.getByRole('textbox', { name: typeof name === 'string' ? new RegExp(`^${esc(name)}`) : name }).first();

async function setup(page: Page) {
  page.on('dialog', (d) => void d.accept());
  await page.goto('/#/family');
  await tb(page, 'اسم المنزل').fill('بيت التجربة');
  await page.getByRole('button', { name: 'إنشاء المنزل' }).click();
  await expect(page.getByRole('button', { name: 'إنشاء المنزل' })).toHaveCount(0);
}

async function addItem(page: Page, name: string, barcode: string, extra?: (p: Page) => Promise<void>) {
  await page.goto('/#/cabinet/new');
  await tb(page, 'الاسم التجاري').fill(name);
  await tb(page, 'الباركود (اختياري)').fill(barcode);
  if (extra) await extra(page);
  await tb(page, 'تاريخ الصلاحية').fill('06/2027');
  await tb(page, /^(العدد|عدد العبوات)/).fill('3');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'تفاصيل الدواء' })).toBeVisible();
}

test('قايمة الاختيار بالبحث تضيف خيار جديد ويتحفظ، والدليل يملا من الباركود', async ({ page }) => {
  await setup(page);
  await addItem(page, 'بنادول اكسترا', '6221234567890', async (p) => {
    const company = p.getByRole('textbox', { name: 'الشركة (اختياري)' });
    await company.fill('شركة التجربة');
    await p.getByText('إضافة "شركة التجربة"').click();
    await expect(company).toHaveValue('شركة التجربة');
    await tb(p, 'التركيز (اختياري)').fill('500 mg');
  });
  await expect(page.getByText('الشركة: شركة التجربة')).toBeVisible();

  // الشكل الدوائي: البحث بيساوي أ/ا
  await page.goto('/#/cabinet/new');
  const form = page.getByRole('textbox', { name: 'الشكل الدوائي (اختياري)' });
  await form.fill('اقراص');
  await expect(page.getByRole('option', { name: 'أقراص', exact: true })).toBeVisible();
  // الشركة اللي اتضافت موجودة في القايمة
  await page.getByRole('textbox', { name: 'الشركة (اختياري)' }).fill('التجربة');
  await expect(page.getByRole('option', { name: 'شركة التجربة' })).toBeVisible();

  // نفس الباركود وهو في الخزانة ⇒ تنبيه، وبعد الأرشفة ⇒ الدليل يملا البيانات
  await tb(page, 'الباركود (اختياري)').fill('6221234567890');
  await tb(page, 'الاسم التجاري').click();
  await expect(page.getByText('هذا الدواء مسجل في الخزانة')).toBeVisible();

  await page.goto('/#/cabinet');
  await page.getByText('بنادول اكسترا').first().click();
  await page.getByText('⋯ خيارات أخرى').click();
  await page.getByRole('button', { name: 'أرشفة الصنف' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'الخزانة' })).toBeVisible();

  await page.goto('/#/cabinet/new');
  await tb(page, 'الباركود (اختياري)').fill('٦٢٢١٢٣٤٥٦٧٨٩٠');
  await tb(page, 'التركيز (اختياري)').click();
  await expect(tb(page, /الاسم التجاري/)).toHaveValue('بنادول اكسترا');
  await expect(tb(page, /التركيز/)).toHaveValue('500 mg');
  await expect(page.getByText('من دليلك').first()).toBeVisible();
});

test('البحث بالأرقام العربية وآخر عمليات البحث', async ({ page }) => {
  await setup(page);
  await addItem(page, 'كونجستال', '6229876543210');
  await page.goto('/#/cabinet');
  const s = page.getByRole('searchbox', { name: 'بحث' });
  await s.fill('٦٢٢٩٨٧');
  await expect(page.getByText('كونجستال')).toBeVisible();
  await s.fill('كونجس');
  await s.press('Enter');
  await s.fill('');
  await page.getByRole('heading', { level: 1 }).click();
  await s.click();
  await expect(page.getByText('آخر عمليات البحث')).toBeVisible();
  await page.locator('.sh-item', { hasText: 'كونجس' }).click();
  await expect(s).toHaveValue('كونجس');
});

test('الحفظ التلقائي، والنواقص تدخل المشتريات، و«اتشرى» يفتح إضافة عبوة', async ({ page }) => {
  await setup(page);
  await addItem(page, 'بروفين', '6225555555555');
  await page.getByRole('button', { name: 'تعديل البيانات' }).click();
  const low = tb(page, 'تنبيه عند انخفاض الكمية إلى (اختياري)');
  await low.fill('5');
  await tb(page, 'الاسم التجاري').click();
  await expect(page.getByText('تم الحفظ')).toBeVisible();
  await page.getByRole('button', { name: 'تم', exact: true }).click();
  await expect(page.getByText('تنبيه عند: 5')).toBeVisible();

  await page.goto('/#/shopping');
  await expect(page.getByText('أُضيف 1 من نواقص الخزانة.')).toBeVisible();
  await expect(page.getByText('كمية قليلة')).toBeVisible();
  await page.getByRole('button', { name: /اتشرى/ }).click();
  await expect(page).toHaveURL(/addBatch=1/);
  await expect(page.locator('#add-batch')).toHaveAttribute('open', '');

  // مايتكررش لما الصفحة تتفتح تاني
  await page.goto('/#/shopping');
  await expect(page.getByText(/أُضيف .* من نواقص/)).toHaveCount(0);
});

test('المواعيد كروت بالتاريخ فقط، والطبيب الجديد يتضاف للدليل', async ({ page }) => {
  await setup(page);
  await page.goto('/#/family');
  await page.getByText('+ إضافة فرد').click();
  await page.locator('form', { has: page.getByRole('button', { name: 'إضافة فرد' }) }).getByRole('textbox', { name: /^الاسم/ }).fill('أحمد');
  await page.getByRole('button', { name: 'إضافة فرد' }).click();
  await page.goto('/#/appointments');
  await page.getByText('+ إضافة موعد').click();
  await page.getByRole('combobox', { name: 'الفرد' }).selectOption({ label: 'أحمد' });
  await tb(page, 'العنوان').fill('متابعة');
  await page.locator('label', { hasText: /^التاريخ/ }).locator('input[type=date]').fill('2030-01-15');
  await expect(page.getByText('الوقت (اختياري)')).toHaveCount(0);
  await page.getByRole('textbox', { name: 'الطبيب أو الجهة (اختياري)' }).fill('د. سامي');
  await page.getByText('إضافة "د. سامي"').click();
  await page.getByRole('button', { name: 'حفظ الموعد' }).click();
  const card = page.locator('.strip-card', { hasText: 'متابعة' });
  await expect(card).toBeVisible();
  await expect(card).toContainText('د. سامي');
  await expect(card).toContainText('2030');

  // المهمة: زرار «مسح» جنب التاريخ الاختياري
  await page.getByText('+ إضافة مهمة').click();
  const due = page.locator('label', { hasText: 'تاريخ الاستحقاق' }).locator('input[type=date]');
  await due.fill('2030-02-01');
  await page.getByRole('button', { name: 'مسح' }).click();
  await expect(due).toHaveValue('');

  await page.goto('/#/contacts');
  await expect(page.locator('.strip-card', { hasText: 'د. سامي' })).toBeVisible();
});

test('الدليل: اتصال وواتساب ولوكيشن من لينك', async ({ page }) => {
  await setup(page);
  await page.goto('/#/contacts');
  await page.getByText('+ إضافة جهة').click();
  await page.getByRole('combobox', { name: 'النوع' }).selectOption({ label: 'صيدلية' });
  await tb(page, 'الاسم').fill('صيدلية الشفاء');
  await tb(page, 'الهاتف').fill('01012345678');
  await page.getByRole('button', { name: 'لصق لينك' }).click();
  await tb(page, 'لينك الموقع').fill('https://www.google.com/maps/place/x/@28.1,30.75,17z');
  await expect(page.getByText('تم تحديد الموقع على الخريطة')).toBeVisible();
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  const card = page.locator('.strip-card', { hasText: 'صيدلية الشفاء' });
  await expect(card.getByRole('link', { name: 'اتصال' })).toHaveAttribute('href', 'tel:01012345678');
  await expect(card.getByRole('link', { name: 'واتساب' })).toHaveAttribute('href', 'https://wa.me/201012345678');
  await expect(card.getByRole('link', { name: 'الخريطة' })).toHaveAttribute('href', /query=28\.1,30\.75/);
});

test('تقرير الأدوية كصورة', async ({ page }) => {
  await setup(page);
  await addItem(page, 'فيتامين د', '6221111111111');
  await page.goto('/#/report');
  await page.getByRole('button', { name: 'مشاركة كصورة' }).click();
  await expect(page.getByRole('img', { name: 'صورة التقرير' })).toBeVisible();
  const ok = await page.getByRole('img', { name: 'صورة التقرير' }).evaluate((img: HTMLImageElement) => img.naturalWidth > 500 && img.naturalHeight > 200);
  expect(ok).toBe(true);
});

test('كل الصور بزرارين: كاميرا ومن الصور مع معاينة', async ({ page }) => {
  await setup(page);
  await page.goto('/#/cabinet/new');
  await expect(page.getByRole('button', { name: 'كاميرا' })).toBeVisible();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'من الصور' }).click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await (await chooser).setFiles({ name: 'box.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.pick-prev img')).toBeVisible();
});

async function boxImage(page: Page): Promise<Buffer> {
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 420;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 900, 420);
    x.fillStyle = '#111';
    x.font = 'bold 54px Arial';
    ['PANADOL 500 mg', '20 Tablets', 'BN: 2X7Q9', 'EXP: 02/2027'].forEach((t, i) => x.fillText(t, 40, 80 + i * 95));
    return c.toDataURL('image/png');
  });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

async function readBox(page: Page, img: Buffer, confirm: boolean) {
  await page.getByRole('button', { name: 'قراءة العلبة' }).click();
  if (confirm) {
    await expect(page.getByText(/ميجابايت/)).toBeVisible();
    await page.getByRole('button', { name: 'موافق، متابعة' }).click();
  }
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.cam-step').nth(1).getByRole('button', { name: 'من الصور' }).click();
  await (await chooser).setFiles({ name: 'box.png', mimeType: 'image/png', buffer: img });
  await page.getByRole('button', { name: 'قراءة البيانات' }).click();
  await expect(tb(page, /تاريخ الصلاحية/)).toHaveValue('02/2027', { timeout: 150_000 });
}

test('ملفات القراءة مش بتتحمّل مع التطبيق', async ({ page }) => {
  const ocrReqs: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/ocr/')) ocrReqs.push(r.url()); });
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.goto('/#/cabinet/new');
  await page.waitForTimeout(1500);
  expect(ocrReqs).toEqual([]);
  const keys = await page.evaluate(() => caches.keys());
  expect(keys.join(',')).not.toContain('ocr-files');
});

test('قراءة العلبة على الجهاز تملا الصلاحية والتشغيلة، وبعد أول مرة تشتغل من غير نت', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'مرة واحدة تكفي (بطيئة)');
  test.setTimeout(300_000);
  await setup(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.goto('/#/cabinet/new');
  const img = await boxImage(page);
  await readBox(page, img, true);
  await expect(tb(page, /رقم التشغيلة/)).toHaveValue('2X7Q9');
  await expect(tb(page, /التركيز/)).toHaveValue('500 mg');
  await expect(tb(page, /عدد الوحدات في العبوة/)).toHaveValue('20');
  // سطر الاسم كزرار ⇒ الاسم التجاري
  await page.locator('.ocr-line', { hasText: 'PANADOL' }).click();
  await page.locator('.ocr-assign').getByRole('button', { name: 'الاسم التجاري' }).click();
  await expect(tb(page, /الاسم التجاري/)).toHaveValue(/PANADOL/);

  // من غير نت: مفيش رسالة تحميل، والقراءة تشتغل من الكاش
  await context.setOffline(true);
  await page.reload();
  await page.goto('/#/cabinet/new');
  await readBox(page, img, false);
});
