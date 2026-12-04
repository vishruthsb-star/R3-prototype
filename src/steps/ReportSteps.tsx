import { useEffect, useRef, useState } from 'react'
import { addCrewMember, applyAnswer, confirmSameCrew, continueReason, editCrew, firstIncompleteFormStep, removeCrewMember, unmetRequirements } from '../form/logic'
import { lastCrew } from '../form/mockData'
import { crewCopy, formSteps, reportStepTitles } from '../form/schema'
import { useFormStore } from '../form/store'
import type { Answer, CrewMember } from '../form/types'
import { BottomActionBar, StepHeader, Toast } from '../ui/components'
import { AddPerson } from './CrewPanel'
import { StepForm } from './StepForm'
import WalkArea from './WalkArea'
import './steps.css'

const NOTICE_MS = 4000

/**
 * Daily report steps 1-4, drawn from the schema. Every answer is written to the store (and so to localStorage)
 * the moment it changes. The current screen is stored too, so leaving and coming back resumes in place (DD-23).
 */
export default function ReportSteps({ onExit }: { onExit: () => void }) {
  const { today, setToday, profile, resume, setResume } = useFormStore()
  const [notice, setNotice] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const view = resume ?? { screen: 'step' as const, step: firstIncompleteFormStep(today) }
  const index = Math.min(Math.max(view.step, 0), formSteps.length + 1)
  const screen = index === 1 || index === formSteps.length ? view.screen : 'step'

  const go = (step: number) => { setNotice(null); setResume({ screen: 'step', step }) }
  const announce = (text: string) => setNotice(text)

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[data-screen-heading]')?.focus({ preventScroll: true })
    root.current?.querySelector<HTMLElement>('.steps-scroll')?.scrollTo({ top: 0 })
  }, [index, screen])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [notice])

  const answer = (id: string, value: Answer) => setToday((report) => applyAnswer(report, id, value))
  const addPerson = (person: CrewMember) => { setToday((report) => addCrewMember(report, person)); announce(crewCopy.added); setResume({ screen: 'step', step: 1 }) }

  const crew = {
    confirmSame: () => { setToday((report) => confirmSameCrew(report, lastCrew)); announce(crewCopy.added) },
    edit: () => setToday((report) => editCrew(report, lastCrew)),
    remove: (person: CrewMember) => { setToday((report) => removeCrewMember(report, person.id)); announce(crewCopy.removed) },
    add: () => { setNotice(null); setResume({ screen: 'add-person', step: 1 }) },
  }

  let body
  if (screen === 'add-person') {
    body = <AddPerson report={today} onAdd={addPerson} onBack={() => go(1)}/>
  } else if (index === formSteps.length) {
    body = <WalkArea onBack={() => go(formSteps.length - 1)} onReview={() => go(formSteps.length + 1)}/>
  } else if (index > formSteps.length) {
    // Review and submit is built in a later volume. Everything entered so far stays saved.
    body = (
      <>
        <div className="steps-scroll">
          <StepHeader title={reportStepTitles[index]} step={index + 1} next="Submitted"/>
          <p className="ui-help">This step is built in the next volume. Your answers so far are saved.</p>
        </div>
        <BottomActionBar back="Back" label="Submit" onBack={() => go(formSteps.length)} onNext={() => undefined} disabled reason="Review and submit is not available yet."/>
      </>
    )
  } else {
    const step = formSteps[index]
    const unmet = unmetRequirements(today, step.id)
    body = (
      <>
        <div className="steps-scroll">
          <StepHeader title={step.label} step={index + 1} next={reportStepTitles[index + 1]}/>
          <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
          <StepForm step={step} report={today} siteOptions={profile.defaultSites} onAnswer={answer} crew={crew}/>
        </div>
        <BottomActionBar back="Back" label="Continue" onBack={() => index === 0 ? onExit() : go(index - 1)} onNext={() => go(index + 1)} disabled={unmet.length > 0} reason={continueReason(unmet)}/>
      </>
    )
  }

  return <div className="steps ui" ref={root}>{body}</div>
}
