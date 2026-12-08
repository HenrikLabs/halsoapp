import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Genererar appikonerna från public/ikon.svg. Körs med `npm run ikoner`
// när ikonen ändras. De färdiga PNG-filerna checkas in.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: { background: '#2E6B57' } },
    apple: { ...minimal2023Preset.apple, padding: 0.1, resizeOptions: { background: '#2E6B57' } },
  },
  images: ['public/ikon.svg'],
})
