import { expect, test, type Page } from '@playwright/test'
import { audit, button, goHome, radio, scenario, seed } from './helpers'

const heading = (page: Page) => page.locator('h1').first()

test.describe('first-run scenario', () => {
  test('sign-up pages and Home', async ({ page }) => {
    await scenario(page, 'first-run')
    await audit(page, 'sign-up: You')
    await button(page, 'Continue').click()
    await audit(page, 'sign-up: role and trade')
    await button(page, 'Continue').click()
    await audit(page, 'sign-up: sites')
    await button(page, 'Finish').click()
    await audit(page, 'Home after sign-up')
  })
})

test.describe('fresh scenario', () => {
  test('home, steps 1-4 and the walk', async ({ page }) => {
    await scenario(page, 'fresh')
    await audit(page, 'Home (fresh)')
    await button(page, "Start report").click()
    await audit(page, 'Step 1 (empty)')
    await radio(page, 'Data Center Site A').click()
    await radio(page, 'Hall B Fit-out').click()
    await radio(page, 'Standard access & parking').click()
    await radio(page, 'No').click()
    await audit(page, 'Step 1 (project card and orientation flag)')
    await radio(page, 'Yes').click()
    await button(page, 'Continue').click()

    await audit(page, 'Step 2 (same-crew card)')
    await button(page, 'Yes, same crew').click()
    await audit(page, 'Step 2 (crew list)')
    await button(page, 'Add person').click()
    await audit(page, 'Add person (directory)')
    await button(page, 'Add someone outside DLB').click()
    await audit(page, 'Add person (outside DLB)')
    await button(page, 'Back').click(); await button(page, 'Back').click()
    await button(page, 'Continue').click()

    await audit(page, 'Step 3 (empty)')
    for (const group of await page.getByRole('radiogroup').all()) { const first = group.getByRole('radio').first(); if (await first.count()) await first.click() }
    await page.getByRole('textbox', { name: 'Plan of the day' }).fill('Install cable tray in Hall B')
    await button(page, 'Continue').click()

    await audit(page, 'Step 4 (empty)')
    await page.getByRole('button', { name: 'Hard hat', pressed: false }).first().click()
    await page.getByRole('group', { name: 'What are you missing?' }).getByRole('button', { name: 'Gloves', exact: true }).click()
    await audit(page, 'Step 4 (missing PPE flag)')
    await button(page, "I'm not missing anything").click()
    await button(page, 'Continue').click()

    await audit(page, 'Walk the area overview')
    await page.getByRole('button', { name: /^Access and walkways/ }).click()
    await audit(page, 'Category: Access and walkways (empty)')
    await radio(page, 'Yes').first().click()
    await audit(page, 'Category: Access and walkways (mitigation shown)')
    await button(page, 'Back').click()
    await page.getByRole('button', { name: /^Electrical and stored energy/ }).click()
    await audit(page, 'Category: Electrical (screening)')
    await radio(page, "Part of today's work").click()
    await audit(page, 'Category: Electrical (details)')
    await radio(page, 'No').nth(5).click()
    await audit(page, 'Category: Electrical (answers)')
    await button(page, 'Add a hazard you found here').click()
    await audit(page, 'Hazard record (empty)')
  })

  test('review, with flags and incomplete sections', async ({ page }) => {
    await scenario(page, 'fresh')
    await seed(page, { walk: 'none', hazard: true, resume: { screen: 'step', step: 5 } })
    await audit(page, 'Review (incomplete + flags)')
    await seed(page, { walk: 'all', orientation: 'no', hazard: true, resume: { screen: 'step', step: 5 } })
    await audit(page, 'Review (ready, flags)')
    await page.getByRole('button', { name: /I certify/ }).click()
    await page.getByRole('button', { name: /I agree that I will contact/ }).click()
    await audit(page, 'Review (certified)')
  })
})

test.describe('in-progress scenario', () => {
  test('home resume and steps', async ({ page }) => {
    await scenario(page, 'in-progress')
    await audit(page, 'Home (in progress)')
    await page.getByRole('button', { name: /^Continue report/ }).click()
    await audit(page, 'Resumed step')
    await goHome(page)
    await page.getByRole('button', { name: 'Profile' }).click()
    await audit(page, 'Profile')
    await page.getByRole('button', { name: 'Reports' }).click()
    await audit(page, 'Reports (draft)')
  })
  test('walk overview and hazard record', async ({ page }) => {
    await scenario(page, 'in-progress')
    await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } })
    await audit(page, 'Walk overview (nothing answered)')
    await seed(page, { walk: 'all', resume: { screen: 'step', step: 4 } })
    await audit(page, 'Walk overview (all answered)')
    await seed(page, { walk: 'all', resume: { screen: 'hazard-record', step: 4, categoryId: 'access', returnTo: 'category', draft: { id: 'x', category: 'Access and walkways', whatWhere: '', mitigationChips: [], mitigationText: '', canMitigate: 'unanswered', notified: [], urgency: 'unanswered' } } })
    await audit(page, 'Hazard record (preset category)')
  })
})

test.describe('submitted scenario', () => {
  test('today, update paths, reports', async ({ page }) => {
    await scenario(page, 'submitted')
    await audit(page, 'Home (submitted)')
    await page.getByRole('button', { name: /^Version 1/ }).click()
    await audit(page, "Today's report (timeline expanded)")

    await button(page, 'Update report').click()
    await audit(page, 'Update: What changed?')
    await radio(page, /Plan changed/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: plan')
    await button(page, 'Back').click()
    await radio(page, /Work area changed/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: pick area')
    await radio(page, 'Hall B · Level 2').click(); await button(page, 'Next').click()
    await audit(page, 'Update: re-check question')
    await radio(page, 'Yes').click()
    await audit(page, 'Update: re-check answered')
    await button(page, 'Back').click(); await button(page, 'Back').click()
    await radio(page, /Crew changed/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: crew')
    await button(page, 'Add person').click()
    await audit(page, 'Update: add person')
    await button(page, 'Back').click(); await button(page, 'Back').click()
    await radio(page, /A hazard was resolved/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: pick hazard')
    await radio(page, /Loose floor tile|Arc flash boundary/).first().click(); await button(page, 'Next').click()
    await audit(page, 'Update: resolution note')
    await button(page, 'Repaired').click(); await button(page, 'Next').click()
    await audit(page, 'Update: save')
    await button(page, 'Back').click(); await button(page, 'Back').click(); await button(page, 'Back').click()
    await radio(page, /Found a new hazard/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: new hazard record')
    await button(page, 'Back').click()
    await radio(page, /Complete pending task/).click(); await button(page, 'Next').click()
    await audit(page, 'Update: pending task group')

    await goHome(page)
    await page.getByRole('button', { name: 'Reports' }).click()
    await audit(page, 'Reports (submitted)')
    await page.locator('.crew-list .report-row').first().click()
    await audit(page, 'Past report (read-only)')
  })
})

test.describe('observer scenario', () => {
  test('walk overview with the opt-in', async ({ page }) => {
    await scenario(page, 'observer')
    await audit(page, 'Home (observer)')
    await seed(page, { role: 'Observer', walk: 'none', resume: { screen: 'step', step: 4 } })
    await audit(page, 'Walk overview (observer)')
    await button(page, 'Mark other sections not applicable').click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await audit(page, 'Observer confirm')
  })
})

test('every screen moves focus to its heading', async ({ page }) => {
  await scenario(page, 'fresh')
  await button(page, "Start report").click()
  await expect(heading(page)).toBeFocused()
  await radio(page, 'Data Center Site A').click()
  await goHome(page)
  await page.getByRole('button', { name: 'Reports' }).click()
  await expect(heading(page)).toBeFocused()
  await page.getByRole('button', { name: 'Profile' }).click()
  await expect(heading(page)).toBeFocused()
})

test('a blocked Continue explains itself and moves focus to the message', async ({ page }) => {
  await scenario(page, 'fresh')
  await button(page, "Start report").click()
  const next = button(page, 'Continue')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  // Playwright treats aria-disabled as not clickable, but a real tap goes through and is handled by the app.
  await next.click({ force: true })
  // The first unanswered required question gets focus and says what is missing, in words with an icon.
  await expect(page.getByRole('radio', { name: 'Data Center Site A', exact: true })).toBeFocused()
  await expect(page.getByText('Answer this question to continue').first()).toBeVisible()
  await expect(heading(page)).toHaveText('Site and project')
})

test.describe('desktop width (1280px)', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('is a responsive web app: centred readable column, navigation as a side rail', async ({ page }) => {
    await seed(page, { walk: 'none' })
    const layout = await page.evaluate(() => {
      const screen = document.querySelector('.final-screen')!.getBoundingClientRect()
      const nav = document.querySelector('.final-nav')!.getBoundingClientRect()
      return { screenWidth: screen.width, nav: { left: nav.left, right: nav.right, height: nav.height }, screen: { left: screen.left, right: screen.right }, viewport: document.documentElement.clientWidth, showcase: !!document.querySelector('iframe') }
    })
    expect(layout.showcase, 'the iPhone frame must not wrap the app at desktop widths').toBe(false)
    expect(layout.screenWidth).toBeLessThanOrEqual(721)
    expect(layout.nav.right).toBeLessThanOrEqual(layout.screen.left + 1)
    // The nav + content block is centred in the window.
    expect(Math.abs(layout.nav.left - (layout.viewport - layout.screen.right))).toBeLessThanOrEqual(2)
    expect(layout.nav.height).toBeGreaterThan(300)
  })

  test('home, a step, the walk and review pass the audit', async ({ page }) => {
    await scenario(page, 'fresh')
    await audit(page, 'Home (1280)')
    await seed(page, { steps: false, resume: { screen: 'step', step: 0 } })
    await audit(page, 'Step 1 (1280)')
    await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } })
    await audit(page, 'Walk overview (1280)')
    await seed(page, { walk: 'all', hazard: true, resume: { screen: 'step', step: 5 } })
    await audit(page, 'Review (1280)')
  })
})
