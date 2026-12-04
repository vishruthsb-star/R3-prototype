import { arcFlashPreEntry, formSteps, hazardWhoOptions, otherHazardCategories, SCREENED_IN, SCREENED_OUT, walkAreas, walkCategories, orderedCategories as schemaOrdered, type Question, type WalkCategory } from './schema'
import type { Answer, CrewMember, Flag, HazardRecord, PendingTask, Report, Trade, Version } from './types'
export type SectionStatus = 'complete' | 'not_today' | 'needs_attention' | 'incomplete'
export const answered = (value: unknown) => value !== undefined && value !== null && value !== 'unanswered' && (typeof value !== 'string' || value.trim() !== '') && (!Array.isArray(value) || value.length > 0)
const sections = [...formSteps, ...walkCategories]
const plain = (label: string) => label.replace(/\?$/, '')
/** What is still needed before a section counts as complete, in plain words. Drives both Continue and the section status. */
export const unmetRequirements = (report: Report, sectionId: string): string[] => {
  const section = sections.find((item) => item.id === sectionId)
  if (!section) return []
  const unmet: string[] = []
  const screening = (section as WalkCategory).screening
  if (screening && !answered(report.answers[screening.id])) return [`${(section as WalkCategory).title}: part of today's work or not`] // the detail questions only appear after the screening answer (DD-02)
  if (screening && report.answers[screening.id] === "Not part of today's work") return []
  if (sectionId === 'other') return []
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
/**
 * Every flag comes from something the user actually entered, never from a missing answer:
 *  - missing PPE: items the user selected as missing (an empty list, or "I'm not missing anything", is no flag);
 *  - an answer equal to the question's hazardWhen (an unanswered question matches nothing); stopWork questions raise a stop-work flag;
 *  - orientation answered "no";
 *  - no competent person chosen, but only once the screening question was answered "Part of today's work";
 *  - open hazard records marked Immediate danger or "cannot be fully mitigated";
 *  - "No" answers inside a pending task.
 * Untouched, unanswered and "not part of today's work" sections therefore never produce a flag, and an unstarted report has none.
 */
export const computeFlags = (report: Report): Flag[] => {
  const flags: Flag[] = []
  const missing = report.answers['ppe-missing']
  if (Array.isArray(missing) && missing.length) flags.push({ id: 'missing-ppe', kind: 'missing_ppe', message: `Missing PPE: ${missing.join(', ')}`, sectionId: 'ppe', questionId: 'ppe-missing' })
  if (report.answers['orientation-complete'] === 'no') flags.push({ id: 'orientation', kind: 'orientation', message: 'Orientation not completed', sectionId: 'site-project', questionId: 'orientation-complete' })
  for (const step of formSteps) for (const question of step.questions) {
    if (question.id === 'orientation-complete' || !question.hazardWhen || report.answers[question.id] !== question.hazardWhen) continue
    flags.push({ id: `hazard-${question.id}`, kind: 'hazard_answer', message: question.label, sectionId: step.id, questionId: question.id })
  }
  for (const category of walkCategories) {
    const screening = category.screening ? report.answers[category.screening.id] : undefined
    if (screening === SCREENED_OUT) continue
    for (const question of category.questions) {
      if (question.hazardWhen && report.answers[question.id] === question.hazardWhen) flags.push({ id: `hazard-${question.id}`, kind: question.stopWork ? 'stop_work' : 'hazard_answer', message: question.stopWork ? `Stop work: ${question.label}` : question.label, sectionId: category.id, questionId: question.id })
    }
    if (category.competentPicker && screening === SCREENED_IN) {
      const chosen = report.competentPeople[category.competentPicker.id] ?? []
      if (!chosen.some((id) => report.crew.some((member) => member.id === id))) flags.push({ id: `competent-${category.id}`, kind: 'competent_person', message: category.competentPicker.flag, sectionId: category.id })
    }
  }
  for (const hazard of report.hazards.filter((item) => !item.resolved)) {
    if (hazard.urgency === 'Immediate danger') flags.push({ id: `immediate-${hazard.id}`, kind: 'immediate_danger', message: `Immediate danger: ${hazard.whatWhere}`, sectionId: 'walk' })
    if (hazard.canMitigate === 'no') flags.push({ id: `mitigate-${hazard.id}`, kind: 'cannot_mitigate', message: `Can't be fully mitigated: ${hazard.whatWhere}`, sectionId: 'walk' })
  }
  for (const task of report.pendingTasks) for (const [key, value] of Object.entries(task.answers ?? {})) {
    if (value !== 'no') continue
    const [group, item] = key.split('-').map(Number)
    flags.push({ id: `task-${task.id}-${key}`, kind: 'hazard_answer', message: `${task.title}: ${task.groups[group]?.items[item] ?? 'answered No'}`, sectionId: task.sectionId })
  }
  return flags
}
/** Index (0-3) of the first daily step that still needs answers, or 4 (Walk the area) once all four are complete. */
export const firstIncompleteFormStep = (report: Report) => { const index = formSteps.findIndex((step) => sectionStatus(report, step.id) === 'incomplete'); return index === -1 ? formSteps.length : index }
/**
 * "Started": today's report holds at least one saved answer (including a plan entry), a crew change or a hazard. Opening step 1 and
 * leaving without answering does not count, and neither does an answer that was cleared again (empty text, an empty list, "unanswered").
 */
export const hasStarted = (report: Report) => Object.values(report.answers).some(answered) || report.crew.length > 0 || report.hazards.length > 0
export const orderedCategories = (trade: Trade) => schemaOrdered(trade)
export const createVersion = (report: Report, summary: string): Version => ({ number: report.versions.length + 1, timestamp: new Date().toISOString(), summary, snapshot: { ...structuredClone(report), versions: [] } })

/** Saves one answer. Choosing a PPE item you have also removes it from the "missing" list (DD-09). */
export const applyAnswer = (report: Report, id: string, value: Answer): Report => {
  const answers = { ...report.answers, [id]: value }
  // Choosing another project reloads that project's details, so the edits made to the previous one go (the screen asks first).
  if (id === 'project' && report.answers.project !== value) for (const key of Object.keys(answers)) if (key.startsWith('detail-')) delete answers[key]
  if (Array.isArray(value)) for (const step of formSteps) for (const question of step.questions) {
    const missing = answers[question.id]
    if (question.excludesSelectedFrom === id && Array.isArray(missing)) answers[question.id] = missing.filter((item) => !value.includes(item))
  }
  return { ...report, answers }
}

/** Whether a question is required and still unanswered, from the schema's own rules (drives the asterisk and the jump to the missing answer). */
export const requiredState = (question: Question, report: Report) => {
  const value = report.answers[question.id]
  const required = !!question.required
  return { required, missing: required && (!answered(value) || (!!question.minLength && String(value).trim().length < question.minLength)) }
}
/** True when the user changed any of the project details in today's report. */
export const hasDetailEdits = (report: Report) => Object.keys(report.answers).some((key) => key.startsWith('detail-'))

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

// ---- Step 5: Walk the area ----
/** Areas in the user's trade order (DD-06). All stay visible. Other hazards is a separate card, not an area. */
export const walkAreasFor = (trade: Trade) => orderedCategories(trade).filter((category) => category.id !== 'other')
const categoryItems = (category: WalkCategory) => [...(category.screening ? [category.screening] : []), ...category.questions]
/** "x of y answered" for one area. Not part of today's work has nothing more to answer. */
export const categoryProgress = (report: Report, category: WalkCategory) => {
  const items = categoryItems(category)
  return { answered: items.filter((item) => answered(report.answers[item.id])).length, total: items.length, skipped: !!category.screening && report.answers[category.screening.id] === SCREENED_OUT }
}
export const areasDone = (report: Report, trade: Trade) => walkAreasFor(trade).filter((category) => sectionStatus(report, category.id) !== 'incomplete').length
export const areasRemaining = (report: Report, trade: Trade) => walkAreasFor(trade).filter((category) => sectionStatus(report, category.id) === 'incomplete').map((category) => category.title)
/** True when the answers for this area include one that matches hazardWhen. Drives the mitigation field. */
export const hasHazardAnswer = (report: Report, category: WalkCategory) => !!category.questions.some((question) => question.hazardWhen && report.answers[question.id] === question.hazardWhen)
export const mitigationKeys = (categoryId: string) => ({ chips: `${categoryId}-mitigation-chips`, text: `${categoryId}-mitigation-text` })

/** Observers can opt in to marking the not-yet-answered screened areas as not part of today's work (DD-07). Always-asked areas stay. */
export const observerSkippable = (report: Report, trade: Trade) => walkAreasFor(trade).filter((category) => category.screening && !answered(report.answers[category.screening.id]))
export const markNotApplicable = (report: Report, categoryIds: string[]): Report => {
  const answers = { ...report.answers }
  for (const category of walkAreas) if (categoryIds.includes(category.id) && category.screening) answers[category.screening.id] = SCREENED_OUT
  return { ...report, answers }
}

export const toggleCompetent = (report: Report, pickerId: string, personIds: string[]): Report => ({ ...report, competentPeople: { ...report.competentPeople, [pickerId]: personIds } })

// ---- Hazard records (section 5.9) ----
export const hazardCategoryOptions = [...walkAreas.map((category) => category.title), ...otherHazardCategories]
export const hazardsForCategory = (report: Report, category: WalkCategory) => category.id === 'other' ? report.hazards.filter((hazard) => !walkAreas.some((area) => area.title === hazard.category)) : report.hazards.filter((hazard) => hazard.category === category.title)
export const categoryForHazardTitle = (title: string) => walkAreas.find((area) => area.title === title) ?? walkCategories.find((category) => category.id === 'other')!
/** A new record. Nothing is preset except the category the user opened it from; urgency and the rest start unanswered (DD-04). */
export const blankHazard = (category = ''): HazardRecord => ({ id: crypto.randomUUID(), category, whatWhere: '', mitigationChips: [], mitigationText: '', canMitigate: 'unanswered', notified: [], urgency: 'unanswered' })
export const hazardUnmet = (hazard: HazardRecord): string[] => {
  const unmet: string[] = []
  if (!hazard.category) unmet.push('Category')
  if (!hazard.whatWhere.trim()) unmet.push('What and where')
  if (!hazard.mitigationChips.length && !hazard.mitigationText.trim()) unmet.push('How it is being handled')
  if (hazard.canMitigate === 'unanswered' || hazard.canMitigate === 'na') unmet.push('Can it be fully mitigated')
  if (!hazard.notified.length) unmet.push('Who was told')
  if (hazard.urgency === 'unanswered') unmet.push('Urgency')
  return unmet
}
/** "Nobody yet" cannot be combined with named people. */
export const toggleNotified = (current: string[], next: string[]) => {
  const added = next.find((item) => !current.includes(item))
  const nobody = hazardWhoOptions[hazardWhoOptions.length - 1]
  if (added === nobody) return [nobody]
  return next.filter((item) => item !== nobody)
}
export const hazardFlagTexts = (hazard: HazardRecord) => [...(hazard.urgency === 'Immediate danger' ? ['Immediate danger'] : []), ...(hazard.canMitigate === 'no' ? ["Can't be fully mitigated"] : [])]
export const saveHazard = (report: Report, hazard: HazardRecord): Report => ({ ...report, hazards: report.hazards.some((item) => item.id === hazard.id) ? report.hazards.map((item) => item.id === hazard.id ? hazard : item) : [...report.hazards, hazard] })
export const removeHazard = (report: Report, hazardId: string): Report => ({ ...report, hazards: report.hazards.filter((item) => item.id !== hazardId) })

// ---- Step 6: Review and submit ----
export interface ReviewSection { id: string; title: string; kind: 'step' | 'area' }
/** Every daily step, then every Walk-the-area category in the user's trade order. */
export const reviewSections = (trade: Trade): ReviewSection[] => [
  ...formSteps.map((step) => ({ id: step.id, title: step.label, kind: 'step' as const })),
  ...walkAreasFor(trade).map((area) => ({ id: area.id, title: area.title, kind: 'area' as const })),
]
export const incompleteSections = (report: Report, trade: Trade = 'Other') => reviewSections(trade).filter((section) => sectionStatus(report, section.id) === 'incomplete')
/** What stops Submit, in plain words (DD-17). */
export const submitUnmet = (report: Report): string[] => {
  const unmet: string[] = []
  const incomplete = incompleteSections(report)
  if (incomplete.length) unmet.push(incomplete.length === 1 ? 'The incomplete section' : `The ${incomplete.length} incomplete sections`)
  if (computeFlags(report).length && report.flagAcknowledgement !== 'yes') unmet.push('Your agreement about the unsafe conditions')
  if (report.certification !== 'yes') unmet.push('Your certification')
  return unmet
}
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const arcTask = (): PendingTask => ({ id: arcFlashPreEntry.id, title: arcFlashPreEntry.title, sectionId: 'arc-flash', groups: structuredClone(arcFlashPreEntry.groups), complete: false })
/** Submit: Version 1, the status, and the arc flash pre-entry task when that area was part of today's work (DD-16). */
export const submitReport = (report: Report, now = new Date()): Report => {
  const arc = report.answers['arc-flash-screening'] === SCREENED_IN && !report.pendingTasks.some((task) => task.id === arcFlashPreEntry.id)
  const next: Report = { ...report, status: report.askLeadReview ? 'awaiting_lead_review' : 'submitted', pendingTasks: arc ? [...report.pendingTasks, arcTask()] : report.pendingTasks }
  return { ...next, versions: [{ ...createVersion(next, 'Morning report submitted'), changes: ['Report submitted'], timestamp: now.toISOString() }] }
}
/** Demo only: the same user approves their own report as lead. */
export const approveAsLead = (report: Report, now = new Date()): Report => {
  const next: Report = { ...report, status: 'submitted' }
  return { ...next, versions: [...report.versions, { ...createVersion(next, 'Approved by lead (demo)'), changes: ['Approved by lead (demo only)'], timestamp: now.toISOString() }] }
}
