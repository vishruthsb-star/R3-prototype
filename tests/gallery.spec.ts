import { expect, test } from '@playwright/test'
import { audit, button } from './helpers'

/** The component gallery (development only) must itself pass the same audits as the app: every component in every state. */
test('the component gallery renders every component and passes the accessibility audit', async ({ page }) => {
  await page.goto('./?gallery=1&showcase=0')
  await expect(page.getByRole('heading', { name: 'Component gallery', level: 1 })).toBeVisible()
  const sections = await page.getByRole('heading', { level: 2 }).allInnerTexts()
  expect(sections).toEqual(['StepHeader', 'SegmentedAnswer', 'OptionList', 'ChoiceList', 'ToggleTile', 'TextField', 'TextArea', 'NumberField', 'ChipPicker', 'QuestionCard', 'StopWorkPanel and FlagBanner', 'StatusPill', 'SectionCard', 'BottomActionBar', 'Report chrome and required markers', 'Card', 'ActionButton and NavButton', 'Toast', 'PhotoPicker'])
  // heading-order is skipped for this page only: StepHeader renders its own <h1>, so a page of StepHeader demos cannot follow it.
  await audit(page, 'component gallery', ['heading-order'])
})

test('the gallery’s live examples respond', async ({ page }) => {
  await page.goto('./?gallery=1&showcase=0')
  const live = page.getByRole('radiogroup', { name: 'Live: Yes, No or N/A' })
  await expect(live.getByRole('radio', { checked: true })).toHaveCount(0)
  await live.getByRole('radio', { name: 'No', exact: true }).click()
  await expect(live.getByRole('radio', { name: 'No', exact: true })).toBeChecked()
  const tiles = page.getByRole('group', { name: 'Live: tiles' })
  await tiles.getByRole('button', { name: 'Gloves' }).click()
  await expect(tiles.getByRole('button', { name: 'Gloves', pressed: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Live: type here' }).fill('abc')
  await expect(page.getByRole('textbox', { name: 'Live: type here' })).toHaveValue('abc')
  // The blocked bar explains itself when pressed
  await button(page, 'Toggle blocked').scrollIntoViewIfNeeded()
})

/**
 * The accessibility wiring must survive the move to Kendo components. The Playwright suites query by role and name, which would
 * not notice a dropped attribute (for example, Kendo omits aria-pressed="false" unless the Button is togglable).
 */
test('ARIA wiring on the Kendo-backed components', async ({ page }) => {
  await page.goto('./?gallery=1&showcase=0')

  // Fields: visible <label for>, description, invalid state, input mode
  const error = page.getByRole('textbox', { name: 'Field with an error' })
  await expect(error).toHaveAttribute('aria-invalid', 'true')
  await expect(error).toHaveAccessibleDescription('Enter a name to add this person.')
  await expect(page.getByRole('textbox', { name: 'Filled field' })).toHaveAccessibleDescription('Shown under the field.')
  await expect(page.getByRole('textbox', { name: 'Email field' })).toHaveAttribute('type', 'email')
  await expect(page.getByRole('textbox', { name: 'Email field' })).toHaveAttribute('autocomplete', 'email')
  const area = page.getByRole('textbox', { name: 'Text area with an error' })
  await expect(area).toHaveAttribute('aria-invalid', 'true')
  await expect(area).toHaveAccessibleDescription('Add a short description.')
  const number = page.getByRole('textbox', { name: 'Operating voltage confirmed' })
  await expect(number).toHaveAttribute('inputmode', 'decimal')
  await expect(number).toHaveAccessibleDescription('V')
  expect(await page.locator('label[for]').count(), 'every field label is tied to its input').toBeGreaterThan(8)

  // Toggle tiles: both states are exposed, not just the pressed one
  const tiles = page.getByRole('group', { name: 'Tiles, some selected' })
  await expect(tiles.locator('button[aria-pressed=true]')).toHaveCount(2)
  await expect(tiles.locator('button[aria-pressed=false]')).toHaveCount(2)

  // Radio groups: one tab stop, arrow keys select, nothing selected until chosen
  const group = page.getByRole('radiogroup', { name: 'Unanswered, three choices' })
  await expect(group.locator('[aria-checked=true]')).toHaveCount(0)
  await expect(group.locator('[tabindex="0"]')).toHaveCount(1)
  await group.getByRole('radio', { name: 'Yes', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radiogroup', { name: 'Unanswered, three choices' }).getByRole('radio', { name: 'No', exact: true })).toBeFocused()

  // The unavailable choice leaves the tab order
  await expect(page.getByRole('radio', { name: /A hazard was resolved/ })).toBeDisabled()

  // Blocked bar: focusable, describes itself, explains when pressed
  const bar = page.locator('.ui-bottom').nth(1)
  const primary = bar.getByRole('button', { name: 'Continue' })
  await expect(primary).toHaveAttribute('aria-disabled', 'true')
  await expect(primary).not.toHaveAttribute('disabled', /.*/)
  await primary.click({ force: true })
  // Pressing the blocked button jumps to the first unanswered required question on the page and focuses it.
  await expect(page.getByRole('textbox', { name: /^Name/ })).toBeFocused()

  // Progress: Kendo's bar with our value text, and not an extra tab stop
  const progress = page.getByRole('progressbar', { name: 'Report progress' }).first()
  await expect(progress).toHaveAttribute('aria-valuetext', 'Step 1 of 6')
  await expect(progress).toHaveAttribute('aria-valuemin', '1')
  await expect(progress).toHaveAttribute('aria-valuemax', '6')
  await expect(progress).toHaveAttribute('tabindex', '-1')
})

/** Kendo's input wrapper clips overflow, so the focus ring must be drawn inside it or it disappears. */
test('a focused text field shows its focus ring inside the clipped Kendo box', async ({ page }) => {
  await page.goto('./?gallery=1&showcase=0')
  const input = page.getByRole('textbox', { name: 'Empty field' })
  await input.scrollIntoViewIfNeeded()
  await page.keyboard.press('Tab')
  await input.focus()
  const ring = await input.evaluate((el) => {
    const style = getComputedStyle(el)
    const wrapper = el.parentElement!.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const offset = parseFloat(style.outlineOffset)
    const width = parseFloat(style.outlineWidth)
    // The ring's outer edge is the input's box inflated by (offset + width). With a negative offset that is inside the box.
    const reach = offset + width
    return { width, style: style.outlineStyle, offset, insideWrapper: box.left - reach >= wrapper.left && box.top - reach >= wrapper.top && box.right + reach <= wrapper.right && box.bottom + reach <= wrapper.bottom }
  })
  expect(ring.style).toBe('solid')
  expect(ring.width).toBeGreaterThanOrEqual(3)
  expect(ring.offset, 'an outward ring would be clipped by the wrapper').toBeLessThan(0)
  expect(ring.insideWrapper).toBe(true)
})
