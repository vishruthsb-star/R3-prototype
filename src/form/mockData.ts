import type { CrewMember, HazardRecord, Profile, Project, Report, Version } from './types'

export const demoProfile: Profile = { id: 'john', fullName: 'John Briggs', company: 'DLB Associates', email: 'jbriggs@dlbassociates.com', role: 'Field worker', trade: 'Electrical', department: 'Field Services', defaultSites: ['Data Center Site A', 'Data Center Site B'], signedUp: true }
export const sites = ['Data Center Site A', 'Data Center Site B']
export const projects: Project[] = [
  { id: 'hall-b', name: 'Hall B Fit-out', siteId: sites[0], client: 'Northwind Cloud', location: 'Building 2, Hall B', cityState: 'Ashburn, VA', emergencyContact: 'Site Security, (571) 555-0142', clientRepresentative: 'Dana Ortiz, Facilities Manager', leadEngineer: 'Priya Natarajan', facilityOwner: 'Northwind Cloud' },
  { id: 'hall-a', name: 'Hall A Commissioning', siteId: sites[1], client: 'Northwind Cloud', location: 'Building 1, Hall A', cityState: 'Ashburn, VA', emergencyContact: 'Site Security, (571) 555-0142', clientRepresentative: 'Dana Ortiz, Facilities Manager', leadEngineer: 'Priya Natarajan', facilityOwner: 'Northwind Cloud' },
]
export const employeeDirectory: CrewMember[] = [
  { id: 'john', name: 'John Briggs', company: 'DLB Associates', email: 'jbriggs@dlbassociates.com', role: 'Field technician' }, { id: 'maria', name: 'Maria Lopez', company: 'DLB Associates', role: 'Electrician' }, { id: 'aditi', name: 'Aditi Shah', company: 'Contractor', role: 'Safety lead' }, { id: 'dean', name: 'Dean Foster', company: 'DLB Associates', role: 'Lead engineer' }, { id: 'lena', name: 'Lena Park', company: 'DLB Associates', role: 'Controls technician' }, { id: 'omar', name: 'Omar Reed', company: 'DLB Associates', role: 'Mechanical technician' }, { id: 'jules', name: 'Jules Kim', company: 'DLB Associates', role: 'Commissioning engineer' }, { id: 'sam', name: 'Sam Patel', company: 'DLB Associates', role: 'Field technician' },
]
export const lastCrew = employeeDirectory.slice(0, 3)
const localISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** The last `count` working days before today, newest first. */
const workdays = (count: number) => { const days: string[] = []; const d = new Date(); while (days.length < count) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0 && d.getDay() !== 6) days.push(localISO(d)) } return days }
export const emptyReport = (date = localISO(new Date())): Report => ({ id: crypto.randomUUID(), date, status: 'draft', answers: {}, crew: [], competentPeople: {}, hazards: [], pendingTasks: [], versions: [], comments: '', certification: 'unanswered', flagAcknowledgement: 'unanswered', askLeadReview: false, photos: [] })
/**
 * Five previous working days, newest first. Every report has at least two versions so "what changed during the day" always has an answer:
 * Version 1 the morning submit, Version 2 a work-area change, and on alternate days a Version 3 that resolves the morning hazard.
 */
export const previousReports: Report[] = workdays(5).map((date, index) => {
  const hazard: HazardRecord = {
    id: `historic-${index}`, category: index % 2 ? 'Electrical and stored energy' : 'Access and walkways',
    whatWhere: index % 2 ? 'Temporary power connection at Hall B switchgear' : 'Loose floor tile near rack row 14',
    mitigationChips: ['Barriers'], mitigationText: 'Area marked and lead notified.', canMitigate: 'yes', notified: ['My lead'], urgency: 'Routine concern',
  }
  const report = emptyReport(date)
  report.status = 'submitted'
  report.crew = lastCrew
  report.answers = { site: 'Data Center Site A', project: 'Hall B Fit-out', 'work-area': 'Hall B · Level 1', 'work-type': 'Installation', 'plan-of-day': 'Install cable tray in Hall B' }
  report.hazards = [hazard]
  const snapshot = () => ({ ...structuredClone(report), versions: [] })
  const versions: Version[] = [{ number: 1, timestamp: `${date}T08:30:00`, summary: 'Morning report submitted', changes: ['Report submitted'], snapshot: snapshot() }]
  report.answers['work-area'] = 'Hall B · Level 2'
  versions.push({ number: 2, timestamp: `${date}T10:48:00`, summary: 'Work area changed: Hall B · Level 2', changes: ['Work area changed: Hall B · Level 2'], snapshot: snapshot() })
  if (index % 2 === 0) {
    report.hazards = [{ ...hazard, resolved: true, resolutionNote: 'Repaired', resolvedAt: `${date}T14:05:00` }]
    versions.push({ number: 3, timestamp: `${date}T14:05:00`, summary: `Hazard resolved: ${hazard.whatWhere}`, changes: [`Hazard resolved: ${hazard.whatWhere}`], snapshot: snapshot() })
  }
  report.versions = versions
  return report
})
