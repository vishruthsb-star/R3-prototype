import { approveAsLead, computeFlags, formatTime } from '../form/logic'
import { reviewCopy } from '../form/schema'
import { useFormStore } from '../form/store'
import { FlagGroups } from './FlagGroups'

/** Shown after Submit. Summary, flags and pending tasks, with Update report as the one primary action. */
export default function Submitted({ onUpdate }: { onUpdate: () => void }) {
  const { today, setToday } = useFormStore()
  const flags = computeFlags(today)
  const first = today.versions[0]
  const waiting = today.status === 'awaiting_lead_review'
  const answer = (id: string) => (typeof today.answers[id] === 'string' ? today.answers[id] as string : '')
  const summary: [string, string][] = [
    ['Site', answer('site')], ['Project', answer('project')], ['Work area', answer('work-area')], ['Work type', answer('work-type')],
    ['Crew', `${today.crew.length} ${today.crew.length === 1 ? 'person' : 'people'}`], ['Plan of the day', answer('plan-of-day')],
    ['Hazards recorded', String(today.hazards.length)], ['Flags', String(flags.length)],
  ]

  return (
    <main className="final-content submitted ui">
      <h1 data-screen-heading tabIndex={-1}>{waiting ? 'Waiting for lead review' : `Report submitted${first ? ` at ${formatTime(first.timestamp)}` : ''}`}</h1>
      {waiting && (
        <section className="step-card">
          <p>{first ? `Saved at ${formatTime(first.timestamp)}. ` : ''}Your lead has not approved this report yet.</p>
          <button className="ui-button" onClick={() => setToday((report) => approveAsLead(report))}>{reviewCopy.approve} (demo only)</button>
        </section>
      )}
      <p className="ui-help">This demo does not send reports to anyone.</p>
      <button className="ui-button ui-primary submitted-update" onClick={onUpdate}>Update report</button>

      <section className="step-card" aria-labelledby="sub-summary">
        <h2 className="ui-label" id="sub-summary">Summary</h2>
        <dl className="step-details">{summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not entered'}</dd></div>)}</dl>
        {today.versions.map((version) => <p className="ui-help" key={version.number}>Version {version.number} · {formatTime(version.timestamp)} · {version.summary}</p>)}
      </section>

      {flags.length > 0 && (
        <section className="step-card review-unsafe" aria-labelledby="sub-flags">
          <h2 className="ui-label" id="sub-flags"><span aria-hidden="true">⚠</span> {reviewCopy.unsafeHeading}</h2>
          <FlagGroups flags={flags}/>
        </section>
      )}

      {today.pendingTasks.length > 0 && (
        <section className="step-card" aria-labelledby="sub-tasks">
          <h2 className="ui-label" id="sub-tasks">Pending tasks</h2>
          {today.pendingTasks.map((task) => (
            <div key={task.id} className="submitted-task">
              <strong>{task.title}</strong>
              <p className="ui-help">{task.complete ? 'Complete' : 'Not done yet'}{task.groups.length ? ` · ${task.groups.map((group) => group.label).join(', ')}` : ''}</p>
            </div>
          ))}
        </section>
      )}

    </main>
  )
}
