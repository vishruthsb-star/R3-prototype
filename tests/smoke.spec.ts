import { expect, test, type Page } from '@playwright/test'
import { walkAreas } from '../src/form/schema'
import { BARE, button, radio, scenario, stored } from './helpers'

/**
 * Smoke tests: usability tasks (a) and (c) from docs/TEST-TASKS.md, clicked through the real UI from the scenario link.
 * Nothing is seeded, so these also prove that a participant can reach the end state.
 */

const heading = (page: Page) => page.locator('h1').first()
const noneSelected = (page: Page) => expect(page.locator('[aria-checked=true], [aria-pressed=true]')).toHaveCount(0)

/** Answers one question of an area by its schema label. */
async function answer(page: Page, label: string, value: 'Yes' | 'No') {
  // A required group is named "<label> (required)".
  const name = new RegExp('^' + label.replace(/[?.*+()]/g, (c) => '\\' + c) + '( \\(required\\))?$')
  await page.getByRole('radiogroup', { name }).getByRole('radio', { name: value, exact: true }).click()
}

test('task (a): first report of the day, from the fresh scenario to Submit', async ({ page }) => {
  test.setTimeout(120_000)
  await scenario(page, 'fresh')
  await expect(heading(page)).toContainText('Good morning')
  await button(page, "Start report").click()

  // Step 1: Site and project. Nothing is preselected (DD-04).
  await expect(heading(page)).toHaveText('Site and project')
  await noneSelected(page)
  await expect(button(page, 'Continue')).toHaveAttribute('aria-disabled', 'true')
  await radio(page, 'Data Center Site A').click()
  await radio(page, 'Hall B Fit-out').click()
  await expect(page.getByRole('region', { name: 'Project details' }).getByRole('textbox', { name: 'Client', exact: true })).toHaveValue('Northwind Cloud')
  await radio(page, 'Standard access & parking').click()
  await answer(page, 'Facility safety orientation completed?', 'Yes')
  await button(page, 'Continue').click()

  // Step 2: Crew. One tap for the same crew.
  await expect(heading(page)).toHaveText('Crew on site today')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await button(page, 'Yes, same crew').click()
  await expect(page.getByText('Added to your report')).toBeVisible()
  await button(page, 'Continue').click()

  // Step 3: Plan of the day. The plan starts empty.
  await expect(heading(page)).toHaveText('Plan of the day')
  await noneSelected(page)
  const plan = page.getByRole('textbox', { name: 'Plan of the day' })
  await expect(plan).toHaveValue('')
  for (const question of ['Is client contact on site or available?', 'Were team/crew assignments given?', 'Have you reviewed the scope of work / work plan?']) await answer(page, question, 'Yes')
  await radio(page, 'Hall B · Level 1').click()
  await radio(page, 'Installation').click()
  await plan.fill('Pull and terminate feeders in Hall B')
  await button(page, 'Continue').click()

  // Step 4: PPE. Hearing protection is missing, so a flag appears at once.
  await expect(heading(page)).toHaveText('PPE')
  await noneSelected(page)
  const have = page.getByRole('group', { name: 'What PPE do you have with you today?' })
  for (const item of ['Hard hat', 'Safety glasses', 'High-visibility vest', 'Gloves', 'Safety boots']) await have.getByRole('button', { name: item, exact: true }).click()
  await page.getByRole('group', { name: 'What are you missing?' }).getByRole('button', { name: 'Hearing protection', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Missing PPE: Hearing protection' })).toBeVisible()
  await button(page, 'Continue').click()

  // Step 5: Walk the area. Access and Lighting are always asked; the barriers are not up (a hazard answer).
  await expect(heading(page)).toHaveText('Walk the area')
  await expect(page.getByText('0 of 8 areas done')).toBeVisible()
  await expect(button(page, 'Continue to Review')).toHaveAttribute('aria-disabled', 'true')
  for (const area of walkAreas.filter((item) => !item.screening)) {
    await page.getByRole('button', { name: new RegExp(`^${area.title}`) }).click()
    await expect(heading(page)).toHaveText(area.title)
    for (const question of area.questions) await answer(page, question.label, question.id === 'barriers' ? 'No' : question.hazardWhen === 'yes' ? 'No' : 'Yes')
    await button(page, 'Done with this area').click()
    await expect(page.getByText('Saved')).toBeVisible()
  }
  for (const area of walkAreas.filter((item) => item.screening)) {
    await page.getByRole('button', { name: new RegExp(`^${area.title}`) }).click()
    await expect(heading(page)).toHaveText(area.title)
    await expect(page.getByText('Energy types to isolate')).toHaveCount(0)
    await radio(page, "Not part of today's work").click()
    await button(page, 'Done with this area').click()
  }
  await expect(page.getByText('8 of 8 areas done')).toBeVisible()
  await button(page, 'Continue to Review').click()

  // Step 6: Review and submit. Flags need an acknowledgment; the certification has no default.
  await expect(heading(page)).toHaveText('Review and submit')
  await expect(page.getByRole('region', { name: 'Unsafe working conditions' })).toBeVisible()
  await expect(page.getByText('Missing PPE: Hearing protection').first()).toBeVisible()
  await noneSelected(page)
  await expect(button(page, 'Submit report')).toHaveAttribute('aria-disabled', 'true')
  await page.getByRole('button', { name: /^I agree that I will contact the PM or Safety Director/ }).click()
  await expect(button(page, 'Submit report')).toHaveAttribute('aria-disabled', 'true') // still needs the certification
  await page.getByRole('button', { name: /^I certify that/ }).click()
  await button(page, 'Submit report').click()

  // Submitted
  await expect(page.getByText(/^Submitted · Last updated \d{1,2}:\d{2} (AM|PM)$/)).toBeVisible()
  await expect(page.getByText('Report submitted').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Update report' })).toBeVisible()
  await expect(page.getByText('Missing PPE: Hearing protection').first()).toBeVisible()
  await expect(page.getByRole('button', { name: /^Version 1 ·/ })).toBeVisible()
  const state = await stored(page)
  expect(state.today.status).toBe('submitted')
  expect(state.today.versions).toHaveLength(1)
  expect(state.resume).toBeNull()
  expect(state.today.answers['ppe-missing']).toEqual(['Hearing protection'])
  expect(state.today.answers['arc-flash-screening']).toBe("Not part of today's work")
})

const hazardText = 'Cable reel across aisle near rack row 22'

/** Opens Update report > Found a new hazard and fills the hazard record up to the urgency choice. */
async function startNewHazard(page: Page, urgency: RegExp) {
  await expect(heading(page)).toContainText('Good morning')
  await expect(page.getByText('Submitted · Last updated 7:42 AM')).toBeVisible()
  await button(page, 'Update report').click()
  await expect(heading(page)).toHaveText('What changed?')
  await noneSelected(page)
  await radio(page, /^Found a new hazard/).click()
  await button(page, 'Next').click()
  await expect(heading(page)).toHaveText('New hazard')
  await expect(page.getByText('Step 5 of 6')).toHaveCount(0)
  await noneSelected(page)
  await radio(page, 'Access and walkways').click()
  await page.getByRole('textbox', { name: 'What and where' }).fill(hazardText)
  await page.getByRole('group', { name: 'How it is being handled' }).getByRole('button', { name: 'Barriers', exact: true }).click()
  await answer(page, 'Can it be fully mitigated?', 'Yes')
  await page.getByRole('group', { name: 'Who was told?' }).getByRole('button', { name: 'My lead', exact: true }).click()
  await expect(button(page, 'Next')).toHaveAttribute('aria-disabled', 'true') // urgency still unanswered (no default)
  await radio(page, urgency).click()
  await button(page, 'Next').click()
  await expect(heading(page)).toHaveText('Save update')
}

test('task (c): at 10:30 a new hazard appears, from the submitted scenario to Update saved', async ({ page }) => {
  await scenario(page, 'submitted')
  await startNewHazard(page, /^Prompt attention/)
  await expect(page.getByText(`New hazard: ${hazardText}`)).toBeVisible()
  await expect(page.getByText('This will be saved as Version 2.')).toBeVisible()
  await expect(page.getByText(/^Immediate danger/)).toHaveCount(0)
  await button(page, 'Save update').click()

  await expect(page.getByText('Update saved')).toBeVisible()
  await expect(page.getByText(/^Submitted · Last updated \d{1,2}:\d{2} (AM|PM)$/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Access and walkways' })).toBeVisible()
  await expect(page.getByRole('article').filter({ hasText: hazardText })).toBeVisible()
  const newest = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /^Version \d ·/ }) }).first()
  await expect(newest).toContainText(`Version 2`)
  await expect(newest).toContainText(`New hazard: ${hazardText}`)
  await newest.getByRole('button').click()
  await expect(page.getByText(`New hazard: ${hazardText}`).last()).toBeVisible()
  const state = await stored(page)
  expect(state.today.versions.map((v: { number: number }) => v.number)).toEqual([1, 2])
  expect(state.today.hazards.at(-1)).toMatchObject({ category: 'Access and walkways', whatWhere: hazardText, urgency: 'Prompt attention', canMitigate: 'yes' })
  expect(state.update).toBeNull()
})

test('task (c) variation: an Immediate danger asks for the acknowledgment again before it saves', async ({ page }) => {
  await scenario(page, 'submitted')
  await startNewHazard(page, /^Immediate danger/)
  await expect(page.getByText('Immediate danger: ' + hazardText)).toBeVisible()
  await expect(button(page, 'Save update')).toHaveAttribute('aria-disabled', 'true')
  await button(page, 'Save update').click({ force: true })
  await expect(heading(page)).toHaveText('Save update') // blocked: still here
  await page.getByRole('button', { name: /^I agree that I will contact the PM or Safety Director/ }).click()
  await button(page, 'Save update').click()
  await expect(page.getByText('Update saved')).toBeVisible()
  expect((await stored(page)).today.flagAcknowledgement).toBe('yes')
})

test.describe('presentation (item 5)', () => {
  test('desktop root URL shows the iPhone frame with the app inside it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(BARE)
    await page.goto('./')
    await expect(page.locator('iframe')).toHaveCount(1)
    const app = page.frameLocator('iframe')
    await expect(app.getByRole('heading', { name: /Good morning/ })).toBeVisible()
    await expect(app.getByRole('button', { name: "Start report" })).toBeVisible()
    expect(new URL(page.url()).pathname).toBe('/R3-prototype/')
  })

  test('a scenario link works inside the frame, leaves the address bar, and a reload starts fresh', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('./?scenario=submitted')
    const app = page.frameLocator('iframe')
    await expect(app.getByRole('button', { name: 'Update report' })).toBeVisible()
    expect(new URL(page.url()).searchParams.has('scenario'), 'the scenario leaves the address bar').toBe(false)
    await app.getByRole('button', { name: 'Update report' }).click()
    await expect(app.getByRole('heading', { name: 'What changed?' })).toBeVisible()
    await page.reload()
    // State lives in memory only (DD-23): after a reload the app is fresh again, on Home, with nothing started.
    await expect(page.frameLocator('iframe').getByRole('button', { name: 'Start report' })).toBeVisible()
  })

  test('phones get the bare app, with no frame', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 })
    await page.goto('./?scenario=fresh')
    await expect(page.locator('iframe')).toHaveCount(0)
    await expect(heading(page)).toContainText('Good morning')
    expect(new URL(page.url()).pathname).toBe('/R3-prototype/')
  })

  test('?showcase=0 gives the bare responsive layout on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('./?scenario=fresh&showcase=0')
    await expect(page.locator('iframe')).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible()
    expect(new URL(page.url()).searchParams.get('showcase')).toBe('0')
  })

  test('assets are served from the /R3-prototype/ base path', async ({ page }) => {
    const urls: string[] = []
    page.on('response', (response) => urls.push(new URL(response.url()).pathname))
    await page.goto('./?showcase=0')
    await page.locator('h1').first().waitFor()
    expect(urls.filter((path) => path !== '/favicon.ico' && !path.startsWith('/R3-prototype/')), 'every request stays under the base path').toEqual([])
    expect(new URL(page.url()).pathname).toBe('/R3-prototype/')
  })
})
