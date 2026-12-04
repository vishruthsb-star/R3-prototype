import { useState } from 'react'
import { computeFlags, formatTime, hazardCategoryOptions } from '../form/logic'
import { reviewCopy } from '../form/schema'
import type { HazardRecord, Report } from '../form/types'
import { ActionButton, Card } from '../ui/components'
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
            <Card key={hazard.id} role="article" tone={hazard.resolved ? 'success' : 'warning'} className="walk-hazard">
              <p><strong>{hazard.whatWhere}</strong></p>
              {hazard.resolved
                ? <p><span className="ui-status ui-complete">✓ Resolved</span> <span className="ui-help">{hazard.resolvedAt ? `at ${formatTime(hazard.resolvedAt)}` : ""}: {hazard.resolutionNote || "no note"}</span></p>
                : <p className="ui-help">{hazard.urgency === 'unanswered' ? '' : hazard.urgency}</p>}
            </Card>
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
            <Card tappable className="timeline-row" expanded={expanded} indicator={expanded ? '▴' : '▾'} onClick={() => setOpen(expanded ? null : version.number)}>
              <span>Version {version.number} · {formatTime(version.timestamp)} · {version.summary}</span>
            </Card>
            {expanded && <ul className="timeline-changes">{(version.changes?.length ? version.changes : [version.summary]).map((change, i) => <li key={i}>{change}</li>)}</ul>}
          </li>
        )
      })}
    </ol>
  )
}

// @screen Today's report (shown on Home after submit) | Home | DD-15, DD-16, DD-18, DD-19
// @screen Past report (read only, with timeline) | Reports | DD-16, DD-21
/**
 * The report itself: a small status line, the flags panel, hazards by category, pending tasks, notes and the version timeline.
 * Shown on Home once today's report is submitted, and under the title of a past report (readOnly, with the summary).
 * "Waiting for lead review" is only a status word in the status line (DD-15).
 */
export function ReportBody({ report, readOnly = false }: { report: Report; readOnly?: boolean }) {
  const flags = computeFlags(report)
  const last = report.versions.at(-1)
  const answer = (id: string) => (typeof report.answers[id] === 'string' ? report.answers[id] as string : '')
  const summary: [string, string][] = [
    ['Site', answer('site')], ['Project', answer('project')], ['Work area', answer('work-area')], ['Work type', answer('work-type')],
    ['Crew', `${report.crew.length} ${report.crew.length === 1 ? 'person' : 'people'}`], ['Plan of the day', answer('plan-of-day')],
  ]
  const open = report.hazards.filter((hazard) => !hazard.resolved).length

  return (
    <>
      <p className="ui-help report-status">{readOnly ? 'Read only · ' : ''}{statusWords[report.status]}{last ? ` · Last updated ${formatTime(last.timestamp)}` : ''}</p>

      {flags.length > 0 && (
        <Card tone="warning" labelledBy={`flags-${report.id}`}>
          <h2 className="ui-label" id={`flags-${report.id}`}><span aria-hidden="true">⚠</span> {reviewCopy.unsafeHeading}</h2>
          <FlagGroups flags={flags}/>
        </Card>
      )}

      {readOnly && (
        <Card labelledBy={`sum-${report.id}`}>
          <h2 className="ui-label" id={`sum-${report.id}`}>Summary</h2>
          <dl className="step-details">{summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not entered'}</dd></div>)}</dl>
        </Card>
      )}

      <Card labelledBy={`haz-${report.id}`}>
        <h2 className="ui-label" id={`haz-${report.id}`}>Hazards ({open} open{report.hazards.length - open ? `, ${report.hazards.length - open} resolved` : ''})</h2>
        {report.hazards.length ? <HazardGroups hazards={report.hazards}/> : <p className="ui-help">No hazards recorded.</p>}
      </Card>

      {report.pendingTasks.length > 0 && (
        <Card labelledBy={`tasks-${report.id}`}>
          <h2 className="ui-label" id={`tasks-${report.id}`}>Pending tasks</h2>
          {report.pendingTasks.map((task) => (
            <div key={task.id} className="submitted-task">
              <strong>{task.title}</strong>
              <p className="ui-help">{task.complete ? `Complete${task.completedAt ? ` at ${formatTime(task.completedAt)}` : ''}` : 'Not done yet'}{task.groups.length && !task.complete ? ` · ${task.groups.map((group) => group.label).join(', ')}` : ''}</p>
            </div>
          ))}
        </Card>
      )}

      {report.comments.trim() && (
        <Card labelledBy={`notes-${report.id}`}>
          <h2 className="ui-label" id={`notes-${report.id}`}>Additional notes</h2>
          <p>{report.comments}</p>
        </Card>
      )}

      <Card labelledBy={`time-${report.id}`}>
        <h2 className="ui-label" id={`time-${report.id}`}>Version timeline</h2>
        <Timeline report={report}/>
      </Card>
    </>
  )
}

/** A past report: a title, a way back to Reports, and the report read only. */
export default function ReportView({ report, title, onBack }: { report: Report; title: string; onBack: () => void }) {
  return (
    <main className="final-content submitted ui">
      <ActionButton onClick={onBack}>Back to Reports</ActionButton>
      <h1 data-screen-heading tabIndex={-1}>{title}</h1>
      <ReportBody report={report} readOnly/>
    </main>
  )
}