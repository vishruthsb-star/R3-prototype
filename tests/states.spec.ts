import { expect, test, type Page } from '@playwright/test'
import { button, radio, scenario, seed } from './helpers'
import { screens } from './screens'

/**
 * DD-22 / DD-19 beyond axe: no state is carried by colour alone, controls and focus rings reach 3:1 against what is behind them
 * (WCAG 1.4.11; text is held to 7:1 by the axe audits), and a focus ring is never clipped or missing.
 * Colours are read as the browser resolves them (Kendo's tokens use oklch and relative colours), by painting them on a canvas.
 */
const TOOLS = `
window.__tools = (() => {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const rgba = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const behind = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.99) return c } return [255, 255, 255, 1] }
  const name = (el) => el.tagName.toLowerCase() + ' "' + (el.getAttribute('aria-label') || el.innerText || el.value || el.className).toString().trim().replace(/\\s+/g, ' ').slice(0, 30) + '"'
  return { rgba, ratio, behind, name }
})()
`

async function withTools(page: Page) { await page.addInitScript({ content: TOOLS }) }

test.describe('no state is colour alone', () => {
  test('a selected answer carries a check mark; a pressed tile carries a check, an unpressed one a circle', async ({ page }) => {
    await withTools(page)
    await scenario(page, 'fresh')
    await button(page, "Start today's report").click()
    await radio(page, 'Data Center Site A').click()
    const selected = await page.locator('[role=radio][aria-checked=true]').allInnerTexts()
    expect(selected, 'exactly one option is selected, and it shows ✓').toHaveLength(1)
    expect(selected[0]).toContain('✓')
    for (const text of await page.locator('[role=radio][aria-checked=false]').allInnerTexts()) expect(text, 'unselected options have no ✓').not.toContain('✓')
    await seed(page, { steps: false, resume: { screen: 'step', step: 3 } })
    await page.getByRole('button', { name: 'Hard hat', pressed: false }).first().click()
    expect(await page.locator('button[aria-pressed=true]').first().innerText()).toContain('✓')
    expect(await page.locator('button[aria-pressed=false]').first().innerText()).toContain('○')
  })

  test('statuses, flags and stop-work panels each have an icon and words', async ({ page }) => {
    await withTools(page)
    await seed(page, { walk: 'none', hazard: true, orientation: 'no', resume: { screen: 'step', step: 4 } })
    const pills = await page.locator('.ui-status').evaluateAll((els) => els.map((el) => ({ icon: el.querySelector('[aria-hidden=true]')?.textContent?.trim() ?? '', words: (el.textContent ?? '').replace(el.querySelector('[aria-hidden=true]')?.textContent ?? '', '').trim() })))
    expect(pills.length).toBeGreaterThan(0)
    for (const pill of pills) { expect(pill.icon, 'status icon').not.toBe(''); expect(pill.words.length, 'status words').toBeGreaterThan(3) }
    await seed(page, { walk: 'all', hazard: true, orientation: 'no', resume: { screen: 'step', step: 5 } })
    const flags = await page.locator('.review-unsafe .flag-group h3').evaluateAll((els) => els.map((el) => ({ icon: el.querySelector('[aria-hidden=true]')?.textContent?.trim() ?? '', text: el.textContent ?? '' })))
    expect(flags.length, 'Review lists the flags').toBeGreaterThan(0)
    for (const flag of flags) { expect(flag.icon).not.toBe(''); expect(flag.text.trim().length).toBeGreaterThan(4) }
    const banners = await page.locator('.ui-flag, .ui-stop').evaluateAll((els) => els.map((el) => ({ icon: el.querySelector('strong [aria-hidden=true]')?.textContent?.trim() ?? '', words: el.querySelector('strong')?.textContent ?? '' })))
    for (const banner of banners) { expect(banner.icon).not.toBe(''); expect(banner.words.trim().length).toBeGreaterThan(4) }
  })

  test('a blocked button says why in words, a field error is words plus aria-invalid, an unavailable choice says why', async ({ page }) => {
    await scenario(page, 'fresh')
    await button(page, "Start today's report").click()
    const next = page.locator('.ui-bottom').getByRole('button', { name: 'Continue' })
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await expect(page.locator('.ui-reason')).toContainText('Still needed')
    await page.goto('./?gallery=1&showcase=0')
    const field = page.getByRole('textbox', { name: 'Field with an error' })
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Enter a name to add this person.')).toBeVisible()
    await expect(page.getByRole('radio', { name: /A hazard was resolved/ })).toContainText('No open hazards to resolve')
  })

  test('the current tab differs from the others by weight and a bar, not just colour', async ({ page }) => {
    for (const width of [393, 1280]) {
      await page.setViewportSize({ width, height: 852 })
      await scenario(page, 'fresh')
      const tabs = await page.locator('.final-nav .ui-nav-item').evaluateAll((els) => els.map((el) => { const s = getComputedStyle(el); return { current: el.getAttribute('aria-current') === 'page', weight: Number(s.fontWeight), bar: s.boxShadow !== 'none' } }))
      const current = tabs.find((tab) => tab.current)!
      expect(current.bar, `a bar marks the current tab at ${width}px`).toBe(true)
      for (const other of tabs.filter((tab) => !tab.current)) { expect(other.bar).toBe(false); expect(current.weight, 'current tab is bolder').toBeGreaterThan(other.weight) }
    }
  })
})

test.describe('contrast of controls and focus rings', () => {
  test.use({ viewport: { width: 393, height: 852 } })
  for (const screen of screens) {
    test(`controls are at least 3:1 against their background, and every focus ring is visible: ${screen.name}`, async ({ page }) => {
      await withTools(page)
      await screen.open(page)
      await page.locator('h1').first().waitFor()

      // 1. Each bounded control (border, inset ring or fill) separates from what is behind it at 3:1.
      const weak = await page.evaluate(() => {
        const t = (window as never as { __tools: { rgba: (c: string) => number[]; ratio: (a: number[], b: number[]) => number; behind: (el: Element) => number[]; name: (el: Element) => string } }).__tools
        const out: string[] = []
        for (const el of document.querySelectorAll<HTMLElement>('.k-button:not(.ui-nav-item), .k-input, .ui-file')) {
          const rect = el.getBoundingClientRect(); if (!rect.width || (el as HTMLButtonElement).disabled || el.classList.contains('review-link')) continue
          const s = getComputedStyle(el); const back = t.behind(el)
          const marks: number[][] = []
          if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') marks.push(t.rgba(s.borderTopColor))
          const inset = /inset/.test(s.boxShadow) ? s.boxShadow.match(/(rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\))/)?.[0] : undefined
          if (inset) marks.push(t.rgba(inset))
          const fill = t.rgba(s.backgroundColor); if (fill[3] > 0.99) marks.push(fill)
          if (!marks.length) continue
          const best = Math.max(...marks.map((m) => t.ratio(m, back)))
          if (best < 3) out.push(`${t.name(el)} separates from its background at only ${best.toFixed(2)}:1`)
        }
        return out
      })
      expect(weak, 'control boundaries below 3:1').toEqual([])

      // 2. Tab through the screen: each stop has a solid ring at least 2px thick, 3:1 against its background, not clipped.
      const problems: string[] = []
      for (let i = 0; i < 45; i++) {
        await page.keyboard.press('Tab')
        const result = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement
          if (!el || el === document.body) return { done: true as const }
          const t = (window as never as { __tools: { rgba: (c: string) => number[]; ratio: (a: number[], b: number[]) => number; behind: (el: Element) => number[]; name: (el: Element) => string } }).__tools
          const s = getComputedStyle(el)
          const width = parseFloat(s.outlineWidth), offset = parseFloat(s.outlineOffset)
          const issues: string[] = []
          if (s.outlineStyle === 'none' || width < 2) issues.push(`${t.name(el)}: no focus ring (outline ${s.outlineStyle} ${width}px)`)
          else {
            const ring = t.rgba(s.outlineColor)
            const rect = el.getBoundingClientRect()
            // What is behind the ring: the element itself when the ring is drawn inside it, otherwise its surroundings.
            const back = offset < 0 ? (el.parentElement ? t.behind(el.firstElementChild ?? el) : t.behind(el)) : t.behind(el)
            const r = t.ratio(ring, back)
            if (r < 3) issues.push(`${t.name(el)}: focus ring is ${r.toFixed(2)}:1`)
            const reach = offset + width
            for (let a = el.parentElement; a; a = a.parentElement) {
              const as = getComputedStyle(a); if (as.overflowX === 'visible' && as.overflowY === 'visible') continue
              const box = a.getBoundingClientRect()
              const clipsY = as.overflowY === 'hidden' || as.overflowY === 'clip'
              if (rect.left - reach < box.left - 0.5 || rect.right + reach > box.right + 0.5 || (clipsY && (rect.top - reach < box.top - 0.5 || rect.bottom + reach > box.bottom + 0.5))) issues.push(`${t.name(el)}: focus ring is clipped by ${a.tagName.toLowerCase()}.${String(a.className).slice(0, 24)}`)
            }
          }
          return { done: false as const, issues }
        })
        if (result.done) break
        problems.push(...result.issues)
      }
      expect(problems, 'focus ring problems').toEqual([])
    })
  }
})
