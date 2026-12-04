import { projects } from '../form/mockData'
import { computeFlags, telHref } from '../form/logic'
import { NONE_SELECTED, projectDetailFields, type FormStep, type Question } from '../form/schema'
import type { Answer, Flag, Report } from '../form/types'
import { ChipPicker, FlagBanner, OptionList, QuestionCard, SegmentedAnswer, TextField, ToggleTile } from '../ui/components'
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

/** Read-only card filled from the chosen project (section 1). The emergency contact is a tap-to-call link. */
function ProjectDetails({ projectName }: { projectName: string }) {
  const project = projects.find((item) => item.name === projectName)
  if (!project) return null
  return (
    <section className="step-card" aria-label="Project details">
      <h2 className="ui-label">Project details</h2>
      <dl className="step-details">
        {projectDetailFields.map((field) => {
          const value = project[field.key]
          const href = field.call ? telHref(value) : undefined
          return (
            <div key={field.key}>
              <dt>{field.label}</dt>
              <dd>
                {value}
                {href && <a className="ui-button ui-primary step-call" href={href}>Call {value}</a>}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}

function FlagsFor({ flags, questionId }: { flags: Flag[]; questionId: string }) {
  return <>{flags.filter((flag) => flag.questionId === questionId).map((flag) => <FlagBanner key={flag.id} heading="Flagged for review" text={flag.message}/>)}</>
}

export function Field({ question, report, siteOptions, onAnswer }: { question: Question } & Pick<StepFormProps, 'report' | 'siteOptions' | 'onAnswer'>) {
  const value = report.answers[question.id]

  if (question.answerType === 'yesNo' || question.answerType === 'yesNoNa') {
    return <SegmentedAnswer label={question.label} hideNa={question.answerType === 'yesNo'} value={typeof value === 'string' ? value as YesNo : 'unanswered'} onChange={(next) => onAnswer(question.id, next)}/>
  }

  if (question.answerType === 'option') {
    const options = question.optionsFrom === 'profileSites' ? siteOptions : question.options ?? []
    return <OptionList label={question.label} options={options} value={typeof value === 'string' ? value : undefined} onChange={(next) => onAnswer(question.id, next)}/>
  }

  if (question.answerType === 'multiSelect') {
    const chosen = Array.isArray(value) ? value : []
    const hidden = question.excludesSelectedFrom ? report.answers[question.excludesSelectedFrom] : undefined
    const options = (question.options ?? []).filter((option) => !(Array.isArray(hidden) && hidden.includes(option)))
    return (
      <>
        {options.length
          ? <ToggleTile label={question.label} options={options} values={chosen} onChange={(next) => onAnswer(question.id, next)}/>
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
      return <ChipPicker multiline label={question.label} helper={helper} chipsLabel={`${question.label} examples`} options={question.starters} values={selectedStarters(question.starters, text)} onChange={(next) => onAnswer(question.id, applyStarters(question.starters!, text, next))} text={text} onTextChange={(next) => onAnswer(question.id, next)}/>
    }
    return <TextField label={question.label} helper={helper} value={text} onChange={(next) => onAnswer(question.id, next)}/>
  }

  return null
}

/** Renders one daily step straight from its schema entry. Nothing here knows a question's wording or options. */
export function StepForm({ step, report, siteOptions, onAnswer, crew }: StepFormProps) {
  const flags = computeFlags(report).filter((flag) => flag.sectionId === step.id)
  return (
    <>
      {step.questions.map((question) => {
        if (question.answerType === 'crewPicker') return <CrewPanel key={question.id} question={question} report={report} actions={crew}/>
        // Text fields carry their own visible label; every other control gets the question as its heading.
        const body = <Field question={question} report={report} siteOptions={siteOptions} onAnswer={onAnswer}/>
        return (
          <div key={question.id}>
            {question.answerType === 'text' ? <section className="ui-question">{body}</section> : <QuestionCard label={question.label}>{body}</QuestionCard>}
            <FlagsFor flags={flags} questionId={question.id}/>
            {question.followedBy === 'projectDetails' && typeof report.answers[question.id] === 'string' && <ProjectDetails projectName={report.answers[question.id] as string}/>}
          </div>
        )
      })}
    </>
  )
}
