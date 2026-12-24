/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// رقم الإصدار من build.gradle (المالك يرفعه هناك): يُرسل مع كل خطأ في سجلّ الأخطاء (errorLog.js)
const appVersion = (() => {
  try { return readFileSync('android/app/build.gradle', 'utf8').match(/versionName\s+"([^"]+)"/)[1] } catch { return 'dev' }
})()

// https://vite.dev/config/
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  test: {
    environment: 'node',
  },
  // استخدم './' ليتمكن الأندرويد من العثور على الملفات في أي بيئة
  base: './',
  plugins: [
    react(),
    // للموقع وحده: src/utils/webShell.js يسجّل عامل الخدمة خارج التطبيق فقط
    VitePWA({
      injectRegister: null,
      registerType: 'prompt',
      manifest: {
        name: 'خماسيات',
        short_name: 'خماسيات',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#f4f6f8',
        theme_color: '#0f5132',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        // صفحات المصحف 47 ميغابايت: تُخزَّن كل صفحة عند أول فتح لها، لا كلّها دفعة واحدة
        globPatterns: ['**/*.{js,css,html,woff2,mp3,svg,png}'],
        globIgnores: ['mushaf/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // صور «جلد الحيوان»: لمن اختارها وحده
        runtimeCaching: [{
          urlPattern: /\/assets\/(skin|thumb)-/,
          handler: 'CacheFirst',
          options: { cacheName: 'skins', expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } },
        }, {
          urlPattern: /\/mushaf\//,
          handler: 'CacheFirst',
          options: {
            cacheName: 'mushaf-pages',
            expiration: { maxEntries: 700 },
            cacheableResponse: { statuses: [200] },
          },
        }],
      },
    }),
  ],
  server: {
    host: true, // يسمح بالوصول من أجهزة الشبكة المحلية
  },
})
