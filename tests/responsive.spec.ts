import { expect, test, type Page } from '@playwright/test'
import { scenario, seed } from './helpers'

const widths = [320, 360, 393, 430, 1280]
const hazardDraft = { id: 'x', category: 'Access and walkways', whatWhere: '', mitigationChips: [], mitigationText: '', canMitigate: 'unanswered', notified: [], urgency: 'unanswered' }

const screens: { name: string; open: (page: Page) => Promise<void> }[] = [
  { name: 'home', open: async (page) => { await scenario(page, 'fresh') } },
  { name: 'crew', open: async (page) => { await seed(page, { steps: false, resume: { screen: 'step', step: 1 } }) } },
  { name: 'walk-overview', open: async (page) => { await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } }) } },
  { name: 'walk-category', open: async (page) => { await seed(page, { walk: 'none', resume: { screen: 'walk-category', step: 4, categoryId: 'energy' } }) } },
  { name: 'hazard-record', open: async (page) => { await seed(page, { walk: 'all', resume: { screen: 'hazard-record', step: 4, categoryId: 'access', returnTo: 'category', draft: hazardDraft } }) } },
  { name: 'review', open: async (page) => { await seed(page, { walk: 'none', hazard: true, resume: { screen: 'step', step: 5 } }) } },
  { name: 'reports', open: async (page) => { await seed(page, { walk: 'all', submit: true }); await page.getByRole('button', { name: 'Reports' }).click() } },
]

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
        await page.screenshot({ path: `test-results/screens/${screen.name}-${width}.png`, fullPage: false })
        expect(await overflow(page), `horizontal overflow on ${screen.name} at ${width}px`).toEqual([])
      })
    }
  })
}
