import { useEffect, useRef } from 'react'
import { addCrewMember, blankHazard, computeFlags, continueReason, removeCrewMember, saveHazard, unmetRequirements } from '../form/logic'
import { crewCopy, formSteps, resolutionStarters, reviewCopy, updateOptions } from '../form/schema'
import { useFormStore } from '../form/store'
import type { Report, UpdateKind, UpdateSession } from '../form/types'
import { BottomActionBar, ChipPicker, ChoiceList, FlagBanner, NumberField, OptionList, QuestionCard, SegmentedAnswer, ToggleTile } from '../ui/components'
import { answerTaskItem, commitUpdate, completeTask, crewChange, flagDiff, needsAcknowledgement, newSession, openTasks, recheckQuestions, resolveHazard, startAreaChange, taskGroupDone, taskGroupItems, unresolvedHazards, updateSummary } from '../form/update'
import { AddPerson, CrewPanel } from './CrewPanel'
import { FlagGroups } from './FlagGroups'
import { HazardRecordScreen } from './HazardRecord'
import { applyStarters, selectedStarters } from './starters'
import './steps.css'

const crewQuestion = formSteps.find((step) => step.id === 'crew')!.questions[0]
const workAreaQuestion = formSteps.find((step) => step.id === 'plan')!.questions.find((question) => question.id === 'work-area')!
const planQuestion = formSteps.find((step) => step.id === 'plan')!.questions.find((question) => question.id === 'plan-of-day')!

/**
 * Update report (section 7, DD-16). One decision per screen, big targets, little typing.
 * Every path edits a draft copy of today's report; only Save update commits it as the next version.
 * The session is stored, so leaving and coming back resumes on the same screen.
 */
export default function UpdateFlow({ onExit, onSaved }: { onExit: () => void; onSaved: (notice: string) => void }) {
  const { today, setToday, update, setUpdate } = useFormStore()
  const root = useRef<HTMLDivElement>(null)
  const session = update ?? newSession(today)
  const { draft } = session
  // Always built from the latest stored session, so two quick taps never overwrite each other.
  const set = (patch: Partial<UpdateSession>) => setUpdate((current) => ({ ...(current ?? newSession(today)), ...patch }))
  const editDraft = (change: (draft: Report) => Report, patch: Partial<UpdateSession> = {}) => setUpdate((current) => { const latest = current ?? newSession(today); return { ...latest, ...patch, draft: change(latest.draft) } })
  const toMenu = () => setUpdate({ ...newSession(today) })
  const leave = () => { setUpdate(null); onExit() }

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[data-screen-heading]')?.focus({ preventScroll: true })
    root.current?.querySelector<HTMLElement>('.steps-scroll')?.scrollTo({ top: 0 })
  }, [session.kind, session.stage, session.index])

  const header = (title: string, sub?: string) => <header><h1 data-screen-heading tabIndex={-1}>{title}</h1>{sub && <p className="ui-help">{sub}</p>}</header>
  const screen = (title: string, sub: string | undefined, content: React.ReactNode, bar: { back: () => void; next: () => void; label?: string; disabled?: boolean; reason?: string }) => (
    <main className="steps ui" ref={root}>
      <div className="steps-scroll">{header(title, sub)}{content}</div>
      <BottomActionBar back="Back" label={bar.label ?? 'Next'} onBack={bar.back} onNext={bar.next} disabled={bar.disabled} reason={bar.reason}/>
    </main>
  )

  // ---- What changed?
  // @screen Update: What changed? | Update | DD-05, DD-16
  if (session.kind === 'menu') {
    const open = unresolvedHazards(today).length > 0
    const tasks = openTasks(today).length > 0
    const options = updateOptions.filter((option) => option.kind !== 'task' || tasks)
    const start = (kind: UpdateKind) => {
      if (kind === 'task') { const list = openTasks(today); return set({ kind, stage: list.length > 1 ? 'pick' : 'group', taskId: list[0]?.id, index: 0, choice: kind }) }
      return set({ kind, stage: kind === 'area' ? 'pick' : kind === 'hazard' ? 'record' : kind === 'resolve' ? 'pick' : 'edit', choice: kind, index: 0, hazard: kind === 'hazard' ? blankHazard('') : undefined })
    }
    return screen('What changed?', 'Update report', (
      <ChoiceList label="What changed?" className="ui-option update-option" value={session.choice} onChange={(choice) => set({ choice: choice as UpdateKind })}
        choices={options.map((option) => { const unavailable = option.kind === 'resolve' && !open; return { value: option.kind, label: option.label, disabled: unavailable, description: unavailable ? 'No open hazards to resolve' : option.description } })}/>
    ), { back: leave, next: () => session.choice && start(session.choice), disabled: !session.choice, reason: 'Choose what changed.' })
  }

  const kind = session.kind
  const stage = session.stage
  const index = session.index ?? 0

  // ---- Save update (every path ends here)
  // @screen Update: Save update (summary, new flags, acknowledgment) | Update | DD-16, DD-18, DD-19
  if (stage === 'save') {
    const final = kind === 'resolve' && session.resolveId ? resolveHazard(draft, session.resolveId, session.note ?? '') : kind === 'task' && session.taskId ? completeTask(draft, session.taskId) : draft
    const summary = updateSummary(kind, today, final, session)
    const diff = flagDiff(computeFlags(today), computeFlags(final))
    const mustAcknowledge = needsAcknowledgement(today, final)
    const back = () => {
      if (kind === 'area') return set({ stage: 'recheck', index: recheckQuestions.length - 1 })
      if (kind === 'hazard') return set({ stage: 'record' })
      if (kind === 'resolve') return set({ stage: 'note' })
      if (kind === 'task') return set({ stage: 'group', index: (draft.pendingTasks.find((task) => task.id === session.taskId)?.groups.length ?? 1) - 1 })
      return set({ stage: 'edit' })
    }
    return screen('Save update', undefined, (
      <>
        <section className="step-card" aria-label="What will be saved">
          <h2 className="ui-label">{summary}</h2>
          <p className="ui-help">This will be saved as Version {today.versions.length + 1}.</p>
        </section>
        {diff.added.length > 0 && (
          <section className="step-card review-unsafe" aria-labelledby="upd-unsafe">
            <h2 className="ui-label" id="upd-unsafe"><span aria-hidden="true">⚠</span> {reviewCopy.unsafeHeading}</h2>
            <FlagGroups flags={diff.added}/>
            {mustAcknowledge && (
              <>
                <div className="step-none"><ToggleTile label={reviewCopy.acknowledge} options={[reviewCopy.acknowledge]} values={session.ack ? [reviewCopy.acknowledge] : []} onChange={(next) => set({ ack: next.length > 0 })}/></div>
                <p className="ui-help">{reviewCopy.acknowledgeNote}</p>
              </>
            )}
          </section>
        )}
        {diff.cleared.length > 0 && <FlagBanner heading="Flags cleared" text={diff.cleared.map((flag) => flag.message).join('. ')}/>}
      </>
    ), {
      back, label: 'Save update', disabled: mustAcknowledge && !session.ack, reason: 'Your agreement about the new immediate danger is needed.',
      next: () => { setToday(() => commitUpdate(today, final, summary, mustAcknowledge && !!session.ack)); setUpdate(null); onSaved('Update saved') },
    })
  }

  // ---- Work area changed
  // @screen Update: new work area | Update | DD-05, DD-16
  // @screen Update: quick re-check (one question per screen) | Update | DD-04, DD-05, DD-16, DD-19
  if (kind === 'area' && stage === 'pick') {
    const current = String(today.answers['work-area'] ?? '')
    return screen('New work area', 'Where are you working now?', <OptionList label="New work area" options={workAreaQuestion.options ?? []} value={session.area} onChange={(area) => set({ area })}/>, {
      back: toMenu, disabled: !session.area || session.area === current, reason: session.area === current ? 'Choose a different area.' : 'Choose the new area.',
      next: () => editDraft((current) => startAreaChange(current, session.area!), { stage: 'recheck', index: 0 }),
    })
  }
  if (kind === 'area' && stage === 'recheck') {
    const item = recheckQuestions[index]
    const value = draft.answers[item.question.id]
    const matches = !!item.question.hazardWhen && value === item.question.hazardWhen
    return screen(item.question.label, `${item.area.title} · Question ${index + 1} of ${recheckQuestions.length}`, (
      <>
        <SegmentedAnswer label={item.question.label} value={typeof value === 'string' ? value as 'yes' | 'no' | 'na' : 'unanswered'} onChange={(next) => editDraft((current) => ({ ...current, answers: { ...current.answers, [item.question.id]: next } }))}/>
        {matches && <FlagBanner heading="Flagged for review" text={item.question.label}/>}
      </>
    ), {
      back: () => index > 0 ? set({ index: index - 1 }) : set({ stage: 'pick' }), disabled: typeof value !== 'string' || value === 'unanswered', reason: 'Answer this question to continue.',
      next: () => index + 1 < recheckQuestions.length ? set({ index: index + 1 }) : set({ stage: 'save' }),
    })
  }

  // ---- Found a new hazard
  // @screen Update: new hazard (hazard record) | Update | DD-13, DD-16
  if (kind === 'hazard') {
    const hazard = session.hazard ?? blankHazard('')
    return (
      <main className="steps ui" ref={root}>
        <HazardRecordScreen draft={hazard} isNew saveLabel="Next" onDraft={(next) => set({ hazard: next })} onCancel={toMenu} onSaved={() => undefined}
          commit={(saved) => editDraft((current) => saveHazard(current, saved), { hazard: saved, stage: 'save' })}/>
      </main>
    )
  }

  // ---- A hazard was resolved
  // @screen Update: which hazard was resolved | Update | DD-05, DD-16
  // @screen Update: resolution note | Update | DD-05, DD-12, DD-16
  if (kind === 'resolve' && stage === 'pick') {
    const hazards = unresolvedHazards(draft)
    return screen('Which hazard was resolved?', undefined, (
      <ChoiceList label="Which hazard was resolved?" className="ui-option update-option" value={session.resolveId} onChange={(resolveId) => set({ resolveId })} choices={hazards.map((hazard) => ({ value: hazard.id, label: hazard.category, description: hazard.whatWhere }))}/>
    ), { back: toMenu, disabled: !session.resolveId, reason: 'Choose the hazard.', next: () => set({ stage: 'note' }) })
  }
  if (kind === 'resolve' && stage === 'note') {
    const note = session.note ?? ''
    return screen('How was it resolved?', 'Tap an example or type a short note.', (
      <ChipPicker multiline label="Resolution note" chipsLabel="Resolution examples" options={resolutionStarters} values={selectedStarters(resolutionStarters, note)} onChange={(next) => set({ note: applyStarters(resolutionStarters, note, next) })} text={note} onTextChange={(text) => set({ note: text })}/>
    ), { back: () => set({ stage: 'pick' }), disabled: note.trim().length < 3, reason: 'Add a resolution note.', next: () => set({ stage: 'save' }) })
  }

  // ---- Crew changed
  // @screen Update: crew changed (and add person) | Update | DD-05, DD-11, DD-16
  if (kind === 'crew' && stage === 'add') {
    return (
      <main className="steps ui" ref={root}>
        <AddPerson plain report={draft} onAdd={(person) => editDraft((current) => addCrewMember(current, person), { stage: 'edit' })} onBack={() => set({ stage: 'edit' })}/>
      </main>
    )
  }
  if (kind === 'crew') {
    const change = crewChange(today.crew, draft.crew)
    const unchanged = !change.added.length && !change.removed.length
    return screen('Crew changed', 'Remove people who left, or add people who joined.', (
      <CrewPanel question={crewQuestion} report={draft} actions={{ confirmSame: () => undefined, edit: () => undefined, remove: (person) => editDraft((current) => removeCrewMember(current, person.id)), add: () => set({ stage: 'add' }) }}/>
    ), {
      back: toMenu, disabled: unchanged || draft.crew.length === 0, reason: draft.crew.length === 0 ? `${crewCopy.add}: at least one person is needed.` : 'Make a change to continue.', next: () => set({ stage: 'save' }),
    })
  }

  // ---- Plan changed
  // @screen Update: plan changed | Update | DD-05, DD-10, DD-12, DD-16
  if (kind === 'plan') {
    const text = String(draft.answers['plan-of-day'] ?? '')
    const unmet = unmetRequirements({ ...draft, answers: { ...draft.answers, 'plan-of-day': text } }, 'plan').filter((item) => item.startsWith('Plan of the day'))
    const unchanged = text.trim() === String(today.answers['plan-of-day'] ?? '').trim()
    return screen('Plan changed', undefined, (
      <ChipPicker multiline label={planQuestion.label} helper={planQuestion.infoText} chipsLabel="Plan examples" options={planQuestion.starters ?? []} values={selectedStarters(planQuestion.starters ?? [], text)} onChange={(next) => editDraft((current) => ({ ...current, answers: { ...current.answers, 'plan-of-day': applyStarters(planQuestion.starters ?? [], text, next) } }))} text={text} onTextChange={(value) => editDraft((current) => ({ ...current, answers: { ...current.answers, 'plan-of-day': value } }))}/>
    ), { back: toMenu, disabled: unmet.length > 0 || unchanged, reason: unmet.length ? continueReason(unmet) : 'Change the plan to continue.', next: () => set({ stage: 'save' }) })
  }

  // ---- Complete pending task
  // @screen Update: pending task (arc flash pre-entry, four parts) | Update | DD-05, DD-16, DD-19
  if (kind === 'task' && stage === 'pick') {
    const tasks = openTasks(draft)
    return screen('Which task?', undefined, (
      <ChoiceList label="Which task?" className="ui-option update-option" value={session.taskId} onChange={(taskId) => set({ taskId })} choices={tasks.map((task) => ({ value: task.id, label: task.title }))}/>
    ), { back: toMenu, disabled: !session.taskId, reason: 'Choose the task.', next: () => set({ stage: 'group', index: 0 }) })
  }
  if (kind === 'task') {
    const task = draft.pendingTasks.find((item) => item.id === session.taskId)
    if (!task) return screen('Nothing to complete', undefined, <p className="ui-help">There is no open task.</p>, { back: toMenu, next: toMenu, disabled: true, reason: 'No open task.' })
    const items = taskGroupItems(task, index)
    const lastGroup = index === task.groups.length - 1
    return screen(task.groups[index].label, `${task.title} · Part ${index + 1} of ${task.groups.length}`, (
      <>
        {items.map((item) => {
          const value = task.answers?.[item.key] ?? ''
          return item.unit
            ? <section key={item.key} className="ui-question"><NumberField label={item.label} unit={item.unit} value={value} onChange={(next) => editDraft((current) => answerTaskItem(current, task.id, item.key, next))}/></section>
            : (
              <QuestionCard key={item.key} label={item.label}>
                <SegmentedAnswer label={item.label} value={value === 'yes' || value === 'no' || value === 'na' ? value : 'unanswered'} onChange={(next) => editDraft((current) => answerTaskItem(current, task.id, item.key, next))}/>
                {value === 'no' && <FlagBanner heading="Flagged for review" text={item.label}/>}
              </QuestionCard>
            )
        })}
      </>
    ), {
      back: () => index > 0 ? set({ index: index - 1 }) : openTasks(today).length > 1 ? set({ stage: 'pick' }) : toMenu(),
      disabled: !taskGroupDone(task, index), reason: 'Answer every item to continue.',
      next: () => lastGroup ? set({ stage: 'save' }) : set({ index: index + 1 }),
    })
  }

  return screen('Update report', undefined, <p className="ui-help">Nothing to do here.</p>, { back: toMenu, next: toMenu, disabled: true, reason: '' })
}
