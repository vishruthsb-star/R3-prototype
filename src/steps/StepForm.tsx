import { useState } from 'react'
import { projects } from '../form/mockData'
import { computeFlags, hasDetailEdits, requiredState } from '../form/logic'
import { NONE_SELECTED, projectDetailFields, type FormStep, type Question } from '../form/schema'
import type { Answer, Flag, Report } from '../form/types'
import { ActionButton, Card, ChipPicker, FlagBanner, OptionList, QuestionCard, RequiredLegend, SegmentedAnswer, TextField, ToggleTile } from '../ui/components'
import { CrewPanel, type CrewActions } from './CrewPanel'
import { applyStarters, selectedStarters } from './starters'

type YesNo = 'yes' | 'no' | 'na' | 'unanswered'

interface StepFormProps {
  step: FormStep
  report: Report
  siteOptions: string[]
  onAnswer: (id: string, value: Answer) => void
  crew: CrewActions
}

/**
 * Project details, editable. Each field is prefilled from the chosen project and any edit is kept in today's report only
 * (answers "detail-<field>"), never in the project. The emergency contact is not repeated here; it is on Home.
 */
function ProjectDetails({ projectName, report, onAnswer }: { projectName: string; report: Report; onAnswer: (id: string, value: Answer) => void }) {
  const project = projects.find((item) => item.name === projectName)
  if (!project) return null
  return (
    <Card label="Project details">
      <h2 className="ui-label">Project details</h2>
      <div className="step-fields">
        {projectDetailFields.filter((field) => !field.call).map((field) => {
          const edited = report.answers[`detail-${field.key}`]
          return <TextField key={`${project.id}-${field.key}`} label={field.label} value={typeof edited === 'string' ? edited : project[field.key]} onChange={(next) => onAnswer(`detail-${field.key}`, next)}/>
        })}
      </div>
    </Card>
  )
}

function FlagsFor({ flags, questionId }: { flags: Flag[]; questionId: string }) {
  return <>{flags.filter((flag) => flag.questionId === questionId).map((flag) => <FlagBanner key={flag.id} heading="Flagged for review" text={flag.message}/>)}</>
}

export function Field({ question, report, siteOptions, onAnswer }: { question: Question } & Pick<StepFormProps, 'report' | 'siteOptions' | 'onAnswer'>) {
  const value = report.answers[question.id]
  const { required, missing } = requiredState(question, report)

  if (question.answerType === 'yesNo' || question.answerType === 'yesNoNa') {
    return <SegmentedAnswer label={question.label} hideNa={question.answerType === 'yesNo'} required={required} value={typeof value === 'string' ? value as YesNo : 'unanswered'} onChange={(next) => onAnswer(question.id, next)}/>
  }

  if (question.answerType === 'option') {
    const options = question.optionsFrom === 'profileSites' ? siteOptions : question.options ?? []
    return <OptionList label={question.label} required={required} options={options} value={typeof value === 'string' ? value : undefined} onChange={(next) => onAnswer(question.id, next)}/>
  }

  if (question.answerType === 'multiSelect') {
    const chosen = Array.isArray(value) ? value : []
    const hidden = question.excludesSelectedFrom ? report.answers[question.excludesSelectedFrom] : undefined
    const options = (question.options ?? []).filter((option) => !(Array.isArray(hidden) && hidden.includes(option)))
    return (
      <>
        {options.length
          ? <ToggleTile label={question.label} required={required} options={options} values={chosen} onChange={(next) => onAnswer(question.id, next)}/>
          : <p className="ui-help">You marked every item above as something you have.</p>}
        {question.noneLabel && (
          <div className="step-none">
            <ToggleTile label={question.noneLabel} options={[question.noneLabel]} values={value === NONE_SELECTED ? [question.noneLabel] : []} onChange={(next) => onAnswer(question.id, next.length ? NONE_SELECTED : [])}/>
          </div>
        )}
      </>
    )
  }

  if (question.answerType === 'text') {
    const text = typeof value === 'string' ? value : ''
    const helper = [question.required ? undefined : 'Optional', question.infoText].filter(Boolean).join('. ') || undefined
    if (question.starters) {
      return <ChipPicker multiline required={required} missing={missing} label={question.label} helper={helper} chipsLabel={`${question.label} examples`} options={question.starters} values={selectedStarters(question.starters, text)} onChange={(next) => onAnswer(question.id, applyStarters(question.starters!, text, next))} text={text} onTextChange={(next) => onAnswer(question.id, next)}/>
    }
    return <TextField label={question.label} required={required} missing={missing} helper={helper} value={text} onChange={(next) => onAnswer(question.id, next)}/>
  }

  return null
}

/** Renders one daily step straight from its schema entry. Nothing here knows a question's wording or options. */
export function StepForm({ step, report, siteOptions, onAnswer, crew }: StepFormProps) {
  const flags = computeFlags(report).filter((flag) => flag.sectionId === step.id)
  const [pendingProject, setPendingProject] = useState<string | null>(null)
  const anyRequired = step.questions.some((question) => question.required)
  // Choosing another project reloads its details; if the user edited the current ones, ask before replacing them.
  const answer = (id: string, value: Answer) => {
    if (id === 'project' && typeof value === 'string' && value !== report.answers.project && hasDetailEdits(report)) return setPendingProject(value)
    onAnswer(id, value)
  }
  return (
    <>
      {anyRequired && <RequiredLegend/>}
      {step.questions.map((question) => {
        if (question.answerType === 'crewPicker') return <CrewPanel key={question.id} question={question} report={report} actions={crew}/>
        // Text fields carry their own visible label; every other control gets the question as its heading.
        const body = <Field question={question} report={report} siteOptions={siteOptions} onAnswer={answer}/>
        const { required, missing } = requiredState(question, report)
        return (
          <div key={question.id}>
            {question.answerType === 'text' ? <Card>{body}</Card> : <QuestionCard label={question.label} required={required} missing={missing}>{body}</QuestionCard>}
            {question.id === 'project' && pendingProject && (
              <Card role="alertdialog" labelledBy="replace-edits-title">
                <h2 className="ui-label" id="replace-edits-title">Replace your edits with this project’s details?</h2>
                <div className="crew-actions">
                  <ActionButton primary onClick={() => { onAnswer('project', pendingProject); setPendingProject(null) }}>Replace my edits</ActionButton>
                  <ActionButton onClick={() => setPendingProject(null)}>Keep my edits</ActionButton>
                </div>
              </Card>
            )}
            <FlagsFor flags={flags} questionId={question.id}/>
            {question.followedBy === 'projectDetails' && typeof report.answers[question.id] === 'string' && <ProjectDetails projectName={report.answers[question.id] as string} report={report} onAnswer={onAnswer}/>}
          </div>
        )
      })}
    </>
  )
}
