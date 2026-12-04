import { expect, test, type Page } from '@playwright/test'
import { screens, widths } from './screens'

/** Where screenshots go. The pre-migration build is photographed into screens/before with SHOT_DIR, the current one into screens/after. */
const shots = process.env.SHOT_DIR ?? 'test-results/screens/after'

/** Anything wider than the viewport: the page, a scroll area, or any element poking out on the right. */
async function overflow(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const out: string[] = []
    if (document.documentElement.scrollWidth > width) out.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${width}`)
    for (const el of document.querySelectorAll<HTMLElement>('.final-shell, .final-screen, .steps, .steps-scroll, main')) if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.className || el.tagName} scrolls horizontally (${el.scrollWidth} > ${el.clientWidth})`)
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && (rect.right > width + 1 || rect.left < -1)) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} spans ${Math.round(rect.left)}..${Math.round(rect.right)} in a ${width}px viewport`)
    }
    return out.slice(0, 8)
  })
}

for (const width of widths) {
  test.describe(`${width}px wide`, () => {
    test.use({ viewport: { width, height: width >= 900 ? 900 : 852 } })
    for (const screen of screens) {
      test(screen.name, async ({ page }) => {
        await screen.open(page)
        await page.locator('h1').first().waitFor()
        await page.screenshot({ path: `${shots}/${screen.name}-${width}.png`, fullPage: false })
        expect(await overflow(page), `horizontal overflow on ${screen.name} at ${width}px`).toEqual([])
      })
    }
  })
}
