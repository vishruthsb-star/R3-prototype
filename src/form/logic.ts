import { alwaysAskedSections, formSteps, walkCategories, orderedCategories as schemaOrdered } from './schema'
import type { Answer, CrewMember, Flag, Report, Trade, Version } from './types'
export type SectionStatus = 'complete' | 'not_today' | 'needs_attention' | 'incomplete'
const answered = (value: unknown) => value !== undefined && value !== null && value !== 'unanswered' && (typeof value !== 'string' || value.trim() !== '') && (!Array.isArray(value) || value.length > 0)
const sections = [...formSteps, ...walkCategories]
const plain = (label: string) => label.replace(/\?$/, '')
/** What is still needed before a section counts as complete, in plain words. Drives both Continue and the section status. */
export const unmetRequirements = (report: Report, sectionId: string): string[] => {
  const section = sections.find((item) => item.id === sectionId)
  if (!section) return []
  const unmet: string[] = []
  for (const question of section.questions.filter((q) => q.required)) {
    const value = report.answers[question.id]
    if (question.answerType === 'crewPicker') {
      if (report.crew.length === 0) unmet.push(answered(value) ? 'Add at least one person' : 'Confirm your crew')
      else if (!answered(value)) unmet.push('Confirm your crew')
    } else if (!answered(value)) unmet.push(question.needs ?? plain(question.label))
    else if (question.minLength && String(value).trim().length < question.minLength) unmet.push(`${plain(question.label)} (at least ${question.minLength} characters)`)
  }
  return unmet
}
export const sectionStatus = (report: Report, sectionId: string): SectionStatus => { const section = sections.find((item) => item.id === sectionId); if (!section) return 'incomplete'; const screening = 'screening' in section ? (section as { screening?: { id: string } }).screening : undefined; if (screening && report.answers[screening.id] === "Not part of today's work") return 'not_today'; if (unmetRequirements(report, sectionId).length) return 'incomplete'; const flags = computeFlags(report).filter((flag) => flag.sectionId === sectionId); return flags.length ? 'needs_attention' : 'complete' }
export const computeFlags = (report: Report): Flag[] => { const flags: Flag[] = []; const missing = report.answers['ppe-missing']; if (Array.isArray(missing) && missing.length) flags.push({ id: 'missing-ppe', kind: 'missing_ppe', message: `Missing PPE: ${missing.join(', ')}`, sectionId: 'ppe', questionId: 'ppe-missing' }); if (report.answers['orientation-complete'] === 'no') flags.push({ id: 'orientation', kind: 'orientation', message: 'Orientation not completed', sectionId: 'site-project', questionId: 'orientation-complete' }); for (const step of formSteps) for (const question of step.questions) { if (question.id === 'orientation-complete' || !question.hazardWhen || report.answers[question.id] !== question.hazardWhen) continue; flags.push({ id: `hazard-${question.id}`, kind: 'hazard_answer', message: question.label, sectionId: step.id, questionId: question.id }) } for (const category of walkCategories) { if (category.screening && report.answers[category.screening.id] === "Not part of today's work") continue; for (const question of category.questions) { if (question.hazardWhen && report.answers[question.id] === question.hazardWhen) flags.push({ id: `hazard-${question.id}`, kind: question.stopWork ? 'stop_work' : 'hazard_answer', message: question.stopWork ? `Stop work: ${question.label}` : question.label, sectionId: category.id, questionId: question.id }) } if (category.competentPicker && report.answers[category.screening?.id ?? ''] === "Part of today's work" && !(report.competentPeople[category.competentPicker.id] ?? []).length) flags.push({ id: `competent-${category.id}`, kind: 'competent_person', message: category.competentPicker.flag, sectionId: category.id }) } for (const hazard of report.hazards) { if (hazard.urgency === 'Immediate danger') flags.push({ id: `immediate-${hazard.id}`, kind: 'immediate_danger', message: 'Immediate danger', sectionId: 'walk' }); if (hazard.canMitigate === 'no') flags.push({ id: `mitigate-${hazard.id}`, kind: 'cannot_mitigate', message: "Can't be fully mitigated", sectionId: 'walk' }) } return flags }
export const canSubmit = (report: Report) => alwaysAskedSections.every((id) => { const status = sectionStatus(report, id); return status === 'complete' || status === 'needs_attention' }) && report.certification === 'yes' && (!computeFlags(report).length || report.flagAcknowledgement === 'yes')
/** Index (0-3) of the first daily step that still needs answers, or 4 (Walk the area) once all four are complete. */
export const firstIncompleteFormStep = (report: Report) => { const index = formSteps.findIndex((step) => sectionStatus(report, step.id) === 'incomplete'); return index === -1 ? formSteps.length : index }
export const hasStarted = (report: Report) => Object.keys(report.answers).length > 0 || report.crew.length > 0
export const nextIncompleteStep = (report: Report) => [...formSteps, ...walkCategories].find((section) => sectionStatus(report, section.id) === 'incomplete')?.id
export const orderedCategories = (trade: Trade) => schemaOrdered(trade)
export const createVersion = (report: Report, summary: string): Version => ({ number: report.versions.length + 1, timestamp: new Date().toISOString(), summary, snapshot: structuredClone(report) })

/** Saves one answer. Choosing a PPE item you have also removes it from the "missing" list (DD-09). */
export const applyAnswer = (report: Report, id: string, value: Answer): Report => {
  const answers = { ...report.answers, [id]: value }
  if (Array.isArray(value)) for (const step of formSteps) for (const question of step.questions) {
    const missing = answers[question.id]
    if (question.excludesSelectedFrom === id && Array.isArray(missing)) answers[question.id] = missing.filter((item) => !value.includes(item))
  }
  return { ...report, answers }
}

/** "Yes, same crew": one tap confirms last report's crew (DD-11). */
export const confirmSameCrew = (report: Report, lastCrew: CrewMember[]): Report => ({ ...report, crew: structuredClone(lastCrew), answers: { ...report.answers, 'same-crew': 'yes' } })
/** "Edit": starts the editable list from last report's crew when today's list is still empty. Not the same crew any more. */
export const editCrew = (report: Report, lastCrew: CrewMember[]): Report => ({ ...report, crew: report.crew.length ? report.crew : structuredClone(lastCrew), answers: { ...report.answers, 'same-crew': 'no' } })
export const addCrewMember = (report: Report, person: CrewMember): Report => report.crew.some((member) => member.id === person.id) ? report : ({ ...report, crew: [...report.crew, person], answers: { ...report.answers, 'same-crew': 'no' } })
export const removeCrewMember = (report: Report, personId: string): Report => ({ ...report, crew: report.crew.filter((member) => member.id !== personId), answers: { ...report.answers, 'same-crew': 'no' } })

/** Builds a tel: link from text such as "Site Security, (571) 555-0142". */
export const telHref = (text: string) => { const digits = text.replace(/\D/g, ''); return digits ? `tel:${digits.length === 10 ? '+1' : '+'}${digits}` : undefined }

/** The sentence under a disabled Continue button. */
export const continueReason = (unmet: string[]) => !unmet.length ? '' : unmet.length <= 2 ? `Still needed: ${unmet.join(' and ')}.` : `Still needed: ${unmet.slice(0, 2).join(', ')} and ${unmet.length - 2} more.`
