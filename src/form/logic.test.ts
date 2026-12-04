import { describe, expect, it } from 'vitest'
import { emptyReport } from './mockData'
import { computeFlags, sectionStatus, submitUnmet } from './logic'
describe('form logic', () => {
  it('uses hazardWhen polarity: barriers No is a hazard', () => { const report = emptyReport(); report.answers.barriers = 'no'; expect(computeFlags(report).some((flag) => flag.questionId === 'barriers')).toBe(true) })
  it('creates stop-work flags', () => { const report = emptyReport(); report.answers['danger-barriers'] = 'no'; expect(computeFlags(report).some((flag) => flag.kind === 'stop_work')).toBe(true) })
  it('marks screened categories not today', () => { const report = emptyReport(); report.answers['energy-screening'] = "Not part of today's work"; expect(sectionStatus(report, 'energy')).toBe('not_today') })
  it('blocks submit for incomplete sections', () => expect(submitUnmet(emptyReport()).length).toBeGreaterThan(0))
  it('flags missing PPE', () => { const report = emptyReport(); report.answers['ppe-missing'] = ['Hard hat']; expect(computeFlags(report).some((flag) => flag.kind === 'missing_ppe')).toBe(true) })
})
