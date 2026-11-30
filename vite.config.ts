import { fileURLToPath, URL } from 'node:url';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// ملفات «قراءة العلبة» (Tesseract.js): بتتنسخ من node_modules لـ <base>/ocr/ وقت البناء (ومن غير نسخ في التطوير).
// مش داخلة في ملفات التطبيق المحفوظة مسبقًا (globIgnores): بتتحمّل أول مرة بس لما المستخدم يطلب القراءة.
const req = createRequire(import.meta.url);
const pkgDir = (name: string) => dirname(req.resolve(`${name}/package.json`));
const OCR_FILES: Record<string, string> = {
  'ocr/worker.min.js': join(pkgDir('tesseract.js'), 'dist/worker.min.js'),
  'ocr/core/tesseract-core-simd-lstm.wasm.js': join(pkgDir('tesseract.js-core'), 'tesseract-core-simd-lstm.wasm.js'),
  'ocr/core/tesseract-core-lstm.wasm.js': join(pkgDir('tesseract.js-core'), 'tesseract-core-lstm.wasm.js'),
  'ocr/lang/eng.traineddata.gz': join(pkgDir('@tesseract.js-data/eng'), '4.0.0_best_int/eng.traineddata.gz'),
  'ocr/lang/ara.traineddata.gz': join(pkgDir('@tesseract.js-data/ara'), '4.0.0_best_int/ara.traineddata.gz'),
};
function ocrFiles(): Plugin {
  return {
    name: 'home-pharmacy-ocr-files',
    configureServer(server) {
      server.middlewares.use((req0, res, next) => {
        const path = (req0.url ?? '').split('?')[0].replace(/^\/+/, '').replace(base.replace(/^\/+/, ''), '');
        const src = OCR_FILES[path];
        if (!src) return next();
        res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
        res.end(readFileSync(src));
      });
    },
    generateBundle() {
      for (const [fileName, src] of Object.entries(OCR_FILES)) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(src) });
      }
    },
  };
}

// على GitHub Pages يعمل الموقع تحت مسار فرعي (/اسم-المستودع/)، فيُمرَّر عبر BASE_PATH
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      react: 'preact/compat',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
    },
  },
  plugins: [
    preact(),
    ocrFiles(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'صيدلية البيت',
        short_name: 'صيدلية البيت',
        description: 'تنظيم أدوية المنزل والملف الصحي للأسرة',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        start_url: base,
        scope: base,
        theme_color: '#0b4f5c',
        background_color: '#f3f7f8',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['ocr/**'],
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/ocr\//],
        runtimeCaching: [
          {
            // ملفات القراءة: أول مرة من النت وبعدها من الكاش (تشتغل أوفلاين)
            urlPattern: ({ url }) => url.pathname.includes('/ocr/'),
            handler: 'CacheFirst',
            options: { cacheName: 'ocr-files', cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/tests/setup.ts'],
  },
});
