import { useState } from 'react'
import { categoryForHazardTitle, continueReason, hazardCategoryOptions, hazardFlagTexts, hazardUnmet, saveHazard, toggleNotified } from '../form/logic'
import { hazardWhoOptions, reportStepTitles, urgencyOptions } from '../form/schema'
import { useFormStore } from '../form/store'
import type { HazardRecord } from '../form/types'
import { ActionButton, BottomActionBar, Card, ChipPicker, ChoiceList, FlagBanner, OptionList, PhotoPicker, QuestionCard, RequiredLegend, SegmentedAnswer, StepHeader, TextArea, ToggleTile } from '../ui/components'

// @screen Hazard record (new or edit) | Hazard record, Step 5 | DD-04, DD-05, DD-12, DD-13, DD-18, DD-19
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
        <RequiredLegend/>
        <Card tone="info" role="group" label="Hazard record">
          <QuestionCard label="Category" required missing={!draft.category}>
            <OptionList label="Category" required options={hazardCategoryOptions} value={draft.category || undefined} onChange={(category) => change({ category })}/>
          </QuestionCard>
          <Card><TextArea label="What and where" required value={draft.whatWhere} onChange={(whatWhere) => change({ whatWhere })} helper="For example: Open floor tile near rack row 14"/></Card>
          <QuestionCard label="How it is being handled" required missing={!draft.mitigationChips.length && !draft.mitigationText.trim()}>
            <ChipPicker chipsLabel="How it is being handled" options={area?.mitigationChips ?? []} values={draft.mitigationChips} onChange={(mitigationChips) => change({ mitigationChips })} text={draft.mitigationText} onTextChange={(mitigationText) => change({ mitigationText })}/>
          </QuestionCard>
          <QuestionCard label="Can it be fully mitigated?" required missing={draft.canMitigate === 'unanswered' || draft.canMitigate === 'na'}>
            <SegmentedAnswer hideNa required label="Can it be fully mitigated?" value={draft.canMitigate} onChange={(canMitigate) => change({ canMitigate })}/>
            {draft.canMitigate === 'no' && <FlagBanner heading="Flagged for review" text="Can't be fully mitigated"/>}
          </QuestionCard>
          <QuestionCard label="Who was told?" required missing={!draft.notified.length}>
            <ToggleTile required label="Who was told?" options={hazardWhoOptions} values={draft.notified} onChange={(next) => change({ notified: toggleNotified(draft.notified, next) })}/>
          </QuestionCard>
          <QuestionCard label="Urgency" required missing={draft.urgency === 'unanswered'}>
            <ChoiceList required label="Urgency" className="ui-option hazard-urgency" choices={urgencyOptions.map((option) => ({ value: option.value, label: option.value, description: option.description }))} value={draft.urgency === 'unanswered' ? undefined : draft.urgency} onChange={(urgency) => change({ urgency: urgency as HazardRecord['urgency'] })}/>
            {draft.urgency === 'Immediate danger' && <FlagBanner heading="Flagged for review" text="Immediate danger"/>}
          </QuestionCard>
          <Card><PhotoPicker value={draft.photoDataURL} onChange={(photoDataURL) => change({ photoDataURL })}/></Card>
          {flags.length > 0 && <p className="ui-help">This hazard will be listed when you review your report.</p>}
        </Card>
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
    <Card role="article" tone="warning" className="walk-hazard" label={`Hazard: ${hazard.whatWhere}`}>
      <h3>{hazard.category}</h3>
      <p>{hazard.whatWhere}</p>
      <p className="ui-help">{hazard.urgency === 'unanswered' ? '' : hazard.urgency}{flags.length ? ` · Flagged: ${flags.join(', ')}` : ''}</p>
      {confirming ? (
        <div role="alertdialog" aria-label="Remove this hazard?">
          <p><strong>Remove this hazard from your report?</strong></p>
          <div className="crew-actions">
            <ActionButton className="crew-remove" onClick={onRemove}>Yes, remove</ActionButton>
            <ActionButton onClick={() => setConfirming(false)}>Keep it</ActionButton>
          </div>
        </div>
      ) : (
        <div className="crew-actions">
          <ActionButton onClick={onEdit}>Edit</ActionButton>
          <ActionButton className="crew-remove" onClick={() => setConfirming(true)}>Remove</ActionButton>
        </div>
      )}
    </Card>
  )
}
