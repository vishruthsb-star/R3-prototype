import { useState } from 'react'
import { employeeDirectory, lastCrew } from '../form/mockData'
import { crewCopy, outsidePersonFields, reportStepTitles, type Question } from '../form/schema'
import type { CrewMember, Report } from '../form/types'
import { BottomActionBar, StepHeader, TextField } from '../ui/components'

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
  return (
    <>
      {!answered && (
        <section className="step-card" aria-labelledby="same-crew-heading">
          <h2 className="ui-label" id="same-crew-heading">{question.label}</h2>
          <ul className="crew-list" aria-label="Your last report's crew">
            {lastCrew.map((person) => <li key={person.id}><PersonLine person={person}/></li>)}
          </ul>
          <div className="crew-actions">
            <button className="ui-button ui-primary" onClick={actions.confirmSame}>{crewCopy.confirmYes}</button>
            <button className="ui-button" onClick={actions.edit}>{crewCopy.edit}</button>
          </div>
        </section>
      )}
      {(answered || report.crew.length > 0) && (
        <section className="step-card" aria-labelledby="crew-list-heading">
          <h2 className="ui-label" id="crew-list-heading">People on your report ({report.crew.length})</h2>
          {report.answers[question.id] === 'yes' && <p className="ui-help">Same crew as your last report.</p>}
          {report.crew.length === 0 && <p className="ui-help">No one is on your report yet.</p>}
          <ul className="crew-list">
            {report.crew.map((person) => (
              <li key={person.id}>
                <PersonLine person={person}/>
                <button className="ui-button crew-remove" aria-label={`${crewCopy.remove} ${person.name}`} onClick={() => actions.remove(person)}>{crewCopy.remove}</button>
              </li>
            ))}
          </ul>
          <button className="ui-button crew-add" onClick={actions.add}>{crewCopy.add}</button>
        </section>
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
          {outsidePersonFields.map((field) => (
            <section className="ui-question" key={field.id}>
              <TextField label={field.label} type={field.id === 'email' ? 'email' : 'text'} autoComplete={field.id === 'email' ? 'email' : 'off'} helper={'required' in field ? undefined : 'Optional'} value={draft[field.id] ?? ''} onChange={(value) => setDraft((current) => ({ ...current, [field.id]: value }))}/>
            </section>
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
        <section className="ui-question">
          <TextField label={crewCopy.search} value={query} onChange={setQuery}/>
        </section>
        <ul className="crew-list crew-directory" aria-label="DLB employees">
          {matches.map((person) => {
            const already = report.crew.some((member) => member.id === person.id)
            return (
              <li key={person.id}>
                <button className="ui-button crew-pick" disabled={already} onClick={() => onAdd(person)}>
                  <PersonLine person={person}/>
                  {already && <em>Already in your report</em>}
                </button>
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
