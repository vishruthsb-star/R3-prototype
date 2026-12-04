import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** The bare app at any width. At the root URL a desktop window shows the iPhone frame instead. */
export const BARE = './?showcase=0'

/** The app keeps its state in memory only (a reload starts fresh by design). In development it exposes a hook for these specs. */
type Hook = { load: (patch: Record<string, unknown>, route: string) => void; state: () => { today: Record<string, unknown> & { answers: Record<string, unknown>; hazards: unknown[]; pendingTasks: unknown[]; flagAcknowledgement: string }; resume: unknown; profile: { role: string } } }
declare global { interface Window { __r3?: Hook } }
/** The current in-memory state of the app. */
export const stored = (page: Page) => page.evaluate(() => window.__r3!.state())
const appReady = async (page: Page) => { await page.locator('h1').first().waitFor(); await page.waitForFunction(() => !!window.__r3) }

export interface Seed {
  /** Steps 1-4 answered. Default true. */
  steps?: boolean
  /** Walk the area: nothing answered, every area answered, or all answered except the screened ones. */
  walk?: 'none' | 'all'
  /** Arc flash part of today's work (adds the pre-entry task on submit). */
  arc?: boolean
  /** Orientation answer. 'no' raises a flag. */
  orientation?: 'yes' | 'no'
  /** Add an Immediate danger hazard so Review and Today's report show flags. */
  hazard?: boolean
  /** Certify and submit. */
  submit?: boolean
  role?: 'Field worker' | 'Lead' | 'Observer'
  /** Stored position inside the report. */
  resume?: Record<string, unknown> | null
}

/** Builds a state from the app's own modules (served by the dev server) and loads it into the running app. */
export async function seed(page: Page, opts: Seed = {}) {
  await page.goto(BARE)
  await appReady(page)
  await page.evaluate(async (o) => {
    const logic = await import('/R3-prototype/src/form/logic.ts')
    const mock = await import('/R3-prototype/src/form/mockData.ts')
    const schema = await import('/R3-prototype/src/form/schema.ts')
    let r = mock.emptyReport()
    if (o.steps !== false) {
      const answers: Record<string, string | string[]> = { site: 'Data Center Site A', project: 'Hall B Fit-out', 'vehicle-access': 'Standard access & parking', 'orientation-complete': o.orientation ?? 'yes', 'client-contact': 'yes', 'crew-assignments': 'yes', 'scope-reviewed': 'yes', 'work-area': 'Roof', 'work-type': 'Installation', 'plan-of-day': 'Install cable tray in Hall B', 'ppe-have': ['Hard hat'], 'ppe-missing': schema.NONE_SELECTED }
      for (const [id, value] of Object.entries(answers)) r = logic.applyAnswer(r, id, value)
      r = logic.confirmSameCrew(r, mock.lastCrew)
    }
    if (o.walk === 'all') {
      for (const area of schema.walkAreas) {
        if (area.screening) r = logic.applyAnswer(r, area.screening.id, area.id === 'arc-flash' && o.arc ? "Part of today's work" : "Not part of today's work")
        else for (const q of area.questions) r = logic.applyAnswer(r, q.id, q.hazardWhen === 'yes' ? 'no' : 'yes')
      }
      if (o.arc) { for (const q of schema.walkAreas.find((a: { id: string }) => a.id === 'arc-flash')!.questions) r = logic.applyAnswer(r, q.id, 'yes'); r = logic.toggleCompetent(r, 'arc-competent-people', ['john']) }
    }
    if (o.hazard) r = logic.saveHazard(r, { ...logic.blankHazard('Access and walkways'), whatWhere: 'Open floor tile near rack row 14', mitigationText: 'Taped off', canMitigate: 'yes', notified: ['My lead'], urgency: 'Immediate danger' })
    if (o.submit) { r = { ...r, certification: 'yes', flagAcknowledgement: 'yes' }; r = logic.submitReport(r) }
    const hook = window.__r3!
    const profile = { ...hook.state().profile, ...(o.role ? { role: o.role } : {}) }
    hook.load({ today: r, resume: o.resume ?? null, update: null, profile }, o.resume ? 'step' : 'home')
  }, opts)
  await appReady(page)
}

export async function scenario(page: Page, name: string) {
  await page.goto(`./?scenario=${name}&showcase=0`)
  await appReady(page)
}

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/** Fails on any axe violation, including the stricter 7:1 text contrast rule. */
export async function axe(page: Page, label: string, skipRules: string[] = []) {
  const skipped = Object.fromEntries(skipRules.map((rule) => [rule, { enabled: false }]))
  const results = await new AxeBuilder({ page }).withTags(TAGS).options({ rules: { 'color-contrast-enhanced': { enabled: true }, ...skipped } }).analyze()
  const found = results.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  expect.soft(found, `axe on ${label}`).toEqual([])
}

/** DD-05: every control at least 56px (bottom navigation 64px) with at least 8px between neighbours. */
export async function targets(page: Page, label: string) {
  const { problems, stats } = await page.evaluate(() => {
    const selector = 'button, a[href], input, textarea, select, summary, [role=radio], [role=button], [tabindex]:not([tabindex="-1"])'
    const visible = [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => {
      const rect = el.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden'
    })
    const name = (el: HTMLElement) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.innerText || (el as HTMLInputElement).value || el.className).toString().trim().replace(/\s+/g, ' ').slice(0, 32)}"`
    const out: string[] = []
    const stats = { elements: visible.length, minWidth: Infinity, minHeight: Infinity, navMinHeight: Infinity, minGap: Infinity }
    for (const el of visible) {
      const rect = el.getBoundingClientRect()
      const minHeight = el.closest('.final-nav') ? 64 : 56
      stats.minWidth = Math.min(stats.minWidth, rect.width)
      if (el.closest('.final-nav')) stats.navMinHeight = Math.min(stats.navMinHeight, rect.height); else stats.minHeight = Math.min(stats.minHeight, rect.height)
      if (rect.height < minHeight - 0.5 || rect.width < 56 - 0.5) out.push(`${name(el)} is ${Math.round(rect.width)}x${Math.round(rect.height)}px (needs ${minHeight}px high, 56px wide)`)
    }
    // Controls in the fixed bar, the navigation and the scrolling content are separated by their containers, so only compare within a region.
    const region = (el: HTMLElement) => (el.closest('.ui-bottom') ? 'bar' : el.closest('.final-nav') ? 'nav' : 'content')
    for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i], b = visible[j]
      if (a.contains(b) || b.contains(a) || region(a) !== region(b)) continue
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect()
      const dx = Math.max(ra.left - rb.right, rb.left - ra.right)
      const dy = Math.max(ra.top - rb.bottom, rb.top - ra.bottom)
      const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
      const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
      if (overlapY > 0 && dx >= 0) stats.minGap = Math.min(stats.minGap, dx)
      if (overlapX > 0 && dy >= 0) stats.minGap = Math.min(stats.minGap, dy)
      if ((overlapY > 0 && dx >= 0 && dx < 7.5) || (overlapX > 0 && dy >= 0 && dy < 7.5)) out.push(`${name(a)} and ${name(b)} are only ${Math.round(Math.min(dx >= 0 && overlapY > 0 ? dx : 99, dy >= 0 && overlapX > 0 ? dy : 99))}px apart`)
    }
    return { problems: out, stats }
  })
  expect.soft(problems, `touch targets on ${label}`).toEqual([])
  return stats
}

/** Axe plus the target-size check for one screen. */
export async function audit(page: Page, label: string, skipRules: string[] = []) {
  await axe(page, label, skipRules)
  return targets(page, label)
}

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const radio = (page: Page, name: string | RegExp) => page.getByRole('radio', typeof name === 'string' ? { name, exact: true } : { name })

/** Leaves a report screen with the top-left Back link until the bottom navigation is back (it is hidden inside a report). */
export async function goHome(page: Page) {
  for (let i = 0; i < 20; i++) {
    if (await page.getByRole('navigation', { name: 'Primary navigation' }).count()) return
    const home = page.getByRole('button', { name: 'Back to home' })
    await (await home.count() ? home : page.getByRole('button', { name: 'Back', exact: true }).first()).click()
  }
}
