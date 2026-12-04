import { describe, expect, it } from 'vitest'
import viteConfig from '../vite.config.ts?raw'
import indexHtml from '../index.html?raw'

describe('deployment (GitHub Pages)', () => {
  it('serves from the /R3-prototype/ base path', () => {
    expect(viteConfig).toMatch(/base:\s*'\/R3-prototype\/'/)
  })

  it('has no absolute asset path that would skip the base', () => {
    // Vite adds the base to /favicon.svg at build time. Everything else must be the module entry.
    const absolute = indexHtml.match(/(?:href|src)="\/[^"]*"/g) ?? []
    expect(absolute.filter((attribute) => !/\/favicon\.svg"|\/src\/main\.tsx"/.test(attribute))).toEqual([])
  })
})
