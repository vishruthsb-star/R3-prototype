import { expect, test, type Page } from '@playwright/test'
import { BARE, button, scenario, seed } from './helpers'

const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/

/** Positions of the Home pieces, in the page's own coordinates. */
async function layout(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => { const el = document.querySelector(selector); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } }
    const cards = [...document.querySelectorAll<HTMLElement>('.home-scroll .final-card')].map((el) => el.querySelector('h2')?.textContent ?? '')
    const scroll = document.querySelector<HTMLElement>('.home-scroll')!
    const children = [...scroll.children].filter((el) => getComputedStyle(el).display !== 'none')
    const last = children[children.length - 1].getBoundingClientRect()
    const button = document.querySelector<HTMLElement>('.home > .ui-bottom .k-button')!
    const label = document.createRange(); label.selectNodeContents(button.querySelector('.k-button-text') ?? button)
    const text = label.getBoundingClientRect()
    return {
      header: box('.home-header'), h1: box('.home-header h1'), note: box('.home-scroll > .ui-help'), cards,
      firstCard: box('.home-scroll .final-card'), bar: box('.home > .ui-bottom'), button: box('.home > .ui-bottom .k-button'), nav: box('.final-nav'),
      scrollBox: box('.home-scroll'), lastBottom: last.bottom, scrollable: scroll.scrollHeight > scroll.clientHeight,
      labelCentre: { x: (text.left + text.right) / 2, y: (text.top + text.bottom) / 2 }, viewport: { w: document.documentElement.clientWidth, h: window.innerHeight },
      bodyText: document.body.innerText,
    }
  })
}

test.describe('Home: order and content', () => {
  test('a fresh day: header, note, emergency contact first, no Today card, no Recent reports', async ({ page }) => {
    await scenario(page, 'fresh')
    const l = await layout(page)
    expect(l.cards, 'with no report today the only card is the emergency contact').toEqual(['Site emergency contact'])
    expect(l.h1!.top).toBeLessThan(l.note!.top)
    expect(l.note!.bottom).toBeLessThanOrEqual(l.firstCard!.top)
    await expect(page.getByRole('heading', { name: /^Good morning, / })).toBeVisible()
    await expect(page.getByText("This demo doesn't send reports.")).toBeVisible()
    await expect(page.getByRole('link', { name: /Site Security/ })).toHaveAttribute('href', /^tel:/)
    await expect(page.getByRole('heading', { name: 'Today', exact: true })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Recent reports' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'See all' })).toHaveCount(0)
    expect(l.bodyText).not.toMatch(ISO_DATE)
    await expect(button(page, "Start today's report")).toBeVisible()
  })

  test('once a report exists the Today card follows the emergency contact', async ({ page }) => {
    await scenario(page, 'in-progress')
    const l = await layout(page)
    expect(l.cards).toEqual(['Site emergency contact', 'Today'])
    await expect(page.getByText('0 hazards · 0 flags · 0 pending tasks')).toBeVisible()
    await expect(page.getByText('Last updated: Not submitted yet')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Continue report: Step \d of 6, / })).toBeVisible()
  })

  test('counts are singular for one: 1 hazard, 1 flag, 1 pending task', async ({ page }) => {
    await seed(page, { walk: 'all', arc: true, hazard: true, submit: true })
    await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible()
    await expect(page.getByText(/^1 hazard · 1 flag · 1 pending task$/)).toBeVisible()
    expect((await layout(page)).bodyText).not.toMatch(/\b1 (hazards|flags|tasks)\b/)
    await expect(button(page, "View today's report")).toBeVisible()
  })

  test('Reports shows friendly dates and correct plurals', async ({ page }) => {
    await seed(page, { walk: 'all', submit: true })
    await button(page, 'Reports').click()
    const text = await page.locator('main').innerText()
    expect(text).not.toMatch(ISO_DATE)
    expect(text).not.toMatch(/\b1 (versions|hazards)\b/)
    expect(text).not.toMatch(/\b(0|[2-9]) (version|hazard)\b/)
    const rows = await page.locator('.report-row').allInnerTexts()
    expect(rows.length).toBeGreaterThan(1)
    for (const row of rows) expect(row, 'a date like Thursday, December 3 and counts').toMatch(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), [A-Z][a-z]+ \d{1,2}[\s\S]*\d+ versions? · \d+ hazards?/)
  })
})

for (const [width, height] of [[320, 568], [360, 740], [393, 852], [430, 932], [1280, 800]]) {
  test.describe(`Home primary action at ${width}px`, () => {
    test.use({ viewport: { width, height } })
    for (const name of ['fresh', 'in-progress', 'submitted']) {
      test(`${name}: a 56px full-width bar directly above the navigation, label centred`, async ({ page }) => {
        await scenario(page, name)
        const l = await layout(page)
        const bar = l.bar!, button = l.button!, nav = l.nav!
        expect(button.height, 'button height').toBeGreaterThanOrEqual(55.5)
        // Phones: the navigation is a bar under the screen. From 900px it is a left rail, so the bar ends the content column instead.
        if (width < 900) expect(Math.abs(bar.bottom - nav.top), 'the bar sits directly on the navigation').toBeLessThanOrEqual(1)
        else expect(Math.abs(bar.bottom - l.viewport.h), 'the bar sits at the bottom of the content column').toBeLessThanOrEqual(1)
        // Full width of the bar, less the bar's own padding
        expect(bar.width - button.width, 'button spans the bar').toBeLessThanOrEqual(33)
        expect(Math.abs(l.labelCentre.x - (button.left + button.right) / 2), 'label centred horizontally').toBeLessThanOrEqual(2)
        expect(Math.abs(l.labelCentre.y - (button.top + button.bottom) / 2), 'label centred vertically').toBeLessThanOrEqual(2)
        // Inside the screen: not below the viewport, and not part of the scrolling content
        expect(nav.bottom).toBeLessThanOrEqual(l.viewport.h + 1)
        expect(bar.bottom).toBeLessThanOrEqual(l.viewport.h + 1)
        expect(l.scrollBox!.bottom, 'the scroll area ends where the bar begins').toBeLessThanOrEqual(bar.top + 1)
        // Nothing hidden behind the bar: scroll to the end and the last card is above it
        await page.locator('.home-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight })
        const after = await layout(page)
        expect(after.lastBottom, 'last content clears the bar').toBeLessThanOrEqual(after.bar!.top + 1)
      })
    }
  })
}

test('on a short screen the content scrolls and the bar stays put', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 })
  await scenario(page, 'in-progress')
  const before = await layout(page)
  expect(before.scrollable, 'the content is taller than the space above the bar').toBe(true)
  await page.locator('.home-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight })
  const after = await layout(page)
  expect(after.bar!.top).toBeCloseTo(before.bar!.top, 0)
  expect(after.lastBottom).toBeLessThanOrEqual(after.bar!.top + 1)
})

test('the bar stays inside the phone screen in the iPhone frame', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(BARE)
  await page.evaluate(() => localStorage.clear())
  await page.goto('./?scenario=in-progress')
  const frame = page.frameLocator('iframe')
  const primary = frame.getByRole('button', { name: /^Continue report/ })
  await expect(primary).toBeVisible()
  const screen = (await page.locator('iframe').boundingBox())!
  const bar = (await frame.locator('.home > .ui-bottom').boundingBox())!
  const nav = (await frame.locator('.final-nav').boundingBox())!
  const button = (await primary.boundingBox())!
  expect(button.height).toBeGreaterThanOrEqual(55.5)
  expect(Math.abs(bar.y + bar.height - nav.y), 'bar directly above the navigation').toBeLessThanOrEqual(1)
  expect(bar.x).toBeGreaterThanOrEqual(screen.x - 0.5)
  expect(bar.x + bar.width).toBeLessThanOrEqual(screen.x + screen.width + 0.5)
  expect(nav.y + nav.height, 'the navigation (and so the bar) is inside the phone screen').toBeLessThanOrEqual(screen.y + screen.height + 1)
  await primary.click()
  await expect(frame.getByRole('heading', { level: 1 }).first()).not.toContainText('Good morning')
})
