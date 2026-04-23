import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Check if PWA is enabled via environment variable
const PWA_ENABLED = process.env.VITE_PWA_ENABLED !== 'false';

export default defineConfig({
  plugins: [
    react(),
    // Only include VitePWA if enabled
    ...(PWA_ENABLED ? [
      VitePWA({
        registerType: 'autoUpdate',
        // Use injectManifest strategy with custom SW
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        // Reference manifest.json from public directory
        manifestFilename: 'manifest.json',
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,gif,svg,woff,woff2,ttf,eot}'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/__/, /^\/api\//],
          // RuntimeCaching rules for API and external resources
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/api\.openweathermap\.org\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'weather-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 3600
                }
              }
            },
            {
              // Match same-origin /api/* for both dev (localhost:3001) and production
              urlPattern: ({ url }) => url.origin === new URL(process.env.VITE_APP_URL || self.location.origin).origin && url.pathname.startsWith('/api/'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 300
                }
              }
            }
          ],
          clientsClaim: true,
          skipWaiting: true
        },
        devOptions: {
          enabled: false
        }
      })
    ] : [])
  ],
  // Development proxy to forward /api calls to backend server
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api')
      }
    }
  }
})