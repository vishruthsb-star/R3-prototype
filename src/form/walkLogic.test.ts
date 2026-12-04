import { describe, expect, it } from 'vitest'
import { applyAnswer, areasDone, areasRemaining, blankHazard, categoryProgress, computeFlags, hasHazardAnswer, hazardUnmet, hazardsForCategory, markNotApplicable, observerSkippable, removeHazard, saveHazard, sectionStatus, toggleNotified, unmetRequirements, walkAreasFor } from './logic'
import { emptyReport } from './mockData'
import { walkAreas, walkCategories } from './schema'

const cat = (id: string) => walkCategories.find((c) => c.id === id)!

describe('Walk the area ordering and progress', () => {
  it('orders by trade, keeps every area, and leaves Other hazards out of the list', () => {
    const electrical = walkAreasFor('Electrical').map((c) => c.id)
    expect(electrical.slice(0, 4)).toEqual(['access', 'environment', 'energy', 'arc-flash'])
    expect(walkAreasFor('Mechanical').map((c) => c.id).slice(0, 3)).toEqual(['access', 'environment', 'energy'])
    for (const trade of ['Electrical', 'Mechanical', 'Controls', 'Other'] as const) expect(walkAreasFor(trade)).toHaveLength(8)
    expect(electrical).not.toContain('other')
  })
  it('every area starts incomplete with nothing answered (DD-04)', () => {
    const report = emptyReport()
    expect(areasDone(report, 'Electrical')).toBe(0)
    expect(areasRemaining(report, 'Electrical')).toHaveLength(8)
    expect(categoryProgress(report, cat('access'))).toEqual({ answered: 0, total: 7, skipped: false })
    expect(categoryProgress(report, cat('energy')).total).toBe(11)
  })
  it('asks only the screening question until it is answered; Not part of today needs nothing more', () => {
    const report = emptyReport()
    expect(unmetRequirements(report, 'energy')).toEqual(["Electrical and stored energy: part of today's work or not"])
    const skipped = applyAnswer(report, 'energy-screening', "Not part of today's work")
    expect(sectionStatus(skipped, 'energy')).toBe('not_today')
    expect(unmetRequirements(skipped, 'energy')).toEqual([])
    expect(categoryProgress(skipped, cat('energy')).skipped).toBe(true)
    expect(unmetRequirements(applyAnswer(report, 'energy-screening', "Part of today's work"), 'energy').length).toBe(10)
  })
  it('always-asked areas have no screening', () => { expect(cat('access').screening).toBeUndefined(); expect(cat('environment').screening).toBeUndefined() })
  it('shows mitigation only when an answer matches hazardWhen (polarity per question)', () => {
    let report = emptyReport()
    expect(hasHazardAnswer(report, cat('access'))).toBe(false)
    report = applyAnswer(report, 'barriers', 'yes') // hazardWhen is No
    expect(hasHazardAnswer(report, cat('access'))).toBe(false)
    report = applyAnswer(report, 'barriers', 'no')
    expect(hasHazardAnswer(report, cat('access'))).toBe(true)
  })
  it('gates Continue to Review on every area being complete or not today', () => {
    let report = emptyReport()
    for (const area of walkAreas) {
      if (area.screening) report = applyAnswer(report, area.screening.id, "Not part of today's work")
      else for (const q of area.questions) report = applyAnswer(report, q.id, q.hazardWhen === 'yes' ? 'no' : 'yes')
    }
    expect(areasRemaining(report, 'Electrical')).toEqual([])
    expect(areasDone(report, 'Electrical')).toBe(8)
  })
  it('competent-person flag appears only when the area is part of today and no crew member is chosen', () => {
    let report = applyAnswer(emptyReport(), 'energy-screening', "Part of today's work")
    expect(computeFlags(report).some((f) => f.kind === 'competent_person')).toBe(true)
    report = { ...report, crew: [{ id: 'a', name: 'A', company: '', role: '' }], competentPeople: { 'loto-competent-people': ['a'] } }
    expect(computeFlags(report).some((f) => f.id === 'competent-energy')).toBe(false)
    report = { ...report, crew: [] }
    expect(computeFlags(report).some((f) => f.id === 'competent-energy')).toBe(true)
  })
  it('stop-work answers produce stop-work flags in their area', () => {
    const report = applyAnswer(applyAnswer(emptyReport(), 'energy-screening', "Part of today's work"), 'danger-barriers', 'no')
    expect(computeFlags(report).find((f) => f.questionId === 'danger-barriers')?.kind).toBe('stop_work')
  })
})

describe('Observer opt-in (DD-07)', () => {
  it('lists only unanswered screened areas and never touches always-asked ones or answered ones', () => {
    let report = applyAnswer(emptyReport(), 'chemicals-screening', "Part of today's work")
    const list = observerSkippable(report, 'Electrical').map((c) => c.id)
    expect(list).toEqual(['energy', 'arc-flash', 'height', 'confined', 'trenches'])
    report = markNotApplicable(report, list)
    expect(report.answers['chemicals-screening']).toBe("Part of today's work")
    expect(report.answers['energy-screening']).toBe("Not part of today's work")
    expect(report.answers['access-problems']).toBeUndefined()
    expect(observerSkippable(report, 'Electrical')).toEqual([])
  })
})

describe('Hazard records (section 5.9)', () => {
  const complete = () => ({ ...blankHazard('Arc flash'), whatWhere: 'Open floor tile near rack row 14', mitigationText: 'Taped off', canMitigate: 'yes' as const, notified: ['My lead'], urgency: 'Routine concern' as const })
  it('starts with only the category preset and no urgency default (DD-04)', () => {
    const h = blankHazard('Arc flash')
    expect(h).toMatchObject({ category: 'Arc flash', urgency: 'unanswered', canMitigate: 'unanswered', notified: [], whatWhere: '' })
    expect(hazardUnmet(h)).toEqual(['What and where', 'How it is being handled', 'Can it be fully mitigated', 'Who was told', 'Urgency'])
    expect(hazardUnmet(blankHazard())[0]).toBe('Category')
  })
  it('accepts a chip or text for handling, and saves/edits/removes', () => {
    const h = complete()
    expect(hazardUnmet(h)).toEqual([])
    expect(hazardUnmet({ ...h, mitigationText: '', mitigationChips: ['Barriers'] })).toEqual([])
    let report = saveHazard(emptyReport(), h)
    expect(report.hazards).toHaveLength(1)
    report = saveHazard(report, { ...h, whatWhere: 'Edited' })
    expect(report.hazards).toHaveLength(1)
    expect(report.hazards[0].whatWhere).toBe('Edited')
    expect(removeHazard(report, h.id).hazards).toEqual([])
  })
  it('lists a hazard in its own area; other categories land under Other hazards', () => {
    let report = saveHazard(emptyReport(), complete())
    report = saveHazard(report, { ...complete(), id: 'o', category: 'Mobile equipment' })
    expect(hazardsForCategory(report, cat('arc-flash')).map((h) => h.category)).toEqual(['Arc flash'])
    expect(hazardsForCategory(report, cat('other')).map((h) => h.category)).toEqual(['Mobile equipment'])
    expect(hazardsForCategory(report, cat('access'))).toEqual([])
  })
  it('"Nobody yet" excludes named people', () => {
    expect(toggleNotified(['My lead'], ['My lead', 'Nobody yet'])).toEqual(['Nobody yet'])
    expect(toggleNotified(['Nobody yet'], ['Nobody yet', 'My lead'])).toEqual(['My lead'])
  })
  it('immediate danger and cannot-mitigate raise review flags', () => {
    const report = saveHazard(emptyReport(), { ...complete(), canMitigate: 'no', urgency: 'Immediate danger' })
    expect(computeFlags(report).map((f) => f.kind)).toEqual(expect.arrayContaining(['immediate_danger', 'cannot_mitigate']))
  })
})
