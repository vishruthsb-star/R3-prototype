import type { Project, Trade } from './types'

export type AnswerType = 'yesNoNa' | 'yesNo' | 'multiSelect' | 'option' | 'number' | 'text' | 'crewPicker'
export interface Question {
  id: string; label: string; infoText?: string; answerType: AnswerType; options?: string[]; hazardWhen?: 'yes' | 'no'; stopWork?: boolean; required?: boolean; minLength?: number
  /** Where the options come from when they are not fixed in the schema. */
  optionsFrom?: 'profileSites'
  /** Tappable example starters for a text answer (DD-12). The text itself always starts empty. */
  starters?: string[]
  /** Multi-select that lists only the items not chosen in another question. */
  excludesSelectedFrom?: string
  /** Label of the explicit "nothing applies" choice, so "none" is an answer and never a default (DD-04). */
  noneLabel?: string
  /** Short phrase for the "Still needed" sentence under a disabled Continue. Defaults to the label. */
  needs?: string
  /** Read-only content rendered straight after this question. */
  followedBy?: 'projectDetails'
}
/** `title` is the plain-language name (DD-08). `label` is the question or heading text from the DLB form. */
export interface WalkCategory { id: string; title: string; label: string; infoText?: string; alwaysAsked: boolean; screening?: Question; questions: Question[]; mitigationChips: string[]; competentPicker?: { id: string; label: string; flag: string }; tradePriority?: Trade[] }
export interface FormStep { id: string; label: string; alwaysAsked: boolean; questions: Question[] }
const yn = (id: string, label: string, hazardWhen?: 'yes' | 'no', stopWork = false): Question => ({ id, label, answerType: 'yesNoNa', hazardWhen, stopWork, required: true })

// [DLB] Gloves, Hearing protection, Safety boots, Electrical rated gloves, Fall protection harness. The rest are [MOCK] until ai2io sends the full list.
export const ppeOptions = ['Hard hat', 'Safety glasses', 'High-visibility vest', 'Gloves', 'Electrical rated gloves', 'Hearing protection', 'Safety boots', 'Fall protection harness']

/** Value stored in `ppe-missing` when the user taps the noneLabel option. An empty selection stays unanswered (DD-04). */
export const NONE_SELECTED = 'none'

export const formSteps: FormStep[] = [
  { id: 'site-project', label: 'Site and project', alwaysAsked: true, questions: [
    // [DLB]
    { id: 'site', label: 'Site', answerType: 'option', optionsFrom: 'profileSites', required: true },
    // [DLB] [MOCK]
    { id: 'project', label: 'Project', answerType: 'option', options: ['Hall B Fit-out', 'Hall A Commissioning'], required: true, followedBy: 'projectDetails' },
    // [DLB] [MOCK]
    { id: 'vehicle-access', label: 'Vehicle access', answerType: 'option', options: ['Standard access & parking', 'Restricted access', 'Escort required'], required: true },
    // [DLB]
    { id: 'facility-access', label: 'Facility access requirement', infoText: 'Badge, escort, key card…', answerType: 'text' },
    // [DLB]
    { id: 'emergency-vehicle-access', label: 'Emergency vehicle access', answerType: 'text' },
    // [DLB]
    { id: 'orientation-complete', label: 'Facility safety orientation completed?', answerType: 'yesNo', hazardWhen: 'no', required: true },
  ] },
  { id: 'crew', label: 'Crew on site today', alwaysAsked: true, questions: [
    // [RESEARCH: DD-11] [MOCK]
    { id: 'same-crew', label: 'Same crew as your last report?', answerType: 'crewPicker', required: true },
  ] },
  { id: 'plan', label: 'Plan of the day', alwaysAsked: true, questions: [
    // [DLB]
    { id: 'client-contact', label: 'Is client contact on site or available?', answerType: 'yesNo', hazardWhen: 'no', required: true },
    // [DLB]
    { id: 'crew-assignments', label: 'Were team/crew assignments given?', answerType: 'yesNo', hazardWhen: 'no', required: true },
    // [DLB]
    { id: 'scope-reviewed', label: 'Have you reviewed the scope of work / work plan?', answerType: 'yesNo', hazardWhen: 'no', required: true },
    // [RESEARCH] [MOCK]
    { id: 'work-area', label: 'Work area', answerType: 'option', options: ['Hall B · Level 1', 'Hall B · Level 2', 'Hall A · Level 1', 'Roof', 'Exterior yard'], required: true },
    // [RESEARCH]
    { id: 'work-type', label: 'Work type', answerType: 'option', options: ['Installation', 'Maintenance', 'Commissioning', 'Testing', 'Observation only'], required: true },
    // [DLB] [RESEARCH: DD-12]
    { id: 'plan-of-day', label: 'Plan of the day', infoText: 'If the plan changes later, use Update report.', answerType: 'text', required: true, minLength: 10, starters: ['Install cable tray…', 'Pull and terminate feeders…', 'Functional testing of…'] },
  ] },
  { id: 'ppe', label: 'PPE', alwaysAsked: true, questions: [
    // [DLB] [RESEARCH: DD-09]
    { id: 'ppe-have', label: 'What PPE do you have with you today?', answerType: 'multiSelect', options: ppeOptions, needs: 'The PPE you have', required: true },
    // [DLB] [RESEARCH: DD-09]
    { id: 'ppe-missing', label: 'What are you missing?', answerType: 'multiSelect', options: ppeOptions, excludesSelectedFrom: 'ppe-have', noneLabel: "I'm not missing anything", needs: "What you are missing, or \"I'm not missing anything\"", required: true },
  ] },
]

export const walkCategories: WalkCategory[] = [
  { id: 'access', title: 'Access and walkways', label: 'Access and walkways', infoText: 'Access and travel paths around the work area.', alwaysAsked: true, questions: [
    // [DLB]
    yn('access-problems', 'Are there access problems? (Elevated, poor footing)', 'yes'), yn('travel-obstructions', 'Are there travel path obstructions? (Debris, tools)', 'yes'), yn('weather', 'Is there inclement weather?', 'yes'), yn('outdoors', 'Does work take place outdoors?', 'yes'), yn('floor-coverings', 'Are floor coverings removed?', 'yes'), yn('barriers', 'Are there work area barriers in place?', 'no'), yn('cords', 'Did you examine extension cords for damage and place them to avoid tripping hazards?', 'no'),
  ], mitigationChips: ['Signage', 'Barriers', 'Specific PPE', 'Cord covers', 'Housekeeping'] },
  { id: 'environment', title: 'Lighting, air and noise', label: 'Lighting, air and noise', infoText: 'Conditions in the space that make it harder or riskier to work: light, air, noise and things you could hit.', alwaysAsked: true, questions: [
    // [DLB]
    yn('lighting', 'Are there lighting issues? (Dark areas, excessive glare)', 'yes'), yn('ventilation', 'Is there poor ventilation? (Inert gases, airborne pathogens, etc.)', 'yes'), yn('striking', 'Are there head and body striking hazards?', 'yes'), yn('sharp-edges', 'Are there any sharp edges? (Mechanical or other)', 'yes'), yn('noise', 'Are there elevated noise levels or excessive vibration?', 'yes'),
  ], mitigationChips: ['Barriers', 'Tape', 'Signage', 'Temporary lighting', 'Specific accessibility tools/keys'] },
]
const screened = (id: string, title: string, label: string, questions: Question[], mitigationChips: string[], competentPicker?: WalkCategory['competentPicker'], tradePriority?: Trade[]): WalkCategory => ({ id, title, label, alwaysAsked: false, screening: { id: `${id}-screening`, label, answerType: 'option', options: ["Part of today's work", "Not part of today's work"], required: true }, questions, mitigationChips, competentPicker, tradePriority })
walkCategories.push(
  screened('energy', 'Electrical and stored energy', 'Are there any energy hazards? (Electric, shock, x-ray, heat)', [
    // [DLB]
    { id: 'energy-types', label: 'Energy types to isolate', answerType: 'multiSelect', options: ['Electrical', 'Stored energy', 'Mechanical', 'Hydraulic', 'Pneumatic'], required: true },
    yn('individual-lock', 'Does each company person have an individual lock and tag, per NFPA 70E?', 'no'), yn('isolation-confirmed', 'Has each competent person confirmed the isolation process and identified the switching operator/contractor?', 'no'), yn('loto-competent', 'Is the employee assigned to LOTO designated competent per company standards?', 'no'), yn('loto-guidelines', "If not competent in LOTO, is the employee following the GC / Energy Marshal's guidelines?", 'no'), yn('testing-aware', 'Did you confirm the site is aware of electrical testing/inspection and that the area will be kept clear by the energy marshal / GC?', 'no'), yn('danger-barriers', 'Did you confirm proper danger barriers and signage are set up per NFPA 70E?', 'no', true), yn('backfeed', 'Did you confirm all secondary power sources or backfeed hazards are identified and mitigated? (Generators, ATSs, etc.)', 'no'), yn('neta-tests', 'Did you confirm all NETA or contractor electrical tests on this or connected equipment? (Hi-pot, insulation resistance, VLF, primary injection)', 'no'), yn('loto-ldl', "Has the LOTO and LDL process been established for today's work?", 'no', true),
  ], ['Pre-work safety meeting', 'LOTO', 'Signage', 'Barriers', 'Specific PPE', 'Isolation'], { id: 'loto-competent-people', label: 'LOTO competent employees', flag: 'No LOTO competent person on site' }, ['Electrical']),
  screened('arc-flash', 'Arc flash', 'Are you working within an arc flash boundary?', [
    // [DLB]
    yn('arc-suit', 'Is an arc flash suit being used today?', 'no'), yn('arc-suit-condition', 'Is the arc flash suit in good working condition? (Face shield clear, stitching, fasteners and gloves in good shape)', 'no'), yn('arc-suit-rated', 'Are all parts of the arc flash suit properly rated for the work?', 'no', true), yn('arc-boundaries', 'Have proper arc flash boundaries been established?', 'no'), yn('arc-competent', 'Is the employee assigned to arc flash work designated competent per company standards?', 'no'),
  ], [], { id: 'arc-competent-people', label: 'Arc flash competent employees', flag: 'No arc flash competent person on site' }, ['Electrical']),
  screened('chemicals', 'Chemicals', 'Are there any chemical hazards? (Solvents, acids, caustics, etc.)', [yn('chemical-exposure', 'Will employees be exposed to or work near these materials?', 'yes'), yn('sds', 'Are safety data sheets (SDS) available for all hazardous materials?', 'no')], ['SDS present', 'Material removal', 'Material isolation', 'Ventilation']),
  screened('height', 'Working at height', 'Will you be working at an elevated height? (Roof, elevated platform, etc.)', [yn('fall-trained', 'Are you trained in fall protection?', 'no', true), yn('fall-plan', 'Are you creating or implementing a fall protection plan or procedure?', 'no')], []),
  screened('confined', 'Confined space', 'Are you working in a confined space?', [yn('supervisor-notified', 'Was a supervisor notified?', 'no'), { id: 'permit-required', label: 'Is a permit required?', answerType: 'yesNoNa', required: true }, yn('confined-competent', 'Is the employee assigned to confined space work designated competent per company standards?', 'no')], [], { id: 'confined-competent-people', label: 'Confined space competent employees', flag: 'No confined space competent person on site' }),
  screened('trenches', 'Trenches', 'Is there a trench present?', [yn('trench-competent', 'Is there a competent person on site?', 'no'), yn('trench-evaluated', 'Has the site been evaluated today by the competent person?', 'no'), { id: 'trench-depth', label: 'Depth of trench', answerType: 'option', options: ['Under 4 ft', '4 to 5 ft', '5 to 20 ft', 'Over 20 ft'], required: true }, yn('trench-exits', 'Are ladders or other exits placed every 25 ft or less?', 'no')], []),
  // [RESEARCH: Session 1]
  { id: 'other', title: 'Other hazards', label: 'Other hazards', infoText: 'Found something else?', alwaysAsked: true, questions: [], mitigationChips: ['Signage', 'Barriers', 'Specific PPE', 'Housekeeping'] },
)
export const alwaysAskedSections = [...formSteps.filter((step) => step.alwaysAsked).map((step) => step.id), ...walkCategories.filter((category) => category.alwaysAsked).map((category) => category.id)]
export const orderedCategories = (trade: Trade) => { const priority = walkCategories.filter((c) => c.tradePriority?.includes(trade)); return [...walkCategories.filter((c) => c.alwaysAsked), ...priority, ...walkCategories.filter((c) => !c.alwaysAsked && !priority.includes(c))] }

export const totalSteps = 6
/** Names shown in the next-step preview. Steps 1-4 come from formSteps; 5 and 6 are built in later volumes. */
export const reportStepTitles = [...formSteps.map((step) => step.label), 'Walk the area', 'Review and submit']

/** Rows of the read-only Project details card (section 1). `call` makes the value a tap-to-call button. */
export const projectDetailFields: { label: string; key: keyof Project; call?: boolean }[] = [
  { label: 'Client', key: 'client' }, { label: 'Location', key: 'location' }, { label: 'City/State', key: 'cityState' },
  { label: 'Site emergency contact', key: 'emergencyContact', call: true }, { label: "Client's representative/title", key: 'clientRepresentative' },
  { label: 'Lead engineer', key: 'leadEngineer' }, { label: 'Facility/site owner', key: 'facilityOwner' },
]

/** Section 2 copy. */
export const crewCopy = {
  confirmYes: 'Yes, same crew', edit: 'Edit', add: 'Add person', remove: 'Remove',
  directoryHeading: 'Add person', search: 'Search DLB employees', outside: 'Add someone outside DLB',
  added: 'Added to your report', removed: 'Removed from your report',
}
/** Fields for "Add someone outside DLB". Name is required. */
export const outsidePersonFields = [
  { id: 'name', label: 'Name', required: true }, { id: 'company', label: 'Company' }, { id: 'email', label: 'Email' }, { id: 'role', label: 'Role' },
] as const

/** Categories asked in the walk, without the always-available Other hazards card. */
export const walkAreas = walkCategories.filter((category) => category.id !== 'other')
export const SCREENED_OUT = "Not part of today's work"
export const SCREENED_IN = "Part of today's work"

/** Section 5I category options for a hazard opened from "Found something else?". */
export const otherHazardCategories = ['Struck-by', 'Slip/trip/fall', 'Mobile equipment', 'Hot work', 'Housekeeping', 'Other']
/** Section 5.9. */
export const hazardWhoOptions = ['My lead', 'Project manager', 'Safety director', 'GC / energy marshal', 'Nobody yet']
// Urgency is a hypothesis from one walkthrough expert: to validate with ai2io.
export const urgencyOptions = [
  { value: 'Routine concern', description: 'Needs correcting, no apparent immediate danger' },
  { value: 'Prompt attention', description: 'Could expose someone if not addressed' },
  { value: 'Immediate danger', description: 'People may be exposed to a serious hazard now' },
] as const

/** Section 5D. Not asked in the morning report: it becomes a pending task on submit. */
export const arcFlashPreEntry = {
  id: 'arc-entry',
  title: 'Complete before entering the arc flash boundary',
  groups: [
    { label: 'Authorization', items: ['Energized work justified (LOTO not feasible)', 'Energized electrical work permit completed (if required)', 'Job safety analysis completed and reviewed', 'Pre-task briefing conducted', 'Qualified person verified (training current)'] },
    { label: 'Equipment and hazard assessment', items: ['Operating voltage confirmed (number, V)', 'Arc flash label present and legible', 'Incident energy level identified (number, cal/cm²)', 'Arc flash boundary distance identified (number, ft)', 'Shock protection boundaries identified', 'Available fault current verified (if applicable)', 'Equipment condition appears normal'] },
    { label: 'PPE verification', items: ['Arc-rated clothing (min cal rating, number)', 'Arc-rated face shield or hood', 'Hard hat (Class E if required)', 'Safety glasses (ANSI Z87.1)', 'Voltage-rated gloves (tested within 6 months)', 'Leather protectors over rubber gloves', 'Hearing protection', 'Leather footwear'] },
    { label: 'Tools and work controls', items: ['Insulated tools rated and inspected', 'Voltage tester verified (live-dead-live)', 'Test instruments CAT III/IV as required', 'Barricades at arc flash boundary', 'Warning signage posted', 'Class C fire extinguisher accessible', 'Stand to the side when operating disconnects', 'Body outside arc path', 'Conductive jewelry removed', 'No unqualified persons inside boundary', 'Dedicated safety watch assigned (if required)', 'Emergency response plan reviewed'] },
  ],
}

/** Section 6 wording. The DLB lines are kept as written. */
export const reviewCopy = {
  incomplete: 'The following sections are incomplete. Please complete these sections to submit the form.',
  unsafeHeading: 'Unsafe working conditions',
  acknowledge: 'I agree that I will contact the PM or Safety Director immediately after submitting this form for further instructions.',
  acknowledgeNote: 'In the real product, the PM and Safety Director are notified automatically.',
  certify: 'I certify that, to the best of my knowledge, the information provided is true and accurate.',
  askLead: 'Ask my lead to review first',
  askLeadNote: 'Demo only: you can approve it yourself as lead on the next screen.',
  approve: 'Approve as lead',
}

/** Section 7: what changed? Complete pending task only appears when a task is open. */
export const updateOptions = [
  { kind: 'area', label: 'Work area changed', description: 'New area, then a quick re-check' },
  { kind: 'hazard', label: 'Found a new hazard', description: 'Add a hazard record' },
  { kind: 'resolve', label: 'A hazard was resolved', description: 'Pick it and say how' },
  { kind: 'crew', label: 'Crew changed', description: 'Add or remove people' },
  { kind: 'plan', label: 'Plan changed', description: 'Update the plan of the day' },
  { kind: 'task', label: 'Complete pending task', description: 'For example the arc flash pre-entry authorization' },
] as const
/** Starters for a resolution note (DD-12). [MOCK] */
export const resolutionStarters = ['Repaired', 'Cleaned up', 'Barrier removed', 'Made safe', 'No longer present']
