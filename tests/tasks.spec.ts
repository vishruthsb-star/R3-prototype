import { expect, test, type Page } from '@playwright/test'
import { button, radio, scenario, seed, STORAGE_KEY } from './helpers'

/** Keeps docs/TEST-TASKS.md honest: tasks (b), (d), (e) and (f) are followed exactly as written there. */

const heading = (page: Page) => page.locator('h1').first()
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state, STORAGE_KEY)

test('task (b): an observer marks the other sections not applicable', async ({ page }) => {
  await scenario(page, 'observer')
  await seed(page, { role: 'Observer', walk: 'none', resume: { screen: 'step', step: 4 } })
  await expect(page.getByText('0 of 8 areas done')).toBeVisible()
  await button(page, 'Mark other sections not applicable').click()
  const confirm = page.getByRole('alertdialog')
  for (const area of ['Electrical and stored energy', 'Arc flash', 'Chemicals', 'Working at height', 'Confined space', 'Trenches']) await expect(confirm).toContainText(area)
  await expect(confirm.getByRole('listitem'), 'only the six screened areas, never the always-asked ones').toHaveCount(6)
  await button(page, 'Mark them').click()
  await expect(page.getByText('6 of 8 areas done')).toBeVisible()
  await expect(page.getByText('Not part of today’s work')).toHaveCount(6)
  await expect(button(page, 'Mark other sections not applicable')).toHaveCount(0)
  // Access and walkways and Lighting, air and noise are still asked.
  await expect(page.getByRole('button', { name: /^Access and walkways.*Incomplete/ })).toBeVisible()
  await expect(button(page, 'Continue to Review')).toHaveAttribute('aria-disabled', 'true')
})

test('task (b) control: a field worker never sees the opt-in', async ({ page }) => {
  await scenario(page, 'fresh')
  await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } })
  await expect(button(page, 'Mark other sections not applicable')).toHaveCount(0)
})

test('task (d): the crew moves to Hall A Level 2', async ({ page }) => {
  await scenario(page, 'submitted')
  await page.getByRole('button', { name: 'Home' }).click()
  await button(page, "View today's report").click()
  await button(page, 'Update report').click()
  await radio(page, /^Work area changed/).click()
  await button(page, 'Next').click()
  await radio(page, 'Hall A · Level 2').click()
  await button(page, 'Next').click()
  await expect(page.getByText('Question 1 of 12')).toBeVisible()
  await expect(page.locator('[aria-checked=true]')).toHaveCount(0) // nothing carried over from this morning (DD-04)
  for (let i = 1; i <= 12; i++) {
    await expect(page.getByText(`Question ${i} of 12`)).toBeVisible()
    await page.getByRole('radio', { name: 'No', exact: true }).click()
    await button(page, 'Next').click()
  }
  await expect(heading(page)).toHaveText('Save update')
  await expect(page.getByText('Work area changed: Hall A · Level 2')).toBeVisible()
  await button(page, 'Save update').click()
  await expect(page.getByText('Update saved')).toBeVisible()
  const state = await stored(page)
  expect(state.today.answers['work-area']).toBe('Hall A · Level 2')
  expect(state.today.versions.at(-1).summary).toBe('Work area changed: Hall A · Level 2')
})

test('task (e): Tuesday\'s report and what changed during the day', async ({ page }) => {
  await scenario(page, 'submitted')
  await page.getByRole('button', { name: 'Reports' }).click()
  const tuesday = page.locator('.crew-list .report-row').filter({ hasText: /^Tuesday,/ })
  await expect(tuesday, 'the last five working days always include a Tuesday').toHaveCount(1)
  const versions = Number((await tuesday.innerText()).match(/(\d+) versions?/)![1])
  expect(versions, 'every previous report has at least two versions').toBeGreaterThanOrEqual(2)
  await tuesday.click()
  await expect(page.getByText('Read only')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Update report' })).toHaveCount(0)
  await page.getByRole('button', { name: /^Version 2 ·/ }).click()
  await expect(page.getByText('Work area changed: Hall B · Level 2').last()).toBeVisible()
  await expect(page.getByRole('button', { name: /^Version 2 · 10:48 AM/ })).toBeVisible()
  if (versions === 3) await expect(page.getByRole('button', { name: /^Version 3 · 2:05 PM · Hazard resolved/ })).toBeVisible()
  expect(await page.getByText(/start today/i).count()).toBe(0)
})

test('task (f): complete the arc flash pre-entry checks', async ({ page }) => {
  await scenario(page, 'submitted')
  await page.getByRole('button', { name: 'Home' }).click()
  await button(page, "View today's report").click()
  await expect(page.getByText('Pending tasks')).toBeVisible()
  await expect(page.getByText('Complete before entering the arc flash boundary').first()).toBeVisible()
  await button(page, 'Update report').click()
  await radio(page, /^Complete pending task/).click()
  await button(page, 'Next').click()

  const parts = ['Authorization', 'Equipment and hazard assessment', 'PPE verification', 'Tools and work controls']
  const numbers: Record<string, string> = { 'Operating voltage confirmed': '480', 'Incident energy level identified': '8', 'Arc flash boundary distance identified': '4', 'Arc-rated clothing, minimum cal rating': '40' }
  for (const [index, part] of parts.entries()) {
    await expect(heading(page)).toHaveText(part)
    await expect(page.getByText(`Part ${index + 1} of 4`)).toBeVisible()
    await expect(button(page, 'Next')).toHaveAttribute('aria-disabled', 'true')
    for (const [label, value] of Object.entries(numbers)) { const field = page.getByRole('textbox', { name: label, exact: true }); if (await field.count()) await field.fill(value) }
    for (const group of await page.getByRole('radiogroup').all()) {
      const name = (await group.getAttribute('aria-label')) ?? ''
      await group.getByRole('radio', { name: name === 'Warning signage posted' ? 'No' : 'Yes', exact: true }).click()
    }
    if (part === 'Tools and work controls') await expect(page.getByText('Flagged for review')).toBeVisible()
    await button(page, 'Next').click()
  }
  await expect(heading(page)).toHaveText('Save update')
  await expect(page.getByText('Task completed: Complete before entering the arc flash boundary')).toBeVisible()
  await expect(page.getByText('Warning signage posted').first()).toBeVisible()
  await button(page, 'Save update').click()
  await expect(page.getByText('Update saved')).toBeVisible()
  const state = await stored(page)
  expect(state.today.pendingTasks[0].complete).toBe(true)
  expect(state.today.versions.at(-1).summary).toBe('Task completed: Complete before entering the arc flash boundary')
  await expect(page.getByText(/Warning signage posted/).first()).toBeVisible()
})
