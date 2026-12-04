import { useState } from 'react'
import { categoryForHazardTitle, continueReason, hazardCategoryOptions, hazardFlagTexts, hazardUnmet, saveHazard, toggleNotified } from '../form/logic'
import { hazardWhoOptions, reportStepTitles, urgencyOptions } from '../form/schema'
import { useFormStore } from '../form/store'
import type { HazardRecord } from '../form/types'
import { BottomActionBar, ChipPicker, FlagBanner, OptionList, PhotoPicker, QuestionCard, SegmentedAnswer, StepHeader, TextArea, ToggleTile } from '../ui/components'

/**
 * One hazard per screen (DD-13). The draft lives in the stored resume pointer, so it survives a reload.
 * Urgency is a hypothesis from one walkthrough expert: to validate with ai2io.
 */
export function HazardRecordScreen({ draft, isNew, onDraft, onCancel, onSaved, commit, saveLabel = 'Save' }: { draft: HazardRecord; isNew: boolean; onDraft: (draft: HazardRecord) => void; onCancel: () => void; onSaved: (notice: string) => void; /** Update report: hand the record to the update draft instead of saving it to today's report. */ commit?: (hazard: HazardRecord) => void; saveLabel?: string }) {
  const { setToday } = useFormStore()
  const change = (patch: Partial<HazardRecord>) => onDraft({ ...draft, ...patch })
  const unmet = hazardUnmet(draft)
  const area = draft.category ? categoryForHazardTitle(draft.category) : undefined
  const title = `${isNew ? 'New hazard' : 'Edit hazard'}${draft.category ? `: ${draft.category}` : ''}`
  const flags = hazardFlagTexts(draft)

  return (
    <>
      <div className="steps-scroll">
        {commit ? <header><h1 data-screen-heading tabIndex={-1}>{title}</h1></header> : <StepHeader title={title} step={5} next={reportStepTitles[5]}/>}
        <div className="hazard-record" role="group" aria-label="Hazard record">
          <QuestionCard label="Category">
            <OptionList label="Category" options={hazardCategoryOptions} value={draft.category || undefined} onChange={(category) => change({ category })}/>
          </QuestionCard>
          <section className="ui-question"><TextArea label="What and where" value={draft.whatWhere} onChange={(whatWhere) => change({ whatWhere })} helper="For example: Open floor tile near rack row 14"/></section>
          <QuestionCard label="How it is being handled">
            <ChipPicker chipsLabel="How it is being handled" options={area?.mitigationChips ?? []} values={draft.mitigationChips} onChange={(mitigationChips) => change({ mitigationChips })} text={draft.mitigationText} onTextChange={(mitigationText) => change({ mitigationText })}/>
          </QuestionCard>
          <QuestionCard label="Can it be fully mitigated?">
            <SegmentedAnswer hideNa label="Can it be fully mitigated?" value={draft.canMitigate} onChange={(canMitigate) => change({ canMitigate })}/>
            {draft.canMitigate === 'no' && <FlagBanner heading="Flagged for review" text="Can't be fully mitigated"/>}
          </QuestionCard>
          <QuestionCard label="Who was told?">
            <ToggleTile label="Who was told?" options={hazardWhoOptions} values={draft.notified} onChange={(next) => change({ notified: toggleNotified(draft.notified, next) })}/>
          </QuestionCard>
          <QuestionCard label="Urgency">
            <div className="ui-options" role="radiogroup" aria-label="Urgency">
              {urgencyOptions.map((option) => (
                <button key={option.value} className="ui-option hazard-urgency" role="radio" aria-checked={draft.urgency === option.value} onClick={() => change({ urgency: option.value })}>
                  <strong>{draft.urgency === option.value ? '✓ ' : ''}{option.value}</strong>
                  <span>{option.description}</span>
                </button>
              ))}
            </div>
            {draft.urgency === 'Immediate danger' && <FlagBanner heading="Flagged for review" text="Immediate danger"/>}
          </QuestionCard>
          <section className="ui-question"><PhotoPicker value={draft.photoDataURL} onChange={(photoDataURL) => change({ photoDataURL })}/></section>
          {flags.length > 0 && <p className="ui-help">This hazard will be listed when you review your report.</p>}
        </div>
      </div>
      <BottomActionBar back="Cancel" label={saveLabel} onBack={onCancel} disabled={unmet.length > 0} reason={continueReason(unmet)}
        onNext={() => { if (commit) return commit(draft); setToday((report) => saveHazard(report, draft)); onSaved(isNew ? 'Hazard added to your report' : 'Hazard updated') }}/>
    </>
  )
}

/** A saved hazard shown inside its area. Edit opens the record; Remove asks first. */
export function HazardCard({ hazard, onEdit, onRemove }: { hazard: HazardRecord; onEdit: () => void; onRemove: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const flags = hazardFlagTexts(hazard)
  return (
    <article className="walk-hazard" aria-label={`Hazard: ${hazard.whatWhere}`}>
      <h3>{hazard.category}</h3>
      <p>{hazard.whatWhere}</p>
      <p className="ui-help">{hazard.urgency === 'unanswered' ? '' : hazard.urgency}{flags.length ? ` · Flagged: ${flags.join(', ')}` : ''}</p>
      {confirming ? (
        <div role="alertdialog" aria-label="Remove this hazard?">
          <p><strong>Remove this hazard from your report?</strong></p>
          <div className="crew-actions">
            <button className="ui-button crew-remove" onClick={onRemove}>Yes, remove</button>
            <button className="ui-button" onClick={() => setConfirming(false)}>Keep it</button>
          </div>
        </div>
      ) : (
        <div className="crew-actions">
          <button className="ui-button" onClick={onEdit}>Edit</button>
          <button className="ui-button crew-remove" onClick={() => setConfirming(true)}>Remove</button>
        </div>
      )}
    </article>
  )
}
