# صيدلية البيت

تطبيق ويب PWA بالعربية (RTL) لإدارة أدوية المنزل والملف الصحي للأسرة. يعمل بالكامل دون اتصال، ويمكن تثبيته على الهاتف.
بنفس تصميم «الورشة الفنية» بألوان طبية، مع وضع ليلي ونهاري وزر تحديث. السجل: `CHANGELOG.md`، وتعليمات العمل: `CLAUDE.md`، والمعمارية: `docs/ARCHITECTURE.md`.

## التشغيل

```bash
npm install
npm run dev          # تطوير
npm run typecheck    # فحص الأنواع
npm run lint         # قاعدة فصل الطبقات
npm test             # Vitest
npm run build        # بناء الإنتاج
npm run e2e          # Playwright (يبني ويشغّل preview تلقائيًا)
# أول مرة لـ Playwright: npx playwright install chromium
```

## النشر

بعد الدمج في `main` يبني GitHub Actions التطبيق وينشره على GitHub Pages تلقائيًا.
