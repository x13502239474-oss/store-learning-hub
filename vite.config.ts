import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages 部署在子路径下（/仓库名/），通过 VITE_BASE 注入；本地开发默认根路径
export default defineConfig(() => {
  const base = process.env.VITE_BASE || '/'

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/*.png'],
        manifest: {
          name: '老赖不赖 / 美百年门店学习',
          short_name: '门店学习',
          description:
            '门店短视频与直播实战学习平台：好案例、强人设、拍摄教程、剪辑教程、直播陪跑',
          lang: 'zh-CN',
          theme_color: '#1c1917',
          background_color: '#f7f3ec',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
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
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,mp4}'],
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // 云端上传的图片：缓存优先，离线也能回看
              urlPattern:
                /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/.*\.(?:jpg|jpeg|png|webp|gif|avif)(?:\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sl-media-images',
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 900,
    },
  }
})
