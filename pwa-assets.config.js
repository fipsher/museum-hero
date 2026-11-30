import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Generates PNG app icons (incl. iOS apple-touch-icon and Android maskable) from public/icon.svg.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#b3261e' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#b3261e' } },
  },
  images: ['public/icon.svg'],
});
