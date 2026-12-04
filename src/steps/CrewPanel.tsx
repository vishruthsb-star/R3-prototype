import { useState } from 'react'
import { employeeDirectory, lastCrew } from '../form/mockData'
import { crewCopy, outsidePersonFields, reportStepTitles, type Question } from '../form/schema'
import { answered as isAnswered } from '../form/logic'
import type { CrewMember, Report } from '../form/types'
import { ActionButton, BottomActionBar, Card, MissingNote, RequiredLegend, RequiredMark, StepHeader, TextField } from '../ui/components'

export interface CrewActions {
  confirmSame: () => void
  edit: () => void
  remove: (person: CrewMember) => void
  add: () => void
}

const describe = (person: CrewMember) => [person.company, person.role].filter(Boolean).join(' · ')

function PersonLine({ person }: { person: CrewMember }) {
  return <div className="crew-person"><strong>{person.name}</strong><span>{describe(person)}</span></div>
}

/** Section 2. The last crew is suggested; the list below is what actually goes in the report. No checkboxes (DD-11). */
export function CrewPanel({ question, report, actions }: { question: Question; report: Report; actions: CrewActions }) {
  const answered = report.answers[question.id] === 'yes' || report.answers[question.id] === 'no'
  // Required group (DD-17): until the crew is confirmed the first card is the missing answer, afterwards the list needs one person.
  const needsConfirm = !isAnswered(report.answers[question.id])
  const needsPeople = !needsConfirm && report.crew.length === 0
  return (
    <>
      {!answered && (
        <Card labelledBy="same-crew-heading" data-required-missing={needsConfirm || undefined}>
          <h2 className="ui-label" id="same-crew-heading">{question.label}<RequiredMark/></h2>
          <MissingNote show={needsConfirm}/>
          <ul className="crew-list" aria-label="Your last report's crew">
            {lastCrew.map((person) => <li key={person.id}><PersonLine person={person}/></li>)}
          </ul>
          <div className="crew-actions">
            <ActionButton primary onClick={actions.confirmSame}>{crewCopy.confirmYes}</ActionButton>
            <ActionButton onClick={actions.edit}>{crewCopy.edit}</ActionButton>
          </div>
        </Card>
      )}
      {(answered || report.crew.length > 0) && (
        <Card labelledBy="crew-list-heading" data-required-missing={needsPeople || undefined}>
          <h2 className="ui-label" id="crew-list-heading">People on your report ({report.crew.length})<RequiredMark/></h2>
          <MissingNote show={needsPeople}/>
          {report.answers[question.id] === 'yes' && <p className="ui-help">Same crew as your last report.</p>}
          {report.crew.length === 0 && <p className="ui-help">No one is on your report yet.</p>}
          <ul className="crew-list">
            {report.crew.map((person) => (
              <li key={person.id}>
                <PersonLine person={person}/>
                <ActionButton className="crew-remove" aria-label={`${crewCopy.remove} ${person.name}`} onClick={() => actions.remove(person)}>{crewCopy.remove}</ActionButton>
              </li>
            ))}
          </ul>
          <ActionButton className="crew-add" onClick={actions.add}>{crewCopy.add}</ActionButton>
        </Card>
      )}
    </>
  )
}

// @screen Add person (DLB directory and someone outside DLB) | Step 2 | DD-05, DD-11, DD-17, DD-18
/** The Add person screen: search the DLB directory, or add someone outside DLB. */
export function AddPerson({ report, onAdd, onBack, plain = false }: { report: Report; onAdd: (person: CrewMember) => void; onBack: () => void; /** Update report: a plain heading instead of the step header. */ plain?: boolean }) {
  const [query, setQuery] = useState('')
  const [outside, setOutside] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const matches = employeeDirectory.filter((person) => `${person.name} ${person.role} ${person.company}`.toLowerCase().includes(query.trim().toLowerCase()))
  const nameMissing = !(draft.name ?? '').trim()

  if (outside) {
    return (
      <>
        <div className="steps-scroll">
          {plain ? <header><h1 data-screen-heading tabIndex={-1}>{crewCopy.outside}</h1></header> : <StepHeader title={crewCopy.outside} step={2} next={reportStepTitles[2]}/>}
          <RequiredLegend/>
          {outsidePersonFields.map((field) => (
            <Card key={field.id}>
              <TextField label={field.label} type={field.id === 'email' ? 'email' : 'text'} autoComplete={field.id === 'email' ? 'email' : 'off'} required={'required' in field} helper={'required' in field ? undefined : 'Optional'} value={draft[field.id] ?? ''} onChange={(value) => setDraft((current) => ({ ...current, [field.id]: value }))}/>
            </Card>
          ))}
        </div>
        <BottomActionBar back="Back" label={crewCopy.add} onBack={() => setOutside(false)} disabled={nameMissing} reason="Enter a name to add this person."
          onNext={() => onAdd({ id: crypto.randomUUID(), name: draft.name.trim(), company: (draft.company ?? '').trim(), email: (draft.email ?? '').trim() || undefined, role: (draft.role ?? '').trim() })}/>
      </>
    )
  }

  return (
    <>
      <div className="steps-scroll">
        {plain ? <header><h1 data-screen-heading tabIndex={-1}>{crewCopy.directoryHeading}</h1></header> : <StepHeader title={crewCopy.directoryHeading} step={2} next={reportStepTitles[2]}/>}
        <Card>
          <TextField label={crewCopy.search} value={query} onChange={setQuery}/>
        </Card>
        <ul className="crew-list crew-directory" aria-label="DLB employees">
          {matches.map((person) => {
            const already = report.crew.some((member) => member.id === person.id)
            return (
              <li key={person.id}>
                <Card tappable className="crew-pick" disabled={already} onClick={() => onAdd(person)}>
                  <PersonLine person={person}/>
                  {already && <em>Already in your report</em>}
                </Card>
              </li>
            )
          })}
        </ul>
        {!matches.length && <p className="ui-help" role="status">No DLB employees match “{query.trim()}”. Use “{crewCopy.outside}” below.</p>}
      </div>
      <BottomActionBar back="Back" label={crewCopy.outside} onBack={onBack} onNext={() => setOutside(true)}/>
    </>
  )
}
