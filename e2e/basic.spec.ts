import { expect, test } from '@playwright/test';

const PAGES = [
  { link: 'الخزانة', heading: 'الخزانة' },
  { link: 'الصحة', heading: 'الصحة' },
  { link: 'الأسرة', heading: 'الأسرة' },
  { link: 'العلاجات', heading: 'العلاجات' },
  { link: 'المزيد', heading: 'المزيد' },
];

test('الصفحة RTL وبالعربية', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.getByText('صيدلية البيت').first()).toBeVisible();
});

test('التنقل بين الأقسام', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'التنقل الرئيسي' });
  for (const p of PAGES) {
    await nav.getByRole('link', { name: p.link }).click();
    await expect(page.getByRole('heading', { level: 1, name: p.heading })).toBeVisible();
  }
});

test('قاعدة البيانات المحلية تعمل في المتصفح', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('ابدأ من هنا')).toBeVisible();
  await expect(page.getByText('تعذر فتح قاعدة البيانات المحلية')).toHaveCount(0);
});

test('يفتح دون اتصال بعد التحميل الأول', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // نعيد التحميل مرة ليتحكم الـ Service Worker في الصفحة ويكتمل التخزين المؤقت
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('صيدلية البيت').first()).toBeVisible();
  await expect(page.getByText('ابدأ من هنا')).toBeVisible();
});

test('الوضع الليلي يتحفظ ويفضل بعد إعادة التحميل', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'ليلي' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'نهاري' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('صفحة الإعدادات فيها رقم الإصدار وزرار التحديث', async ({ page }) => {
  await page.goto('/#/settings');
  await expect(page.getByText('الإصدار الحالي')).toBeVisible();
  await expect(page.getByRole('button', { name: /البحث عن تحديث|تحديث الآن/ })).toBeVisible();
});
