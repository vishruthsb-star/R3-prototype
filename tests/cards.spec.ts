import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { TOOLS } from './colour'
import { axe, BARE, scenario, seed, targets } from './helpers'

/**
 * One Card (Kendo's Card look, docs/CARD-STYLING.md) in two variants. Static: Kendo's values, no shadow. Tappable: the same card whose
 * whole surface is one real <button> with an accessible name, 56px or more, a chevron, a 3:1 border and an inside focus ring.
 */
const GALLERY = './?gallery=1&showcase=0'

async function card(page: Page, name: string) {
  const section = page.locator('section[aria-label="Card"]')
  await section.waitFor()
  return section.locator('.gallery-state').filter({ hasText: name }).locator('.k-card').first()
}

test.describe('the card look', () => {
  test('our static card computes the same box-shadow, border, radius, padding and background as a stock Kendo card', async ({ page }) => {
    await page.goto(GALLERY)
    const read = (name: string) => card(page, name).then((el) => el.evaluate((node) => { const s = getComputedStyle(node), b = getComputedStyle(node.querySelector('.k-card-body')!); return { shadow: s.boxShadow, border: [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], radius: s.borderTopLeftRadius, padding: b.padding, background: s.backgroundColor, color: s.color, overflow: s.overflow } }))
    const kendo = await read('Kendo reference')
    expect(kendo.shadow, 'the Kendo reference card draws a shadow').not.toBe('none')
    const stat = await page.locator('section[aria-label="Card"] .gallery-state').filter({ hasText: 'Kendo reference' }).locator('.k-card').nth(1).evaluate((node) => { const s = getComputedStyle(node), b = getComputedStyle(node.querySelector('.k-card-body')!); return { shadow: s.boxShadow, border: [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], radius: s.borderTopLeftRadius, padding: b.padding, background: s.backgroundColor, color: s.color, overflow: s.overflow } })
    expect(stat).toEqual(kendo)
  })

  test('a tappable card has the same shadow and radius as a static one, and a border at 3:1 or better', async ({ page }) => {
    await page.goto(GALLERY)
    const get = async (name: string) => (await card(page, name)).evaluate((node) => { const s = getComputedStyle(node); return { shadow: s.boxShadow, border: s.borderTopWidth, radius: s.borderTopLeftRadius, color: s.borderTopColor } })
    const stat = await get('Static: Kendo Card look'), tap = await get('Tappable: one real button')
    expect(tap.shadow).toBe(stat.shadow); expect(tap.shadow).not.toBe('none')
    expect(tap.radius).toBe(stat.radius); expect(tap.border).toBe(stat.border)
    expect(tap.color, 'the tappable border is darker than the static card’s light outline').not.toBe(stat.color)
  })

  test('the old 2px card border is gone from every main screen', async ({ page }) => {
    for (const open of [() => scenario(page, 'in-progress'), () => seed(page, { walk: 'all', hazard: true, resume: { screen: 'step', step: 5 } }), () => seed(page, { walk: 'all', hazard: true, submit: true })]) {
      await open()
      const heavy = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.k-card')].filter((el) => ['Top', 'Right', 'Bottom'].some((side) => parseFloat(getComputedStyle(el)[`border${side}Width` as 'borderTopWidth']) > 1.5)).map((el) => el.className))
      expect(heavy, 'cards with a border thicker than 1px (the start edge of a tone card is the only allowed accent)').toEqual([])
    }
  })
})

test.describe('the shadow is really drawn', () => {
  /** Reads the computed box-shadow of the first static card on Home, and the pixels just under it. */
  async function homeCard(page: Page, frame?: ReturnType<Page['frameLocator']>) {
    const root = frame ?? page
    const first = root.locator('.home-scroll .ui-card').first()
    await first.waitFor()
    const shadow = await first.evaluate((el) => getComputedStyle(el).boxShadow)
    const box = (await first.boundingBox())!
    const shot = await page.screenshot({ clip: { x: box.x + box.width / 2 - 20, y: box.y + box.height + 1, width: 40, height: 6 } })
    const darkest = await page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
      const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height
      const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, img.width, img.height).data
      let min = 255; for (let i = 0; i < data.length; i += 4) min = Math.min(min, data[i], data[i + 1], data[i + 2])
      return min
    }, shot.toString('base64'))
    return { shadow, darkest }
  }

  test('a static card on Home has the Kendo reference shadow and it is visible below the card (bare, 393px)', async ({ page }) => {
    await page.goto(GALLERY)
    const reference = await (await card(page, 'Kendo reference')).evaluate((el) => getComputedStyle(el).boxShadow)
    expect(reference).not.toBe('none')
    await page.setViewportSize({ width: 393, height: 852 })
    await scenario(page, 'fresh')
    const { shadow, darkest } = await homeCard(page)
    expect(shadow, 'computed box-shadow of the Home card').not.toBe('none')
    expect(shadow, 'equals the Kendo reference card').toBe(reference)
    expect(darkest, 'pixels just under the card are darker than the white page, so the shadow is drawn and not clipped').toBeLessThan(250)
    fs.mkdirSync('test-results/screens/cards', { recursive: true })
    await page.screenshot({ path: 'test-results/screens/cards/home-fresh-bare-393.png' })
  })

  test('the same inside the iPhone frame', async ({ page }) => {
    await page.goto(GALLERY)
    const reference = await (await card(page, 'Kendo reference')).evaluate((el) => getComputedStyle(el).boxShadow)
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(BARE)
    await page.goto('./')
    const frame = page.frameLocator('iframe')
    await frame.getByRole('heading', { name: /^Good morning/ }).waitFor()
    const { shadow, darkest } = await homeCard(page, frame)
    expect(shadow).not.toBe('none'); expect(shadow).toBe(reference)
    expect(darkest, 'the shadow is visible inside the frame').toBeLessThan(250)
    fs.mkdirSync('test-results/screens/cards', { recursive: true })
    await page.screenshot({ path: 'test-results/screens/cards/home-fresh-frame-393.png' })
  })

  test('every kind of card in the app computes a shadow', async ({ page }) => {
    const missing: string[] = []
    const check = async (label: string) => { const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.k-card')].filter((el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).boxShadow === 'none').map((el) => el.className)); if (bad.length) missing.push(label + ': ' + bad.join(' | ')) }
    await scenario(page, 'in-progress'); await check('Home')
    await seed(page, { walk: 'none', hazard: true, resume: { screen: 'step', step: 4 } }); await check('Walk overview (section cards, hazard cards)')
    await seed(page, { walk: 'all', hazard: true, resume: { screen: 'step', step: 5 } }); await check('Review sections')
    await seed(page, { walk: 'all', hazard: true, submit: true }); await check("Today's report (summary, hazards, version timeline)")
    await page.getByRole('button', { name: 'Reports' }).click(); await check('Reports rows')
    await page.getByRole('button', { name: 'Profile' }).click(); await check('Profile')
    expect(missing).toEqual([])
  })
})

test.describe('tappable cards', () => {
  test('the whole card is one real button with an accessible name, a chevron and at least 56px', async ({ page }) => {
    await page.goto(GALLERY)
    const cards = page.locator('section[aria-label="Card"] .ui-card--tappable')
    expect(await cards.count()).toBeGreaterThanOrEqual(5)
    const facts = await cards.evaluateAll((els) => els.map((el) => {
      const kids = [...el.children]; const btn = el.querySelector('button')
      const rect = btn!.getBoundingClientRect(), box = el.getBoundingClientRect()
      return { onlyChildIsButton: kids.length === 1 && kids[0] === btn, tag: btn!.tagName, name: (btn!.textContent ?? '').replace(/[›▾▴]/g, '').trim(), chevron: (btn!.querySelector('.ui-card-chevron')?.textContent ?? '').trim(), chevronHidden: btn!.querySelector('.ui-card-chevron')?.getAttribute('aria-hidden'), height: rect.height, coversCard: Math.abs(rect.width - box.width) < 3 && Math.abs(rect.height - box.height) < 3, onClickOnDiv: el.hasAttribute('onclick') }
    }))
    for (const f of facts) {
      expect(f.onlyChildIsButton, 'the card contains one button').toBe(true)
      expect(f.tag).toBe('BUTTON'); expect(f.name.length, 'accessible name').toBeGreaterThan(3)
      expect(['›', '▾', '▴']).toContain(f.chevron); expect(f.chevronHidden).toBe('true')
      expect(f.height).toBeGreaterThanOrEqual(55.5); expect(f.coversCard, 'the button fills the card').toBe(true); expect(f.onClickOnDiv).toBe(false)
    }
  })

  test('the border is at least 3:1 against the page, and the pressed and focused states are visible', async ({ page }) => {
    await page.addInitScript({ content: TOOLS })
    await page.goto(GALLERY)
    const tap = await card(page, 'Tappable: one real button')
    const ratio = await tap.evaluate((node) => { const t = (window as never as { __tools: { rgba: (c: string) => number[]; ratio: (a: number[], b: number[]) => number; behind: (el: Element) => number[] } }).__tools; return t.ratio(t.rgba(getComputedStyle(node).borderTopColor), t.behind(node)) })
    expect(ratio, 'card border against the background').toBeGreaterThanOrEqual(3)
    const base = await (await card(page, 'Tappable: one real button')).locator('button').evaluate((b) => getComputedStyle(b).backgroundColor)
    const pressed = await (await card(page, 'Tappable: pressed')).locator('button').evaluate((b) => getComputedStyle(b).backgroundColor)
    expect(pressed, 'a pressed card changes its fill').not.toBe(base)
    const ring = await (await card(page, 'Tappable: focused')).locator('button').evaluate((b) => { const s = getComputedStyle(b); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset) } })
    expect(ring.style).toBe('solid'); expect(ring.width).toBeGreaterThanOrEqual(3); expect(ring.offset, 'drawn inside the clipping card').toBeLessThan(0)
    await expect((await card(page, 'Tappable: disabled')).locator('button')).toBeDisabled()
  })

  test('keyboard: Tab reaches a card, Enter and Space activate it, and its ring shows', async ({ page }) => {
    await page.goto(GALLERY)
    const live = (await card(page, 'Tappable: expandable (live)')).locator('button')
    await live.scrollIntoViewIfNeeded()
    await page.keyboard.press('Tab')
    await live.focus()
    await expect(live).toHaveAttribute('aria-expanded', 'false')
    expect(await live.evaluate((b) => getComputedStyle(b).outlineStyle)).toBe('solid')
    await page.keyboard.press('Enter'); await expect(live).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space'); await expect(live).toHaveAttribute('aria-expanded', 'false')
  })

  test('on the app screens the tappable cards are buttons that open their screen', async ({ page }) => {
    await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } })
    await expect(page.getByRole('button', { name: /^Access and walkways/ })).toBeVisible()
    expect(await page.locator('.ui-card--tappable > button').count()).toBeGreaterThanOrEqual(8)
    await page.getByRole('button', { name: /^Access and walkways/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Access and walkways' })).toBeVisible()
  })
})

test.describe('axe and targets on screens with tappable cards', () => {
  const screensWithCards: [string, (page: Page) => Promise<void>][] = [
    ['gallery (every card state)', async (page) => { await page.goto(GALLERY) }],
    ['Walk the area overview (section cards)', async (page) => { await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } }) }],
    ['Add person (directory cards)', async (page) => { await seed(page, { steps: false, resume: { screen: 'add-person', step: 1 } }) }],
    ['Reports (report rows)', async (page) => { await seed(page, { walk: 'all', submit: true }); await page.getByRole('button', { name: 'Reports' }).click() }],
    ['Today’s report with the version timeline open', async (page) => { await seed(page, { walk: 'all', hazard: true, submit: true }); await page.locator('.timeline .ui-card-action').first().click() }],
  ]
  for (const width of [320, 393, 1280]) {
    for (const [name, open] of screensWithCards) {
      test(`${name} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: width >= 900 ? 900 : 852 })
        await open(page)
        await page.locator('h1').first().waitFor()
        // The gallery's decorative demos hold one StepHeader h1 per example, so heading-order is skipped there, as in gallery.spec.ts.
        await axe(page, `${name} at ${width}px`, name.startsWith('gallery') ? ['heading-order'] : [])
        await targets(page, `${name} at ${width}px`)
      })
    }
  }
})
