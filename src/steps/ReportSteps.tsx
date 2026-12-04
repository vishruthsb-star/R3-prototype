import { useEffect, useRef, useState } from 'react'
import { addCrewMember, applyAnswer, confirmSameCrew, continueReason, editCrew, firstIncompleteFormStep, removeCrewMember, unmetRequirements } from '../form/logic'
import { lastCrew } from '../form/mockData'
import { crewCopy, formSteps, reportStepTitles, walkAreas } from '../form/schema'
import { useFormStore } from '../form/store'
import type { Answer, CrewMember } from '../form/types'
import { BottomActionBar, StepHeader, Toast } from '../ui/components'
import { AddPerson } from './CrewPanel'
import Review from './Review'
import { StepForm } from './StepForm'
import WalkArea from './WalkArea'
import './steps.css'

const NOTICE_MS = 4000
const WALK = formSteps.length
const REVIEW = formSteps.length + 1

/**
 * Daily report steps 1-6. Steps 1-4 are drawn from the schema. Every answer is written to the store (and so to
 * localStorage) the moment it changes. The current screen is stored too, so leaving and coming back resumes in place (DD-23).
 * A section opened with Edit from Review carries `fromReview`, so Continue and Back return to Review.
 */
export default function ReportSteps({ onExit, onSubmitted }: { onExit: () => void; onSubmitted: () => void }) {
  const { today, setToday, profile, resume, setResume } = useFormStore()
  const [notice, setNotice] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const view = resume ?? { screen: 'step' as const, step: firstIncompleteFormStep(today) }
  const index = Math.min(Math.max(view.step, 0), REVIEW)
  const screen = index === 1 || index === WALK ? view.screen : 'step'
  const fromReview = !!view.fromReview

  const go = (step: number) => { setNotice(null); setResume({ screen: 'step', step }) }
  const here = (screenName: 'step' | 'add-person', step: number) => setResume({ screen: screenName, step, fromReview: fromReview || undefined })
  const toReview = (text?: string) => { setNotice(text ?? null); setResume({ screen: 'step', step: REVIEW }) }
  const announce = (text: string) => setNotice(text)

  /** Edit on the Review screen: straight to that section. */
  const edit = (sectionId: string) => {
    setNotice(null)
    const stepIndex = formSteps.findIndex((step) => step.id === sectionId)
    if (stepIndex >= 0) setResume({ screen: 'step', step: stepIndex, fromReview: true })
    else if (walkAreas.some((area) => area.id === sectionId)) setResume({ screen: 'walk-category', step: WALK, categoryId: sectionId, fromReview: true })
    else setResume({ screen: 'walk-overview', step: WALK })
  }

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
  const addPerson = (person: CrewMember) => { setToday((report) => addCrewMember(report, person)); announce(crewCopy.added); here('step', 1) }

  const crew = {
    confirmSame: () => { setToday((report) => confirmSameCrew(report, lastCrew)); announce(crewCopy.added) },
    edit: () => setToday((report) => editCrew(report, lastCrew)),
    remove: (person: CrewMember) => { setToday((report) => removeCrewMember(report, person.id)); announce(crewCopy.removed) },
    add: () => { setNotice(null); here('add-person', 1) },
  }

  // @screen Step 1: Site and project | Step 1 | DD-04, DD-05, DD-08, DD-17, DD-19, DD-22
  // @screen Step 2: Crew on site today | Step 2 | DD-04, DD-05, DD-08, DD-11, DD-17, DD-18
  // @screen Step 3: Plan of the day | Step 3 | DD-04, DD-05, DD-08, DD-10, DD-12, DD-17, DD-19
  // @screen Step 4: PPE | Step 4 | DD-04, DD-05, DD-08, DD-09, DD-17, DD-19
  let body
  if (screen === 'add-person') {
    body = <AddPerson report={today} onAdd={addPerson} onBack={() => here('step', 1)}/>
  } else if (index === WALK) {
    body = <WalkArea onBack={() => go(WALK - 1)} onReview={toReview}/>
  } else if (index === REVIEW) {
    body = <Review notice={notice} onBack={() => go(WALK)} onEdit={edit} onSubmitted={onSubmitted}/>
  } else {
    const step = formSteps[index]
    const unmet = unmetRequirements(today, step.id)
    body = (
      <>
        <div className="steps-scroll">
          <StepHeader title={step.label} step={index + 1} next={fromReview ? reportStepTitles[REVIEW] : reportStepTitles[index + 1]}/>
          <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
          <StepForm step={step} report={today} siteOptions={profile.defaultSites} onAnswer={answer} crew={crew}/>
        </div>
        <BottomActionBar withBack={index > 0} back="Back" label="Continue" onBack={() => fromReview ? toReview() : index === 0 ? onExit() : go(index - 1)} onNext={() => fromReview ? toReview('Saved') : go(index + 1)} disabled={unmet.length > 0} reason={continueReason(unmet)}/>
      </>
    )
  }

  return <main className="steps ui" ref={root}>{body}</main>
}
