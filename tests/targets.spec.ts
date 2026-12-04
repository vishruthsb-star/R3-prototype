import fs from 'node:fs'
import { expect, test } from '@playwright/test'
import { axe, targets } from './helpers'
import { screens, widths } from './screens'

/**
 * DD-05 and DD-22 on every main screen at every width: each interactive element is at least 56px high and wide (the bottom
 * navigation 64px high), neighbours are at least 8px apart, and axe finds nothing (including 7:1 text contrast).
 * The smallest sizes found are written to test-results/targets/ so docs/KENDO-MIGRATION-RESULTS.md can quote real numbers.
 */
for (const width of widths) {
  test.describe(`${width}px wide`, () => {
    test.use({ viewport: { width, height: width >= 900 ? 900 : 852 } })
    for (const screen of screens) {
      test(`targets and contrast: ${screen.name}`, async ({ page }) => {
        await screen.open(page)
        await page.locator('h1').first().waitFor()
        const label = `${screen.name} at ${width}px`
        await axe(page, label)
        const stats = await targets(page, label)
        // Exact floors, so a regression is named even if the soft-expect list above scrolls past:
        expect(stats.elements, `${label} has interactive elements`).toBeGreaterThan(0)
        expect(stats.minWidth, `${label}: narrowest target`).toBeGreaterThanOrEqual(55.5)
        expect(stats.minHeight, `${label}: shortest target outside the navigation`).toBeGreaterThanOrEqual(55.5)
        expect(stats.navMinHeight === Infinity || stats.navMinHeight >= 63.5, `${label}: navigation buttons are ${stats.navMinHeight}px high, need 64`).toBe(true)
        expect(stats.minGap === Infinity || stats.minGap >= 7.5, `${label}: closest neighbours are ${stats.minGap}px apart, need 8`).toBe(true)
        fs.mkdirSync('test-results/targets', { recursive: true })
        fs.writeFileSync(`test-results/targets/${screen.name}-${width}.json`, JSON.stringify({ screen: screen.name, width, ...stats }))
      })
    }
  })
}
