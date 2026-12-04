import { useEffect, useState } from 'react'
import { areasDone, areasRemaining, blankHazard, categoryProgress, computeFlags, continueReason, hasHazardAnswer, hazardsForCategory, markNotApplicable, mitigationKeys, observerSkippable, applyAnswer, removeHazard, sectionStatus, toggleCompetent, unmetRequirements, walkAreasFor } from '../form/logic'
import { SCREENED_IN, SCREENED_OUT, reportStepTitles, walkCategories, type WalkCategory } from '../form/schema'
import { useFormStore } from '../form/store'
import type { Answer, HazardRecord } from '../form/types'
import { ActionButton, BottomActionBar, Card, ChipPicker, FlagBanner, OptionList, QuestionCard, RequiredLegend, SectionCard, StepHeader, StopWorkPanel, Toast, ToggleTile } from '../ui/components'
import { requiredState, answered } from '../form/logic'
import { Field } from './StepForm'
import { statusPillText as pillText } from './statusText'
import { HazardCard, HazardRecordScreen } from './HazardRecord'

const otherCategory = walkCategories.find((category) => category.id === 'other')!

/**
 * Step 5, Walk the area. Three screens, all stored in `resume` so a reload returns to the same one:
 * the overview, one category, and one hazard record (DD-01, DD-02).
 */
export default function WalkArea({ onBack, onReview }: { onBack: () => void; onReview: (notice?: string) => void }) {
  const { today, profile, setToday, resume, setResume } = useFormStore()
  const [notice, setNotice] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const view = resume && resume.step === 4 ? resume : { screen: 'walk-overview' as const, step: 4 }
  const category = walkCategories.find((item) => item.id === view.categoryId)
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const toOverview = (text?: string) => { setNotice(text ?? null); setResume({ screen: 'walk-overview', step: 4 }) }
  const toCategory = (id: string, text?: string) => { setNotice(text ?? null); setResume({ screen: 'walk-category', step: 4, categoryId: id, fromReview: view.fromReview }) }
  // One way to add a hazard per context: "Add a hazard you found here" in a category, "Found something else?" on the overview.
  const openRecord = (categoryId: string, returnTo: 'overview' | 'category', hazard?: HazardRecord) => {
    const source = walkCategories.find((item) => item.id === categoryId)!
    setNotice(null)
    setResume({ screen: 'hazard-record', step: 4, categoryId, returnTo, fromReview: view.fromReview, hazardId: hazard?.id, draft: hazard ? structuredClone(hazard) : blankHazard(categoryId === 'other' ? '' : source.title) })
  }
  const closeRecord = (text?: string) => view.returnTo === 'category' && view.categoryId ? toCategory(view.categoryId, text) : toOverview(text)

  if (view.screen === 'hazard-record' && view.draft) {
    return <HazardRecordScreen draft={view.draft} isNew={!today.hazards.some((hazard) => hazard.id === view.draft!.id)} onDraft={(draft) => setResume({ ...view, draft })} onCancel={() => closeRecord()} onSaved={closeRecord}/>
  }

  if (view.screen === 'walk-category' && category) {
    return <CategoryScreen category={category} notice={notice} onNotice={setNotice} onBack={() => view.fromReview ? onReview() : toOverview()} onDone={() => view.fromReview ? onReview('Saved') : toOverview('Saved')} onAdd={() => openRecord(category.id, 'category')} onEdit={(hazard) => openRecord(category.id, 'category', hazard)}/>
  }

  // @screen Step 5: Walk the area (overview) | Step 5 | DD-01, DD-05, DD-06, DD-07, DD-17, DD-18
  const areas = walkAreasFor(profile.trade)
  const remaining = areasRemaining(today, profile.trade)
  const skippable = observerSkippable(today, profile.trade)
  const otherHazards = hazardsForCategory(today, otherCategory)
  return (
    <>
      <div className="steps-scroll">
        <StepHeader title="Walk the area" step={5} next={reportStepTitles[5]}/>
        <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
        <p className="ui-intro">Walk the work area before answering. Answer for what you see today, not what you saw yesterday.</p>
        <p className="walk-summary" role="status">{areasDone(today, profile.trade)} of {areas.length} areas done</p>
        {profile.role === 'Observer' && skippable.length > 0 && !asking && <ActionButton className="walk-na" onClick={() => setAsking(true)}>Mark other sections not applicable</ActionButton>}
        {asking && (
          <Card role="alertdialog" labelledBy="na-title">
            <h2 className="ui-label" id="na-title">Mark these as not part of today’s work?</h2>
            <ul className="walk-list">{skippable.map((item) => <li key={item.id}>{item.title}</li>)}</ul>
            <p className="ui-help">Areas you have already answered are not changed. Access and walkways and Lighting, air and noise are always asked.</p>
            <div className="crew-actions">
              <ActionButton primary onClick={() => { setToday((report) => markNotApplicable(report, skippable.map((item) => item.id))); setAsking(false); setNotice('Saved') }}>Mark them</ActionButton>
              <ActionButton onClick={() => setAsking(false)}>Cancel</ActionButton>
            </div>
          </Card>
        )}
        {areas.map((area) => {
          const progress = categoryProgress(today, area)
          const hazards = hazardsForCategory(today, area).length
          const detail = progress.skipped ? 'Nothing more to answer' : `${progress.answered} of ${progress.total} answered${hazards ? ` · ${hazards} hazard${hazards === 1 ? '' : 's'} added` : ''}`
          return <SectionCard key={area.id} title={area.title} status={pillText[sectionStatus(today, area.id)]} detail={detail} onClick={() => toCategory(area.id)}/>
        })}
        <Card tappable className="walk-other" onClick={() => openRecord('other', 'overview')}><strong>Found something else?</strong><span>{otherCategory.title}</span></Card>
        <div className="walk-hazards">
          {otherHazards.map((hazard) => <HazardCard key={hazard.id} hazard={hazard} onEdit={() => openRecord('other', 'overview', hazard)} onRemove={() => { setToday((report) => removeHazard(report, hazard.id)); setNotice('Hazard removed') }}/>)}
        </div>
      </div>
      <BottomActionBar withBack back="Back" label="Continue to Review" onBack={onBack} onNext={() => onReview()} disabled={remaining.length > 0} reason={remaining.length ? `Still needed: ${remaining.length <= 2 ? remaining.join(' and ') : `${remaining.slice(0, 2).join(', ')} and ${remaining.length - 2} more`}.` : ''}/>
    </>
  )
}

// @screen Step 5: Walk the area (one category) | Step 5, Step 5F | DD-01, DD-02, DD-04, DD-05, DD-08, DD-12, DD-14, DD-18, DD-19
function CategoryScreen({ category, notice, onNotice, onBack, onDone, onAdd, onEdit }: { category: WalkCategory; notice: string | null; onNotice: (text: string) => void; onBack: () => void; onDone: () => void; onAdd: () => void; onEdit: (hazard: HazardRecord) => void }) {
  const { today, setToday } = useFormStore()
  const [inspection, setInspection] = useState(false)
  const screening = category.screening
  const screeningAnswer = screening ? today.answers[screening.id] : SCREENED_IN
  const isPart = screeningAnswer === SCREENED_IN
  const unmet = unmetRequirements(today, category.id)
  const flags = computeFlags(today).filter((flag) => flag.sectionId === category.id)
  const keys = mitigationKeys(category.id)
  const put = (id: string, value: Answer) => setToday((report) => applyAnswer(report, id, value))
  const chosenPeople = (today.competentPeople[category.competentPicker?.id ?? ''] ?? []).filter((id) => today.crew.some((member) => member.id === id))
  const hazards = hazardsForCategory(today, category)

  return (
    <>
      <div className="steps-scroll">
        <StepHeader title={category.title} step={5} next={reportStepTitles[5]}/>
        <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
        {category.infoText && <p className="ui-intro">{category.infoText}</p>}
        <RequiredLegend/>

        {screening && (
          <QuestionCard label={screening.label} required missing={!answered(screeningAnswer)}>
            <OptionList label={screening.label} required options={screening.options ?? []} value={typeof screeningAnswer === 'string' ? screeningAnswer : undefined} onChange={(value) => put(screening.id, value)}/>
          </QuestionCard>
        )}
        {screeningAnswer === SCREENED_OUT && <p className="ui-help" role="status">Marked as not part of today’s work. Nothing more to answer here.</p>}

        {isPart && (
          <>
            {category.questions.map((question) => {
              const value = today.answers[question.id]
              const matches = !!question.hazardWhen && value === question.hazardWhen
              const { required, missing } = requiredState(question, today)
              return (
                <QuestionCard key={question.id} label={question.label} required={required} missing={missing}>
                  <Field question={question} report={today} siteOptions={[]} onAnswer={put}/>
                  {matches && question.stopWork && <StopWorkPanel text={`${question.label} Contact the PM or Safety Director before continuing.`}/>}
                  {matches && !question.stopWork && <FlagBanner heading="Flagged for review" text={question.label}/>}
                </QuestionCard>
              )
            })}

            {category.competentPicker && (
              <QuestionCard label={category.competentPicker.label}>
                {today.crew.length
                  ? <ToggleTile label={category.competentPicker.label} options={today.crew.map((person) => person.name)} values={today.crew.filter((person) => chosenPeople.includes(person.id)).map((person) => person.name)} onChange={(names) => setToday((report) => toggleCompetent(report, category.competentPicker!.id, report.crew.filter((person) => names.includes(person.name)).map((person) => person.id)))}/>
                  : <p className="ui-help">Add people to your crew in step 2 to choose from them.</p>}
                {flags.filter((flag) => flag.kind === 'competent_person').map((flag) => <FlagBanner key={flag.id} heading="Flagged for review" text={flag.message}/>)}
              </QuestionCard>
            )}

            {hasHazardAnswer(today, category) && (
              <QuestionCard label="How it is being handled">
                <ChipPicker chipsLabel="How it is being handled" options={category.mitigationChips} values={Array.isArray(today.answers[keys.chips]) ? today.answers[keys.chips] as string[] : []} onChange={(values) => put(keys.chips, values)} text={typeof today.answers[keys.text] === 'string' ? today.answers[keys.text] as string : ''} onTextChange={(text) => put(keys.text, text)}/>
              </QuestionCard>
            )}

            {category.id === 'height' && (
              <div className="walk-inspection">
                <Card tappable expanded={inspection} indicator={inspection ? '▴' : '▾'} onClick={() => setInspection(!inspection)}>Equipment inspection: outside this prototype</Card>
                {inspection && <p className="ui-help" role="status">Harness and lanyard inspection is not part of this prototype.</p>}
              </div>
            )}
            {category.id === 'arc-flash' && <FlagBanner heading="Pre-entry authorization" text="This becomes a task to complete before entering the arc flash boundary."/>}
          </>
        )}

        <section className="walk-hazards" aria-label={`Hazards in ${category.title}`}>
          {hazards.map((hazard) => <HazardCard key={hazard.id} hazard={hazard} onEdit={() => onEdit(hazard)} onRemove={() => { setToday((report) => removeHazard(report, hazard.id)); onNotice('Hazard removed') }}/>)}
          {isPart && <ActionButton className="walk-add" onClick={onAdd}>Add a hazard you found here</ActionButton>}
        </section>
      </div>
      <BottomActionBar back="Back" label="Done with this area" onBack={onBack} onNext={onDone} disabled={unmet.length > 0} reason={continueReason(unmet)}/>
    </>
  )
}

