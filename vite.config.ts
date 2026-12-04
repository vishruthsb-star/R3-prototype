/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/R3-prototype/',
  // The Kendo theme's SCSS still uses Sass's deprecated if() function; it works, so keep the build output quiet.
  css: { preprocessorOptions: { scss: { silenceDeprecations: ['if-function'] } } },
  // Only scan the app's own entry for dependencies. spike.html (the throwaway Kendo spike) imports premium packages the app does not
  // install, and a failed scan makes Vite skip pre-bundling for everything.
  optimizeDeps: { entries: ['index.html'] },
  // Playwright specs live in tests/ and run with `npm run test:e2e`.
  test: { include: ['src/**/*.test.{ts,tsx}'] },
})
