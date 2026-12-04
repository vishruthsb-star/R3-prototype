import { describe, expect, it } from 'vitest'
import { applyAnswer, blankHazard, computeFlags, hasStarted, saveHazard, toggleCompetent } from './logic'
import { emptyReport, lastCrew } from './mockData'
import { arcFlashPreEntry, formSteps, NONE_SELECTED, SCREENED_IN, SCREENED_OUT, walkCategories } from './schema'
import type { Report } from './types'

const kinds = (report: Report) => computeFlags(report).map((flag) => flag.kind)
const withAnswers = (answers: Record<string, string | string[]>, base = emptyReport()) => Object.entries(answers).reduce((report, [id, value]) => applyAnswer(report, id, value), base)

describe('an unstarted report has no flags', () => {
  it('an empty report: 0 flags, not started', () => {
    expect(computeFlags(emptyReport())).toEqual([])
    expect(hasStarted(emptyReport())).toBe(false)
  })

  it('questions that exist but were never answered never flag, in any section', () => {
    const report = emptyReport()
    for (const step of formSteps) for (const question of step.questions) report.answers[question.id] = 'unanswered'
    for (const category of walkCategories) { if (category.screening) report.answers[category.screening.id] = 'unanswered'; for (const question of category.questions) report.answers[question.id] = 'unanswered' }
    report.answers['ppe-missing'] = []
    report.answers['plan-of-day'] = ''
    expect(computeFlags(report)).toEqual([])
    expect(hasStarted(report), 'cleared or unanswered values are not "started"').toBe(false)
  })

  it('a crew on the report, or answers that are fine, flag nothing', () => {
    const report = withAnswers({ site: 'Data Center Site A', 'orientation-complete': 'yes', 'client-contact': 'yes', 'ppe-missing': NONE_SELECTED })
    expect(computeFlags({ ...report, crew: lastCrew })).toEqual([])
  })

  it('a section marked not part of today’s work flags nothing, even with a hazard answer or no competent person', () => {
    const report = withAnswers({ 'energy-screening': SCREENED_OUT, 'individual-lock': 'no', 'fall-trained': 'no', 'height-screening': SCREENED_OUT })
    expect(computeFlags(report)).toEqual([])
  })

  it('areas not yet screened do not ask for a competent person', () => {
    expect(kinds(withAnswers({ 'arc-flash-screening': 'unanswered' }))).toEqual([])
  })
})

describe('each flag type comes from its own real trigger', () => {
  it('missing PPE: only items the user selected as missing', () => {
    expect(kinds(withAnswers({ 'ppe-missing': ['Gloves', 'Hard hat'] }))).toEqual(['missing_ppe'])
    expect(computeFlags(withAnswers({ 'ppe-missing': ['Gloves'] }))[0].message).toBe('Missing PPE: Gloves')
    expect(kinds(withAnswers({ 'ppe-missing': NONE_SELECTED }))).toEqual([])
  })

  it('orientation: only an answer of "no"', () => {
    expect(kinds(withAnswers({ 'orientation-complete': 'no' }))).toEqual(['orientation'])
    expect(kinds(withAnswers({ 'orientation-complete': 'yes' }))).toEqual([])
  })

  it('a hazard answer: a step question answered with its hazardWhen value', () => {
    expect(kinds(withAnswers({ 'client-contact': 'no' }))).toEqual(['hazard_answer'])
    expect(kinds(withAnswers({ 'client-contact': 'yes' }))).toEqual([])
  })

  it('a hazard answer in the walk, and a stop-work answer', () => {
    const report = withAnswers({ 'energy-screening': SCREENED_IN, 'individual-lock': 'no' })
    expect(kinds(report).sort(), 'the hazard answer, and no competent person yet').toEqual(['competent_person', 'hazard_answer'])
    expect(kinds({ ...toggleCompetent(report, 'loto-competent-people', [lastCrew[0].id]), crew: lastCrew })).toEqual(['hazard_answer'])
    const stop = withAnswers({ 'height-screening': SCREENED_IN, 'fall-trained': 'no' })
    expect(computeFlags(stop).map((flag) => flag.kind)).toEqual(['stop_work'])
    expect(computeFlags(stop)[0].message.startsWith('Stop work: ')).toBe(true)
  })

  it('no competent person: only after the screening question was answered "Part of today’s work", and cleared by choosing a crew member', () => {
    const screened = withAnswers({ 'arc-flash-screening': SCREENED_IN })
    expect(kinds(screened)).toEqual(['competent_person'])
    const crewed = { ...screened, crew: lastCrew }
    expect(kinds(crewed), 'still no one chosen').toEqual(['competent_person'])
    expect(kinds(toggleCompetent(crewed, 'arc-competent-people', [lastCrew[0].id]))).toEqual([])
    expect(kinds(toggleCompetent(screened, 'arc-competent-people', ['someone-not-on-the-crew'])), 'a person who is not on the crew does not count').toEqual(['competent_person'])
  })

  it('immediate danger and "cannot be fully mitigated": open hazard records only', () => {
    const hazard = { ...blankHazard('Access and walkways'), whatWhere: 'Open floor tile', urgency: 'Immediate danger' as const, canMitigate: 'no' as const }
    const report = saveHazard(emptyReport(), hazard)
    expect(kinds(report).sort()).toEqual(['cannot_mitigate', 'immediate_danger'])
    expect(kinds(saveHazard(emptyReport(), { ...hazard, resolved: true })), 'a resolved hazard flags nothing').toEqual([])
    expect(kinds(saveHazard(emptyReport(), { ...blankHazard('Access and walkways'), whatWhere: 'x' })), 'a hazard with no urgency or mitigation answer flags nothing').toEqual([])
  })

  it('a pending task: only a "No" answer', () => {
    const task = { id: arcFlashPreEntry.id, title: arcFlashPreEntry.title, sectionId: 'arc-flash', groups: structuredClone(arcFlashPreEntry.groups), complete: false }
    expect(kinds({ ...emptyReport(), pendingTasks: [task] })).toEqual([])
    expect(kinds({ ...emptyReport(), pendingTasks: [{ ...task, answers: { '0-0': 'yes', '0-1': 'na' } }] })).toEqual([])
    expect(kinds({ ...emptyReport(), pendingTasks: [{ ...task, answers: { '0-0': 'no' } }] })).toEqual(['hazard_answer'])
  })
})

describe('what counts as started', () => {
  it('one saved answer, a plan entry, a crew change or a hazard', () => {
    expect(hasStarted(withAnswers({ site: 'Data Center Site A' }))).toBe(true)
    expect(hasStarted(withAnswers({ 'plan-of-day': 'Install cable tray' }))).toBe(true)
    expect(hasStarted({ ...emptyReport(), crew: lastCrew })).toBe(true)
    expect(hasStarted(saveHazard(emptyReport(), { ...blankHazard('Access and walkways'), whatWhere: 'x' }))).toBe(true)
  })
})
