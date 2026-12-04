export type AnswerValue = 'yes' | 'no' | 'na' | 'unanswered'
export type Answer = AnswerValue | string[] | string | number | null
export type ReportStatus = 'draft' | 'awaiting_lead_review' | 'submitted'
export type Role = 'Field worker' | 'Lead' | 'Observer'
export type Trade = 'Electrical' | 'Mechanical' | 'Controls' | 'Other'

export interface Profile { id: string; fullName: string; company: string; email: string; role: Role; trade: Trade; department: string; defaultSites: string[]; signedUp: boolean }
export interface CrewMember { id: string; name: string; company: string; email?: string; role: string }
export interface HazardRecord { id: string; category: string; whatWhere: string; mitigationChips: string[]; mitigationText: string; canMitigate: AnswerValue; notified: string[]; urgency: 'Routine concern' | 'Prompt attention' | 'Immediate danger' | 'unanswered'; photoDataURL?: string }
export interface Flag { id: string; kind: 'missing_ppe' | 'stop_work' | 'competent_person' | 'orientation' | 'immediate_danger' | 'cannot_mitigate' | 'hazard_answer'; message: string; sectionId: string; questionId?: string }
export interface PendingTask { id: string; title: string; sectionId: string; groups: { label: string; items: string[] }[]; complete: boolean }
export interface Version { number: number; timestamp: string; summary: string; snapshot: Report }
export interface Report { id: string; date: string; status: ReportStatus; answers: Record<string, Answer>; crew: CrewMember[]; competentPeople: Record<string, string[]>; hazards: HazardRecord[]; pendingTasks: PendingTask[]; versions: Version[]; comments: string; certification: AnswerValue; flagAcknowledgement: AnswerValue; askLeadReview: boolean; /** Form-wide photos from the review step. Optional so older saved drafts still load. */ photos?: string[] }
export interface Project { id: string; name: string; siteId: string; client: string; location: string; cityState: string; emergencyContact: string; clientRepresentative: string; leadEngineer: string; facilityOwner: string }
