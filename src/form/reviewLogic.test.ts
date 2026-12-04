import { describe, expect, it } from 'vitest'
import { applyAnswer, approveAsLead, computeFlags, confirmSameCrew, continueReason, blankHazard, incompleteSections, reviewSections, saveHazard, submitReport, submitUnmet } from './logic'
import { emptyReport, lastCrew } from './mockData'
import { NONE_SELECTED, walkAreas } from './schema'
import type { Report } from './types'

/** A report with every section complete and no flags. */
const complete = (arc = false): Report => {
  let r = emptyReport()
  for (const [id, value] of Object.entries({ site: 'Data Center Site A', project: 'Hall B Fit-out', 'vehicle-access': 'Standard access & parking', 'orientation-complete': 'yes', 'client-contact': 'yes', 'crew-assignments': 'yes', 'scope-reviewed': 'yes', 'work-area': 'Roof', 'work-type': 'Installation', 'plan-of-day': 'Install cable tray in Hall B', 'ppe-have': ['Hard hat'], 'ppe-missing': NONE_SELECTED })) r = applyAnswer(r, id, value)
  r = confirmSameCrew(r, lastCrew)
  for (const area of walkAreas) {
    if (area.screening) r = applyAnswer(r, area.screening.id, area.id === 'arc-flash' && arc ? "Part of today's work" : "Not part of today's work")
    else for (const q of area.questions) r = applyAnswer(r, q.id, q.hazardWhen === 'yes' ? 'no' : 'yes')
  }
  if (arc) for (const q of walkAreas.find((a) => a.id === 'arc-flash')!.questions) r = applyAnswer(r, q.id, 'yes')
  if (arc) r = { ...r, crew: r.crew, competentPeople: { 'arc-competent-people': ['john'] } }
  return r
}
const ready = (r: Report): Report => ({ ...r, certification: 'yes' })

describe('review sections', () => {
  it('lists the four steps then every area in trade order', () => {
    const ids = reviewSections('Electrical').map((s) => s.id)
    expect(ids.slice(0, 4)).toEqual(['site-project', 'crew', 'plan', 'ppe'])
    expect(ids.slice(4, 8)).toEqual(['access', 'environment', 'energy', 'arc-flash'])
    expect(ids).toHaveLength(12)
  })
  it('an empty report has every section incomplete', () => expect(incompleteSections(emptyReport())).toHaveLength(12))
})

describe('submit gating', () => {
  it('blocks on incomplete sections and certification, in words', () => {
    const r = emptyReport()
    expect(submitUnmet(r)).not.toEqual([])
    expect(continueReason(submitUnmet(r))).toBe('Still needed: The 12 incomplete sections and Your certification.')
  })
  it('a complete, unflagged report needs only the certification', () => {
    expect(computeFlags(complete())).toEqual([])
    expect(submitUnmet(complete())).toEqual(['Your certification'])
    expect(submitUnmet(ready(complete()))).toEqual([])
  })
  it('any flag also requires the acknowledgment', () => {
    const flagged = ready(applyAnswer(complete(), 'orientation-complete', 'no'))
    expect(submitUnmet(flagged)).toEqual(['Your agreement about the unsafe conditions'])
    expect(submitUnmet({ ...flagged, flagAcknowledgement: 'yes' })).toEqual([])
  })
  it('never defaults certification or acknowledgment (DD-04)', () => {
    expect(emptyReport().certification).toBe('unanswered')
    expect(emptyReport().flagAcknowledgement).toBe('unanswered')
  })
  it('hazard flags name the hazard', () => {
    const r = saveHazard(complete(), { ...blankHazard('Arc flash'), whatWhere: 'Open tile', canMitigate: 'no', urgency: 'Immediate danger' })
    expect(computeFlags(r).map((f) => f.message)).toEqual(expect.arrayContaining(['Immediate danger: Open tile', "Can't be fully mitigated: Open tile"]))
  })
})

describe('submitReport', () => {
  const at = new Date('2026-12-04T12:42:00Z')
  it('creates Version 1 with a timestamp and sets status submitted', () => {
    const r = submitReport(ready(complete()), at)
    expect(r.status).toBe('submitted')
    expect(r.versions).toHaveLength(1)
    expect(r.versions[0]).toMatchObject({ number: 1, timestamp: at.toISOString(), summary: 'Morning report submitted' })
    expect(r.versions[0].snapshot.status).toBe('submitted')
    expect(r.pendingTasks).toEqual([])
  })
  it('creates the arc flash pre-entry task only when arc flash is part of today\'s work', () => {
    const r = submitReport(ready(complete(true)), at)
    expect(r.pendingTasks).toHaveLength(1)
    expect(r.pendingTasks[0]).toMatchObject({ id: 'arc-entry', title: 'Complete before entering the arc flash boundary', sectionId: 'arc-flash', complete: false })
    expect(r.pendingTasks[0].groups.map((g) => g.label)).toEqual(['Authorization', 'Equipment and hazard assessment', 'PPE verification', 'Tools and work controls'])
    expect(submitReport(r).pendingTasks).toHaveLength(1)
  })
  it('asking the lead first sets awaiting_lead_review; Approve as lead completes it as a new version', () => {
    const waiting = submitReport({ ...ready(complete()), askLeadReview: true }, at)
    expect(waiting.status).toBe('awaiting_lead_review')
    const approved = approveAsLead(waiting, at)
    expect(approved.status).toBe('submitted')
    expect(approved.versions.map((v) => v.number)).toEqual([1, 2])
  })
})
