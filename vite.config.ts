/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/R3-prototype/',
  // Playwright specs live in tests/ and run with `npm run test:e2e`.
  test: { include: ['src/**/*.test.{ts,tsx}'] },
})
