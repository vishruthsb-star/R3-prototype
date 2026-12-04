import { describe, expect, it } from 'vitest'
import { applyAnswer, blankHazard, computeFlags, confirmSameCrew, saveHazard, submitReport } from './logic'
import { emptyReport, lastCrew, previousReports } from './mockData'
import { NONE_SELECTED, walkAreas } from './schema'
import type { Report } from './types'
import { answerTaskItem, commitUpdate, completeTask, crewChange, flagDiff, needsAcknowledgement, newSession, openTasks, parseTaskItem, recheckQuestions, resolveHazard, startAreaChange, taskGroupDone, taskGroupItems, unresolvedHazards, updateSummary } from './update'

const submitted = (arc = true): Report => {
  let r = emptyReport()
  for (const [id, value] of Object.entries({ site: 'Data Center Site A', project: 'Hall B Fit-out', 'vehicle-access': 'Standard access & parking', 'orientation-complete': 'yes', 'client-contact': 'yes', 'crew-assignments': 'yes', 'scope-reviewed': 'yes', 'work-area': 'Roof', 'work-type': 'Installation', 'plan-of-day': 'Install cable tray in Hall B', 'ppe-have': ['Hard hat'], 'ppe-missing': NONE_SELECTED })) r = applyAnswer(r, id, value)
  r = confirmSameCrew(r, lastCrew)
  for (const area of walkAreas) {
    if (area.screening) r = applyAnswer(r, area.screening.id, area.id === 'arc-flash' && arc ? "Part of today's work" : "Not part of today's work")
    else for (const q of area.questions) r = applyAnswer(r, q.id, q.hazardWhen === 'yes' ? 'no' : 'yes')
  }
  if (arc) for (const q of walkAreas.find((a) => a.id === 'arc-flash')!.questions) r = applyAnswer(r, q.id, 'yes')
  return submitReport({ ...r, certification: 'yes', competentPeople: { 'arc-competent-people': ['john'] } }, new Date('2026-12-04T12:42:00Z'))
}
const danger = (what = 'Open floor tile near rack row 14') => ({ ...blankHazard('Access and walkways'), whatWhere: what, mitigationText: 'Taped off', canMitigate: 'yes' as const, notified: ['My lead'], urgency: 'Immediate danger' as const })
const at = new Date('2026-12-04T15:48:00Z')

describe('update drafts never touch today until committed', () => {
  it('works on a copy', () => {
    const today = submitted()
    const session = newSession(today)
    session.draft.answers['plan-of-day'] = 'Changed'
    expect(today.answers['plan-of-day']).toBe('Install cable tray in Hall B')
  })
})

describe('commitUpdate creates the next version with an auto summary', () => {
  it('new hazard: "New hazard: …", Version 2, timestamp, what changed', () => {
    const today = submitted()
    const hazard = danger()
    const draft = saveHazard(today, hazard)
    const summary = updateSummary('hazard', today, draft, { hazard })
    expect(summary).toBe('New hazard: Open floor tile near rack row 14')
    const next = commitUpdate(today, draft, summary, true, at)
    expect(next.versions.map((v) => v.number)).toEqual([1, 2])
    expect(next.versions[1]).toMatchObject({ summary, timestamp: at.toISOString() })
    expect(next.versions[1].changes).toEqual([summary, 'New flag: Immediate danger: Open floor tile near rack row 14'])
    expect(next.versions[0].snapshot.hazards).toHaveLength(0)
    expect(next.versions[1].snapshot.versions).toEqual([])
    expect(next.flagAcknowledgement).toBe('yes')
    expect(today.versions).toHaveLength(1)
  })
  it('numbers versions in sequence and keeps earlier ones intact', () => {
    let today = submitted(false)
    for (let i = 0; i < 3; i++) today = commitUpdate(today, { ...today, answers: { ...today.answers, 'plan-of-day': `Plan ${i} for the day` } }, 'Plan changed', false, at)
    expect(today.versions.map((v) => v.number)).toEqual([1, 2, 3, 4])
  })
})

describe('flags and acknowledgment on update (DD-19)', () => {
  it('a new Immediate danger needs the acknowledgment again', () => {
    const today = submitted(false)
    expect(needsAcknowledgement(today, saveHazard(today, danger()))).toBe(true)
  })
  it('a routine hazard or an existing danger does not', () => {
    const today = saveHazard(submitted(false), danger())
    expect(needsAcknowledgement(today, saveHazard(today, { ...blankHazard('Arc flash'), id: 'r', whatWhere: 'x', urgency: 'Routine concern', canMitigate: 'yes' as const }))).toBe(false)
    expect(needsAcknowledgement(today, today)).toBe(false)
  })
  it('resolving a hazard clears its flags and keeps it listed, marked resolved', () => {
    const hazard = danger()
    const today = saveHazard(submitted(false), hazard)
    const resolved = resolveHazard(today, hazard.id, ' Repaired ', at)
    expect(computeFlags(today).some((f) => f.kind === 'immediate_danger')).toBe(true)
    expect(computeFlags(resolved).some((f) => f.kind === 'immediate_danger')).toBe(false)
    expect(resolved.hazards[0]).toMatchObject({ resolved: true, resolutionNote: 'Repaired', resolvedAt: at.toISOString() })
    expect(unresolvedHazards(resolved)).toEqual([])
    const next = commitUpdate(today, resolved, updateSummary('resolve', today, resolved, { resolveId: hazard.id }), false, at)
    expect(next.versions.at(-1)?.summary).toBe('Hazard resolved: Open floor tile near rack row 14')
    expect(next.versions.at(-1)?.changes).toContain('Flag cleared: Immediate danger: Open floor tile near rack row 14')
  })
  it('flagDiff reports added and cleared flags by id', () => {
    const today = submitted(false)
    const withHazard = saveHazard(today, danger())
    expect(flagDiff(computeFlags(today), computeFlags(withHazard)).added).toHaveLength(1)
    expect(flagDiff(computeFlags(withHazard), computeFlags(today)).cleared).toHaveLength(1)
  })
})

describe('work area change', () => {
  it('re-checks the 12 questions of Access and Lighting, starting unanswered', () => {
    expect(recheckQuestions).toHaveLength(12)
    expect(recheckQuestions[0].area.title).toBe('Access and walkways')
    expect(recheckQuestions[7].area.title).toBe('Lighting, air and noise')
    const draft = startAreaChange(submitted(false), 'Hall B · Level 2')
    expect(draft.answers['work-area']).toBe('Hall B · Level 2')
    for (const item of recheckQuestions) expect(draft.answers[item.question.id]).toBeUndefined()
    expect(draft.answers['energy-screening']).toBe("Not part of today's work")
  })
  it('summary names the new area', () => {
    const today = submitted(false)
    expect(updateSummary('area', today, startAreaChange(today, 'Roof'), { area: 'Hall A · Level 1' })).toBe('Work area changed: Hall A · Level 1')
  })
})

describe('crew change', () => {
  it('summarises who was added and removed', () => {
    const today = submitted(false)
    const after = { ...today, crew: [today.crew[0], today.crew[2], { id: 'dean', name: 'Dean Foster', company: 'DLB Associates', role: 'Lead engineer' }] }
    expect(crewChange(today.crew, after.crew)).toEqual({ added: ['Dean Foster'], removed: ['Maria Lopez'] })
    expect(updateSummary('crew', today, after, {})).toBe('Crew changed: added Dean Foster, removed Maria Lopez')
  })
})

describe('arc flash pre-entry task', () => {
  it('splits the four groups into Yes/No/N/A items and typed-number items', () => {
    const task = submitted().pendingTasks[0]
    expect(task.groups).toHaveLength(4)
    expect(taskGroupItems(task, 0).every((i) => !i.unit)).toBe(true)
    expect(taskGroupItems(task, 1).filter((i) => i.unit).map((i) => [i.label, i.unit])).toEqual([['Operating voltage confirmed', 'V'], ['Incident energy level identified', 'cal/cm²'], ['Arc flash boundary distance identified', 'ft']])
    expect(parseTaskItem('Arc-rated clothing (min cal rating, number)', '2-0')).toEqual({ key: '2-0', label: 'Arc-rated clothing, minimum cal rating', unit: 'cal/cm²' })
  })
  it('a group is done only when every item is answered, and numbers must be numbers', () => {
    let today = submitted()
    const id = today.pendingTasks[0].id
    const task = () => today.pendingTasks[0]
    expect(taskGroupDone(task(), 1)).toBe(false)
    for (const item of taskGroupItems(task(), 1)) today = answerTaskItem(today, id, item.key, item.unit ? 'abc' : 'yes')
    expect(taskGroupDone(task(), 1)).toBe(false)
    for (const item of taskGroupItems(task(), 1)) today = answerTaskItem(today, id, item.key, item.unit ? '480' : 'yes')
    expect(taskGroupDone(task(), 1)).toBe(true)
  })
  it('completing saves a version; any No adds a flag; the task leaves the open list', () => {
    let today = submitted()
    const id = today.pendingTasks[0].id
    expect(openTasks(today)).toHaveLength(1)
    let draft = today
    for (const g of today.pendingTasks[0].groups.keys()) for (const item of taskGroupItems(today.pendingTasks[0], g)) draft = answerTaskItem(draft, id, item.key, item.unit ? '10' : 'yes')
    draft = answerTaskItem(draft, id, '3-0', 'no')
    draft = completeTask(draft, id, at)
    const summary = updateSummary('task', today, draft, { taskId: id })
    today = commitUpdate(today, draft, summary, false, at)
    expect(summary).toBe('Task completed: Complete before entering the arc flash boundary')
    expect(today.versions).toHaveLength(2)
    expect(openTasks(today)).toEqual([])
    expect(computeFlags(today).some((f) => f.message.includes('Insulated tools rated and inspected'))).toBe(true)
    expect(today.versions[1].changes?.some((c) => c.startsWith('New flag: '))).toBe(true)
  })
})

describe('mock history', () => {
  it('has five distinct previous working days, none of them today', () => {
    const dates = previousReports.map((r) => r.date)
    expect(new Set(dates).size).toBe(5)
    expect(dates).not.toContain(emptyReport().date)
    expect([...dates].sort().reverse()).toEqual(dates)
  })
})
