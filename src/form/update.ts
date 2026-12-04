import { computeFlags, createVersion } from './logic'
import { walkAreas } from './schema'
import type { CrewMember, Flag, HazardRecord, PendingTask, Report, UpdateKind, UpdateSession } from './types'

/** Update report (section 7, DD-16). Everything here works on a draft copy; commitUpdate is the only thing that changes today's report. */
export const newSession = (today: Report): UpdateSession => ({ kind: 'menu', stage: 'menu', draft: structuredClone(today) })

export const unresolvedHazards = (report: Report) => report.hazards.filter((hazard) => !hazard.resolved)
export const openTasks = (report: Report) => report.pendingTasks.filter((task) => !task.complete)

/** The quick re-check after a work-area change: Access and walkways, then Lighting, air and noise. */
export const recheckQuestions = walkAreas.filter((area) => !area.screening).flatMap((area) => area.questions.map((question) => ({ question, area })))

/** Choosing a new area clears the re-check answers so they are asked fresh for the new area (DD-04). */
export const startAreaChange = (draft: Report, area: string): Report => {
  const answers: Report['answers'] = { ...draft.answers, 'work-area': area }
  for (const item of recheckQuestions) delete answers[item.question.id]
  return { ...draft, answers }
}

export const resolveHazard = (draft: Report, hazardId: string, note: string, now = new Date()): Report => ({
  ...draft, hazards: draft.hazards.map((hazard): HazardRecord => hazard.id === hazardId ? { ...hazard, resolved: true, resolutionNote: note.trim(), resolvedAt: now.toISOString() } : hazard),
})

export const crewChange = (before: CrewMember[], after: CrewMember[]) => ({
  added: after.filter((person) => !before.some((other) => other.id === person.id)).map((person) => person.name),
  removed: before.filter((person) => !after.some((other) => other.id === person.id)).map((person) => person.name),
})

// ---- Pending tasks (the arc flash pre-entry authorization) ----
export interface TaskItem { key: string; label: string; unit?: string }
/** Items written "(number, V)" or "(min cal rating, number)" are typed numbers; everything else is Yes / No / N/A. */
export const parseTaskItem = (item: string, key: string): TaskItem => {
  const unit = /\(number, ([^)]+)\)$/.exec(item)
  if (unit) return { key, label: item.replace(unit[0], '').trim(), unit: unit[1] }
  if (item.endsWith('(min cal rating, number)')) return { key, label: 'Arc-rated clothing, minimum cal rating', unit: 'cal/cm²' }
  return { key, label: item }
}
export const taskGroupItems = (task: PendingTask, group: number): TaskItem[] => (task.groups[group]?.items ?? []).map((item, index) => parseTaskItem(item, `${group}-${index}`))
export const answerTaskItem = (draft: Report, taskId: string, key: string, value: string): Report => ({
  ...draft, pendingTasks: draft.pendingTasks.map((task) => task.id === taskId ? { ...task, answers: { ...task.answers, [key]: value } } : task),
})
export const taskGroupDone = (task: PendingTask, group: number) => taskGroupItems(task, group).every((item) => { const value = (task.answers?.[item.key] ?? '').trim(); return item.unit ? value !== '' && Number.isFinite(Number(value)) : value !== '' })
export const taskAnswered = (task: PendingTask) => task.groups.every((_, group) => taskGroupDone(task, group))
export const completeTask = (draft: Report, taskId: string, now = new Date()): Report => ({
  ...draft, pendingTasks: draft.pendingTasks.map((task) => task.id === taskId ? { ...task, complete: true, completedAt: now.toISOString() } : task),
})

// ---- Flags and saving ----
export const flagDiff = (before: Flag[], after: Flag[]) => ({
  added: after.filter((flag) => !before.some((other) => other.id === flag.id)),
  cleared: before.filter((flag) => !after.some((other) => other.id === flag.id)),
})
/** A new Immediate danger shows the acknowledgment again before the update is saved (DD-19). */
export const needsAcknowledgement = (today: Report, draft: Report) => flagDiff(computeFlags(today), computeFlags(draft)).added.some((flag) => flag.kind === 'immediate_danger')

const CHANGED: Record<UpdateKind, string> = { area: 'Work area changed', hazard: 'New hazard', resolve: 'Hazard resolved', crew: 'Crew changed', plan: 'Plan changed', task: 'Task completed' }
/** The auto summary shown on the timeline, e.g. "New hazard: Open floor tile". */
export const updateSummary = (kind: UpdateKind, today: Report, draft: Report, session: Pick<UpdateSession, 'area' | 'hazard' | 'resolveId' | 'taskId'>): string => {
  if (kind === 'area') return `${CHANGED.area}: ${session.area ?? String(draft.answers['work-area'] ?? '')}`
  if (kind === 'hazard') return `${CHANGED.hazard}: ${session.hazard?.whatWhere ?? ''}`
  if (kind === 'resolve') return `${CHANGED.resolve}: ${draft.hazards.find((hazard) => hazard.id === session.resolveId)?.whatWhere ?? ''}`
  if (kind === 'task') return `${CHANGED.task}: ${draft.pendingTasks.find((task) => task.id === session.taskId)?.title ?? ''}`
  if (kind === 'crew') {
    const change = crewChange(today.crew, draft.crew)
    return `${CHANGED.crew}: ${[change.added.length ? `added ${change.added.join(', ')}` : '', change.removed.length ? `removed ${change.removed.join(', ')}` : ''].filter(Boolean).join(', ')}`
  }
  return CHANGED.plan
}

/** Saves the draft as the next version. Returns the new report; `today` is left untouched. */
export const commitUpdate = (today: Report, draft: Report, summary: string, acknowledged: boolean, now = new Date()): Report => {
  const diff = flagDiff(computeFlags(today), computeFlags(draft))
  const changes = [summary, ...diff.added.map((flag) => `New flag: ${flag.message}`), ...diff.cleared.map((flag) => `Flag cleared: ${flag.message}`)]
  const next: Report = { ...draft, versions: today.versions, flagAcknowledgement: acknowledged ? 'yes' : draft.flagAcknowledgement }
  return { ...next, versions: [...today.versions, { ...createVersion(next, summary), changes, timestamp: now.toISOString() }] }
}
