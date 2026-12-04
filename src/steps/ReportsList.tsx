import { useFormStore } from '../form/store'
import { ActionButton } from '../ui/components'
import { longDate } from './dates'

// @screen Reports (today, then previous reports) | Reports | DD-20, DD-21
/** Reports tab (DD-20, DD-21): history only. It never starts a new report. */
export default function ReportsList({ onOpenToday, onOpenPast }: { onOpenToday: () => void; onOpenPast: (id: string) => void }) {
  const { today, history } = useFormStore()
  const submitted = today.status !== 'draft'
  const counts = (versions: number, hazards: number) => `${versions} ${versions === 1 ? 'version' : 'versions'} · ${hazards} ${hazards === 1 ? 'hazard' : 'hazards'}`
  const past = [...history].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <main className="final-content ui">
      <h1 data-screen-heading tabIndex={-1}>Reports</h1>
      <h2 className="ui-label">Today</h2>
      {submitted
        ? <ActionButton className="report-row" onClick={onOpenToday}><strong>Today’s report · {longDate(today.date)}</strong><span>{counts(today.versions.length, today.hazards.length)}</span></ActionButton>
        : <div className="step-card"><strong>Today’s report · {longDate(today.date)}</strong><p className="ui-help">Not submitted yet. Continue it from Home.</p></div>}
      <h2 className="ui-label">Previous reports</h2>
      <ul className="crew-list">
        {past.map((report) => <li key={report.id}><ActionButton className="report-row" onClick={() => onOpenPast(report.id)}><strong>{longDate(report.date)}</strong><span>{counts(report.versions.length, report.hazards.length)}</span></ActionButton></li>)}
      </ul>
    </main>
  )
}
