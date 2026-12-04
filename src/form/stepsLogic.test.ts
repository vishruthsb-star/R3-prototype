import { describe, expect, it } from 'vitest'
import { addCrewMember, applyAnswer, confirmSameCrew, continueReason, editCrew, firstIncompleteFormStep, removeCrewMember, sectionStatus, telHref, unmetRequirements } from './logic'
import { emptyReport, lastCrew } from './mockData'
import { NONE_SELECTED, formSteps, ppeOptions } from './schema'
import { applyStarters, selectedStarters } from '../steps/starters'
import type { Report } from './types'

const ids = ['site-project', 'crew', 'plan', 'ppe']
const complete = (): Report => {
  let r = emptyReport()
  for (const [id, value] of Object.entries({ site: 'Data Center Site A', project: 'Hall B Fit-out', 'vehicle-access': 'Standard access & parking', 'orientation-complete': 'yes', 'client-contact': 'yes', 'crew-assignments': 'yes', 'scope-reviewed': 'yes', 'work-area': 'Roof', 'work-type': 'Installation', 'plan-of-day': 'Install cable tray in Hall B', 'ppe-have': ['Hard hat'], 'ppe-missing': NONE_SELECTED })) r = applyAnswer(r, id, value)
  return confirmSameCrew(r, lastCrew)
}

describe('steps 1-4 never prefill safety answers (DD-04)', () => {
  it('starts with no answers and every step incomplete', () => {
    const report = emptyReport()
    expect(report.answers).toEqual({})
    expect(report.crew).toEqual([])
    for (const id of ids) { expect(sectionStatus(report, id)).toBe('incomplete'); expect(unmetRequirements(report, id).length).toBeGreaterThan(0) }
  })
  it('names every unmet required question in plain words', () => {
    expect(unmetRequirements(emptyReport(), 'site-project')).toEqual(['Site', 'Project', 'Vehicle access', 'Facility safety orientation completed'])
    expect(unmetRequirements(emptyReport(), 'plan')).toHaveLength(6)
  })
  it('completes all four steps once required answers exist, leaving optional text blank', () => {
    const report = complete()
    for (const id of ids) expect(unmetRequirements(report, id)).toEqual([])
    expect(firstIncompleteFormStep(report)).toBe(4)
  })
  it('Continue gate and section status agree for every step', () => {
    const report = complete()
    for (const step of formSteps) for (const question of step.questions.filter((q) => q.required)) {
      const broken: Report = { ...report, answers: { ...report.answers, [question.id]: question.id === 'ppe-missing' ? [] : 'unanswered' }, crew: question.id === 'same-crew' ? [] : report.crew }
      expect(unmetRequirements(broken, step.id).length > 0, question.id).toBe(sectionStatus(broken, step.id) === 'incomplete')
    }
  })
})

describe('plan of the day', () => {
  it('needs 10 real characters, not whitespace', () => {
    const base = complete()
    expect(unmetRequirements(applyAnswer(base, 'plan-of-day', '          '), 'plan')).toEqual(['Plan of the day'])
    expect(unmetRequirements(applyAnswer(base, 'plan-of-day', 'too short'), 'plan')).toEqual(['Plan of the day (at least 10 characters)'])
  })
  it('starters add and remove their words from the text', () => {
    const starters = ['Install cable tray…', 'Pull and terminate feeders…']
    const added = applyStarters(starters, '', [starters[0]])
    expect(added).toBe('Install cable tray ')
    expect(selectedStarters(starters, added + 'in Hall B')).toEqual([starters[0]])
    expect(applyStarters(starters, 'Install cable tray in Hall B', [])).toBe('in Hall B')
  })
})

describe('PPE', () => {
  it('an empty selection is unanswered; "none" is an answer without a flag', () => {
    const report = complete()
    expect(unmetRequirements(applyAnswer(report, 'ppe-missing', []), 'ppe')).toHaveLength(1)
    expect(sectionStatus(report, 'ppe')).toBe('complete')
  })
  it('missing items create the review flag immediately', () => {
    const report = applyAnswer(complete(), 'ppe-missing', ['Gloves', 'Safety boots'])
    expect(sectionStatus(report, 'ppe')).toBe('needs_attention')
  })
  it('choosing an item you have removes it from the missing list', () => {
    const report = applyAnswer(applyAnswer(emptyReport(), 'ppe-missing', ['Gloves', 'Hard hat']), 'ppe-have', ['Gloves'])
    expect(report.answers['ppe-missing']).toEqual(['Hard hat'])
  })
  it('both questions offer the eight items from the schema', () => {
    const ppe = formSteps.find((s) => s.id === 'ppe')!
    expect(ppe.questions.map((q) => q.options)).toEqual([ppeOptions, ppeOptions])
    expect(ppeOptions).toHaveLength(8)
  })
})

describe('crew', () => {
  it('"Yes, same crew" copies the last crew; editing afterwards means not the same crew', () => {
    let report = confirmSameCrew(emptyReport(), lastCrew)
    expect(report.crew.map((p) => p.name)).toEqual(['John Briggs', 'Maria Lopez', 'Aditi Shah'])
    expect(report.answers['same-crew']).toBe('yes')
    report = removeCrewMember(report, 'maria')
    expect(report.crew).toHaveLength(2)
    expect(report.answers['same-crew']).toBe('no')
  })
  it('needs at least one person, even after the question is answered', () => {
    expect(unmetRequirements(emptyReport(), 'crew')).toEqual(['Confirm your crew'])
    let report = confirmSameCrew(emptyReport(), lastCrew)
    for (const person of lastCrew) report = removeCrewMember(report, person.id)
    expect(unmetRequirements(report, 'crew')).toEqual(['Add at least one person'])
  })
  it('Edit starts from the last crew without overwriting an existing list; adding is idempotent', () => {
    expect(editCrew(emptyReport(), lastCrew).crew).toHaveLength(3)
    const custom = addCrewMember(emptyReport(), { id: 'x', name: 'Pat', company: 'Acme', role: '' })
    expect(editCrew(custom, lastCrew).crew).toHaveLength(1)
    expect(addCrewMember(custom, custom.crew[0]).crew).toHaveLength(1)
  })
})

describe('helpers', () => {
  it('builds a tel link', () => expect(telHref('Site Security, (571) 555-0142')).toBe('tel:+15715550142'))
  it('words the Continue reason', () => {
    expect(continueReason([])).toBe('')
    expect(continueReason(['Site'])).toBe('Still needed: Site.')
    expect(continueReason(['Site', 'Project', 'Vehicle access'])).toBe('Still needed: Site, Project and 1 more.')
  })
})
