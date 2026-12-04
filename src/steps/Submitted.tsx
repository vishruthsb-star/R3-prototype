import { approveAsLead, formatTime } from '../form/logic'
import { useFormStore } from '../form/store'
import ReportView from './ReportView'

/** Today's report: status, last updated, flags, pending tasks, hazards by category and the version timeline. */
export default function Submitted({ notice, onUpdate }: { notice?: string | null; onUpdate: () => void }) {
  const { today, setToday } = useFormStore()
  const first = today.versions[0]
  const title = today.status === 'awaiting_lead_review' ? 'Waiting for lead review' : `Report submitted${first ? ` at ${formatTime(first.timestamp)}` : ''}`
  return <ReportView report={today} title={title} notice={notice} onUpdate={onUpdate} onApprove={() => setToday((report) => approveAsLead(report))}/>
}
