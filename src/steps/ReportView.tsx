import { useState } from 'react'
import { computeFlags, formatTime, hazardCategoryOptions } from '../form/logic'
import { reviewCopy } from '../form/schema'
import type { HazardRecord, Report } from '../form/types'
import { Toast } from '../ui/components'
import { FlagGroups } from './FlagGroups'

const statusWords = { draft: 'Not submitted yet', awaiting_lead_review: 'Waiting for lead review', submitted: 'Submitted' } as const

/** Hazards grouped by category. Resolved hazards stay listed and are marked in words (DD-16). */
function HazardGroups({ hazards }: { hazards: HazardRecord[] }) {
  const order = (category: string) => { const index = hazardCategoryOptions.indexOf(category); return index === -1 ? 99 : index }
  const categories = [...new Set(hazards.map((hazard) => hazard.category))].sort((a, b) => order(a) - order(b))
  return (
    <>
      {categories.map((category) => (
        <div key={category} className="hazard-group">
          <h3>{category}</h3>
          {hazards.filter((hazard) => hazard.category === category).map((hazard) => (
            <article key={hazard.id} className={`walk-hazard${hazard.resolved ? ' is-resolved' : ''}`}>
              <p><strong>{hazard.whatWhere}</strong></p>
              {hazard.resolved
                ? <p><span className="ui-status ui-complete">✓ Resolved</span> <span className="ui-help">{hazard.resolvedAt ? `at ${formatTime(hazard.resolvedAt)}` : ""}: {hazard.resolutionNote || "no note"}</span></p>
                : <p className="ui-help">{hazard.urgency === 'unanswered' ? '' : hazard.urgency}</p>}
            </article>
          ))}
        </div>
      ))}
    </>
  )
}

/** Newest first. Each version expands to show what changed. */
function Timeline({ report }: { report: Report }) {
  const [open, setOpen] = useState<number | null>(null)
  const versions = [...report.versions].reverse()
  if (!versions.length) return <p className="ui-help">No versions yet.</p>
  return (
    <ol className="timeline" aria-label="Version timeline">
      {versions.map((version) => {
        const expanded = open === version.number
        return (
          <li key={version.number}>
            <button className="ui-button timeline-row" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : version.number)}>
              <span>Version {version.number} · {formatTime(version.timestamp)} · {version.summary}</span><span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
            </button>
            {expanded && <ul className="timeline-changes">{(version.changes?.length ? version.changes : [version.summary]).map((change, i) => <li key={i}>{change}</li>)}</ul>}
          </li>
        )
      })}
    </ol>
  )
}

// @screen Today's report (after submit) | Submitted | DD-15, DD-16, DD-18, DD-19
// @screen Past report (read only, with timeline) | Reports | DD-16, DD-21
/** Today's report (editable via Update report) or a past report (readOnly). */
export default function ReportView({ report, readOnly = false, notice, title, onUpdate, onApprove, onBack }: { report: Report; readOnly?: boolean; notice?: string | null; title: string; onUpdate?: () => void; onApprove?: () => void; onBack?: () => void }) {
  const flags = computeFlags(report)
  const last = report.versions.at(-1)
  const waiting = report.status === 'awaiting_lead_review'
  const answer = (id: string) => (typeof report.answers[id] === 'string' ? report.answers[id] as string : '')
  const summary: [string, string][] = [
    ['Site', answer('site')], ['Project', answer('project')], ['Work area', answer('work-area')], ['Work type', answer('work-type')],
    ['Crew', `${report.crew.length} ${report.crew.length === 1 ? 'person' : 'people'}`], ['Plan of the day', answer('plan-of-day')],
  ]
  const open = report.hazards.filter((hazard) => !hazard.resolved).length

  return (
    <main className="final-content submitted ui">
      {onBack && <button className="ui-button" onClick={onBack}>Back to Reports</button>}
      <h1 data-screen-heading tabIndex={-1}>{title}</h1>
      <div aria-live="polite">{notice && <Toast show text={notice}/>}</div>
      <p><strong>{readOnly ? 'Read only · ' : ''}{statusWords[report.status]}</strong>{last ? ` · Last updated ${formatTime(last.timestamp)}` : ''}</p>
      {!readOnly && onUpdate && <button className="ui-button ui-primary submitted-update" onClick={onUpdate}>Update report</button>}
      {!readOnly && waiting && onApprove && (
        <section className="step-card">
          <p>Your lead has not approved this report yet.</p>
          <button className="ui-button" onClick={onApprove}>{reviewCopy.approve} (demo only)</button>
        </section>
      )}
      {!readOnly && <p className="ui-help">This demo does not send reports to anyone.</p>}

      {flags.length > 0 && (
        <section className="step-card review-unsafe" aria-labelledby={`flags-${report.id}`}>
          <h2 className="ui-label" id={`flags-${report.id}`}><span aria-hidden="true">⚠</span> {reviewCopy.unsafeHeading}</h2>
          <FlagGroups flags={flags}/>
        </section>
      )}

      {report.pendingTasks.length > 0 && (
        <section className="step-card" aria-labelledby={`tasks-${report.id}`}>
          <h2 className="ui-label" id={`tasks-${report.id}`}>Pending tasks</h2>
          {report.pendingTasks.map((task) => (
            <div key={task.id} className="submitted-task">
              <strong>{task.title}</strong>
              <p className="ui-help">{task.complete ? `Complete${task.completedAt ? ` at ${formatTime(task.completedAt)}` : ''}` : 'Not done yet'}{task.groups.length && !task.complete ? ` · ${task.groups.map((group) => group.label).join(', ')}` : ''}</p>
            </div>
          ))}
        </section>
      )}

      <section className="step-card" aria-labelledby={`sum-${report.id}`}>
        <h2 className="ui-label" id={`sum-${report.id}`}>Summary</h2>
        <dl className="step-details">{summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not entered'}</dd></div>)}</dl>
      </section>

      <section className="step-card" aria-labelledby={`haz-${report.id}`}>
        <h2 className="ui-label" id={`haz-${report.id}`}>Hazards ({open} open{report.hazards.length - open ? `, ${report.hazards.length - open} resolved` : ''})</h2>
        {report.hazards.length ? <HazardGroups hazards={report.hazards}/> : <p className="ui-help">No hazards recorded.</p>}
      </section>

      <section className="step-card" aria-labelledby={`time-${report.id}`}>
        <h2 className="ui-label" id={`time-${report.id}`}>Version timeline</h2>
        <Timeline report={report}/>
      </section>
    </main>
  )
}
