import type { Page } from '@playwright/test'
import { button, scenario, seed } from './helpers'

/** The viewport widths the app is checked at: small phone, phone, large phone, desktop (DD-22). */
export const widths = [320, 360, 393, 430, 1280]

const hazardDraft = { id: 'x', category: 'Access and walkways', whatWhere: '', mitigationChips: [], mitigationText: '', canMitigate: 'unanswered', notified: [], urgency: 'unanswered' }

/** The main screens, each reachable in one call, so responsive, target-size and contrast checks all walk the same list. */
export const screens: { name: string; open: (page: Page) => Promise<void> }[] = [
  { name: 'signup', open: async (page) => { await scenario(page, 'first-run') } },
  { name: 'home', open: async (page) => { await scenario(page, 'fresh') } },
  { name: 'profile', open: async (page) => { await scenario(page, 'fresh'); await button(page, 'Profile').click() } },
  { name: 'step1-site', open: async (page) => { await scenario(page, 'fresh'); await button(page, "Start today's report").click() } },
  { name: 'crew', open: async (page) => { await seed(page, { steps: false, resume: { screen: 'step', step: 1 } }) } },
  { name: 'step4-ppe', open: async (page) => { await seed(page, { steps: false, resume: { screen: 'step', step: 3 } }) } },
  { name: 'walk-overview', open: async (page) => { await seed(page, { walk: 'none', resume: { screen: 'step', step: 4 } }) } },
  { name: 'walk-category', open: async (page) => { await seed(page, { walk: 'none', resume: { screen: 'walk-category', step: 4, categoryId: 'energy' } }) } },
  { name: 'hazard-record', open: async (page) => { await seed(page, { walk: 'all', resume: { screen: 'hazard-record', step: 4, categoryId: 'access', returnTo: 'category', draft: hazardDraft } }) } },
  { name: 'review', open: async (page) => { await seed(page, { walk: 'none', hazard: true, resume: { screen: 'step', step: 5 } }) } },
  { name: 'submitted', open: async (page) => { await seed(page, { walk: 'all', hazard: true, submit: true }); await button(page, "View today's report").click() } },
  { name: 'update-menu', open: async (page) => { await seed(page, { walk: 'all', hazard: true, submit: true }); await button(page, "View today's report").click(); await button(page, 'Update report').click() } },
  { name: 'reports', open: async (page) => { await seed(page, { walk: 'all', submit: true }); await page.getByRole('button', { name: 'Reports' }).click() } },
]
