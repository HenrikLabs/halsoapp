/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const paket = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// Appen ligger under /halsoapp/ på GitHub Pages. base, scope och start_url måste stämma.
const BAS = '/halsoapp/'

export default defineConfig({
  base: BAS,
  define: {
    __APPVERSION__: JSON.stringify(paket.version),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'ikon.svg'],
      manifest: {
        id: BAS,
        name: 'Stadig',
        short_name: 'Stadig',
        description: 'Personlig app för kost, matlagning, träning och hälsa.',
        lang: 'sv',
        dir: 'ltr',
        scope: BAS,
        start_url: BAS,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7F5F1',
        theme_color: '#2E6B57',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallback: `${BAS}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    setupFiles: ['./src/testsetup.ts'],
    include: ['src/**/*.test.ts'],
  },
})
