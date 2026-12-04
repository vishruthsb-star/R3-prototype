import { expect, test, type Page } from '@playwright/test'
import { scenario } from './helpers'

interface Focused { tag: string; role: string | null; name: string; checked: string | null; inBar: boolean; group: string[]; groupChecked: boolean; ring: boolean }


/** What currently has focus, and whether it shows a visible focus ring (DD-22). */
async function focused(page: Page): Promise<Focused> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const strip = (text: string) => text.replace(/^[✓○]\s*/, '').replace(/\s+/g, ' ').trim()
    const label = el.getAttribute('aria-label') || (el as HTMLInputElement).labels?.[0]?.innerText || el.innerText || ''
    const style = getComputedStyle(el)
    const isRadio = el.getAttribute('role') === 'radio'
    return {
      tag: el.tagName, role: el.getAttribute('role'), name: strip(label), checked: el.getAttribute('aria-checked'), inBar: !!el.closest('.ui-bottom'),
      group: isRadio ? [...el.parentElement!.querySelectorAll<HTMLElement>('[role=radio]')].map((radio) => strip(radio.innerText)) : [],
      groupChecked: isRadio ? !!el.parentElement!.querySelector('[aria-checked=true]') : false,
      ring: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2,
    }
  })
}

const noRing: string[] = []

/** Presses Tab until `ok` accepts the focused element. Keyboard only: no clicks, no programmatic focus. */
async function tabUntil(page: Page, ok: (focus: Focused) => boolean, what: string, max = 220) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    const focus = await focused(page)
    if (focus.tag !== 'BODY' && !focus.ring) noRing.push(`${focus.tag} "${focus.name}" has no visible focus ring`)
    if (ok(focus)) return focus
  }
  throw new Error(`Could not reach "${what}" by keyboard`)
}

const matches = (name: string | RegExp, text: string) => typeof name === 'string' ? text === name || text.startsWith(name + ' ') : name.test(text)

/** Tab to a button or link by its name and press Enter. */
async function press(page: Page, name: string | RegExp) {
  await tabUntil(page, (focus) => (focus.tag === 'BUTTON' || focus.tag === 'A') && matches(name, focus.name) && focus.role !== 'radio', String(name))
  await page.keyboard.press('Enter')
}

/** Tab to the radio group that contains `name`, arrow to it (arrows select), or press Enter if it is the first stop. */
async function choose(page: Page, name: string | RegExp) {
  let focus = await tabUntil(page, (f) => f.role === 'radio' && f.group.some((text) => matches(name, text)), String(name))
  for (let i = 0; i < 10 && !matches(name, focus.name); i++) { await page.keyboard.press('ArrowDown'); focus = await focused(page) }
  if (focus.checked !== 'true') await page.keyboard.press('Enter')
}

/** Answers every radio group on screen with its first option, using Tab and Enter only, then stops at the bottom bar. */
async function answerAllGroups(page: Page) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab')
    const focus = await focused(page)
    if (focus.tag !== 'BODY' && !focus.ring) noRing.push(`${focus.tag} "${focus.name}" has no visible focus ring`)
    if (focus.inBar) return
    if (focus.role === 'radio' && !focus.groupChecked) await page.keyboard.press('Enter')
  }
  throw new Error('Never reached the bottom bar')
}

const heading = (page: Page) => page.locator('h1').first()

test('the whole morning report, an update and Reports work with the keyboard alone', async ({ page }) => {
  test.setTimeout(240_000)
  await scenario(page, 'fresh')

  // Home -> Step 1
  await press(page, "Start report")
  await expect(heading(page)).toHaveText('Site and project')
  await choose(page, 'Data Center Site A')
  await choose(page, 'Hall B Fit-out')
  await choose(page, 'Standard access & parking')
  await choose(page, 'Yes')
  await press(page, 'Continue')

  // Step 2
  await expect(heading(page)).toHaveText('Crew on site today')
  await press(page, 'Yes, same crew')
  await press(page, 'Continue')

  // Step 3
  await expect(heading(page)).toHaveText('Plan of the day')
  await choose(page, 'Yes'); await choose(page, 'Yes'); await choose(page, 'Yes')
  await choose(page, 'Roof'); await choose(page, 'Installation')
  await tabUntil(page, (f) => f.tag === 'TEXTAREA', 'plan text')
  await page.keyboard.type('Install cable tray in Hall B')
  await press(page, 'Continue')

  // Step 4
  await expect(heading(page)).toHaveText('PPE')
  await press(page, 'Hard hat')
  await press(page, "I'm not missing anything")
  await press(page, 'Continue')

  // Step 5: every area, by keyboard
  await expect(heading(page)).toHaveText('Walk the area')
  for (const area of ['Access and walkways', 'Lighting, air and noise']) {
    await press(page, new RegExp('^' + area))
    await expect(heading(page)).toHaveText(area)
    await answerAllGroups(page)
    await press(page, 'Done with this area')
    await expect(heading(page)).toHaveText('Walk the area')
  }
  for (const area of ['Electrical and stored energy', 'Arc flash', 'Chemicals', 'Working at height', 'Confined space', 'Trenches']) {
    await press(page, new RegExp('^' + area))
    await expect(heading(page)).toHaveText(area)
    await choose(page, "Not part of today's work")
    await press(page, 'Done with this area')
    await expect(heading(page)).toHaveText('Walk the area')
  }
  await press(page, 'Continue to Review')

  // Step 6: acknowledge flags (the Yes answers raise some), certify, submit
  await expect(heading(page)).toHaveText('Review and submit')
  await press(page, /^I agree that I will contact/)
  await press(page, /^I certify/)
  await press(page, 'Submit report')
  await expect(page.getByText(/^Submitted · Last updated [0-9]{1,2}:[0-9]{2} (AM|PM)$/)).toBeVisible()
  await expect(page.getByText('Report submitted').first()).toBeVisible()

  // Update report -> Plan changed
  await press(page, 'Update report')
  await expect(heading(page)).toHaveText('What changed?')
  await choose(page, /^Plan changed/)
  await press(page, 'Next')
  await expect(heading(page)).toHaveText('Plan changed')
  await tabUntil(page, (f) => f.tag === 'TEXTAREA', 'plan text')
  await page.keyboard.press('End')
  await page.keyboard.type(' and label both ends')
  await press(page, 'Next')
  await press(page, 'Save update')
  await expect(page.getByText('Update saved')).toBeVisible()

  // Reports
  await press(page, 'Reports')
  await expect(heading(page)).toHaveText('Reports')
  await tabUntil(page, (f) => f.tag === 'BUTTON' && /\d versions? ·/.test(f.name) && !/Today/.test(f.name), 'a previous report')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Read only')).toBeVisible()
  await press(page, 'Back to Reports')
  await expect(heading(page)).toHaveText('Reports')

  expect([...new Set(noRing)], 'focused controls without a visible focus ring').toEqual([])
})

test('arrow keys move within a radio group and Tab leaves it', async ({ page }) => {
  await scenario(page, 'fresh')
  await press(page, "Start report")
  await tabUntil(page, (f) => f.role === 'radio' && f.group[0] === 'Data Center Site A', 'site group')
  await page.keyboard.press('ArrowDown')
  expect((await focused(page)).name).toBe('Data Center Site B')
  expect((await focused(page)).checked).toBe('true')
  await page.keyboard.press('Tab')
  expect((await focused(page)).group).not.toContain('Data Center Site A')
})
