/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/R3-prototype/',
  // The Kendo theme's SCSS still uses Sass's deprecated if() function; it works, so keep the build output quiet.
  css: { preprocessorOptions: { scss: { silenceDeprecations: ['if-function'] } } },
  // Playwright specs live in tests/ and run with `npm run test:e2e`.
  test: { include: ['src/**/*.test.{ts,tsx}'] },
})
