import { computeFlags, continueReason, reviewSections, sectionStatus, submitReport, submitUnmet, incompleteSections } from '../form/logic'
import { reviewCopy } from '../form/schema'
import { useFormStore } from '../form/store'
import { ActionButton, BottomActionBar, Card, MissingNote, PhotoPicker, RequiredLegend, RequiredMark, StatusPill, StepHeader, TextArea, Toast, ToggleTile } from '../ui/components'
import { FlagGroups } from './FlagGroups'
import { statusPillText } from './statusText'

/** One big single-choice tile, used for every yes/no statement on this screen. */
function Agree({ text, on, onChange }: { text: string; on: boolean; onChange: (on: boolean) => void }) {
  return <div className="step-none"><ToggleTile label={text} options={[text]} values={on ? [text] : []} onChange={(next) => onChange(next.length > 0)}/></div>
}

// @screen Step 6: Review and submit | Step 6, Review | DD-04, DD-08, DD-15, DD-17, DD-18, DD-19
/** Step 6. Every section with its status and an Edit that goes straight there; flags, notes, certification, Submit. */
export default function Review({ notice, onBack, onEdit, onSubmitted }: { notice: string | null; onBack: () => void; onEdit: (sectionId: string) => void; onSubmitted: () => void }) {
  const { today, setToday, setResume, profile } = useFormStore()
  const sections = reviewSections(profile.trade)
  const incomplete = incompleteSections(today, profile.trade)
  const flags = computeFlags(today)
  const unmet = submitUnmet(today)
  const photos = today.photos ?? []

  return (
    <>
      <div className="steps-scroll">
        <StepHeader title="Review and submit" step={6} next="Submitted"/>
        <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
        <RequiredLegend/>

        <Card label="Sections">
          <ul className="review-list">
            {sections.map((section) => (
              <li key={section.id}>
                <div><strong>{section.title}</strong><br/><StatusPill status={statusPillText[sectionStatus(today, section.id)]}/></div>
                <ActionButton className="review-edit" aria-label={`Edit ${section.title}`} onClick={() => onEdit(section.id)}>Edit</ActionButton>
              </li>
            ))}
          </ul>
        </Card>

        {incomplete.length > 0 && (
          <Card tone="danger" role="alert" data-required-missing>
            <p><strong>{reviewCopy.incomplete}</strong></p>
            <ul className="review-links">
              {incomplete.map((section) => <li key={section.id}><ActionButton fillMode="link" className="review-link" onClick={() => onEdit(section.id)}>{section.title}</ActionButton></li>)}
            </ul>
          </Card>
        )}

        {flags.length > 0 && (
          <Card tone="warning" labelledBy="unsafe-heading" data-required-missing={today.flagAcknowledgement !== 'yes' || undefined}>
            <h2 className="ui-label" id="unsafe-heading"><span aria-hidden="true">⚠</span> {reviewCopy.unsafeHeading}<RequiredMark/></h2>
            <FlagGroups flags={flags} onEdit={onEdit}/>
            <Agree text={reviewCopy.acknowledge} on={today.flagAcknowledgement === 'yes'} onChange={(on) => setToday((report) => ({ ...report, flagAcknowledgement: on ? 'yes' : 'unanswered' }))}/>
            <MissingNote show={today.flagAcknowledgement !== 'yes'}/>
            <p className="ui-help">{reviewCopy.acknowledgeNote}</p>
          </Card>
        )}

        <Card><TextArea label="Additional notes (optional)" value={today.comments} onChange={(comments) => setToday((report) => ({ ...report, comments }))}/></Card>

        <Card label="Photos">
          <strong className="ui-label">Photos (optional)</strong>
          {photos.map((photo, index) => (
            <div key={index} className="review-photo"><img className="ui-photo" src={photo} alt={`Photo ${index + 1}`}/><ActionButton onClick={() => setToday((report) => ({ ...report, photos: (report.photos ?? []).filter((_, i) => i !== index) }))}>Remove photo {index + 1}</ActionButton></div>
          ))}
          <PhotoPicker key={photos.length} onChange={(photo) => photo && setToday((report) => ({ ...report, photos: [...(report.photos ?? []), photo] }))}/>
        </Card>

        <Card>
          <Agree text={reviewCopy.askLead} on={today.askLeadReview} onChange={(on) => setToday((report) => ({ ...report, askLeadReview: on }))}/>
          <p className="ui-help">{reviewCopy.askLeadNote}</p>
        </Card>

        <Card data-required-missing={today.certification !== 'yes' || undefined}>
          <strong className="ui-label">Certification<RequiredMark/></strong>
          <Agree text={reviewCopy.certify} on={today.certification === 'yes'} onChange={(on) => setToday((report) => ({ ...report, certification: on ? 'yes' : 'unanswered' }))}/>
          <MissingNote show={today.certification !== 'yes'}/>
        </Card>
      </div>
      <BottomActionBar withBack back="Back" label="Submit report" onBack={onBack} disabled={unmet.length > 0} reason={continueReason(unmet)}
        onNext={() => { setToday((report) => submitReport(report)); setResume(null); onSubmitted() }}/>
    </>
  )
}
