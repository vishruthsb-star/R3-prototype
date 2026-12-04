import type { Trade } from './types'

export type AnswerType = 'yesNoNa' | 'yesNo' | 'multiSelect' | 'option' | 'number' | 'text' | 'crewPicker'
export interface Question { id: string; label: string; infoText?: string; answerType: AnswerType; options?: string[]; hazardWhen?: 'yes' | 'no'; stopWork?: boolean; required?: boolean; minLength?: number }
export interface WalkCategory { id: string; label: string; infoText: string; alwaysAsked: boolean; screening?: Question; questions: Question[]; mitigationChips: string[]; competentPicker?: { id: string; label: string; flag: string }; tradePriority?: Trade[] }
export interface FormStep { id: string; label: string; alwaysAsked: boolean; questions: Question[] }
const yn = (id: string, label: string, hazardWhen?: 'yes' | 'no', stopWork = false): Question => ({ id, label, answerType: 'yesNoNa', hazardWhen, stopWork, required: true })

export const formSteps: FormStep[] = [
  { id: 'site-project', label: 'Site and project', alwaysAsked: true, questions: [
    // [DLB]
    { id: 'site', label: 'Site', answerType: 'option', required: true },
    // [DLB] [MOCK]
    { id: 'project', label: 'Project', answerType: 'option', options: ['Hall B Fit-out', 'Hall A Commissioning'], required: true },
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
    { id: 'same-crew', label: 'Same crew as your last report?', answerType: 'yesNo', required: true },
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
    { id: 'plan-of-day', label: 'Plan of the day', infoText: 'If the plan changes later, use Update report.', answerType: 'text', required: true, minLength: 10 },
  ] },
  { id: 'ppe', label: 'PPE', alwaysAsked: true, questions: [
    // [DLB] [RESEARCH: DD-09]
    { id: 'ppe-have', label: 'What PPE do you have with you today?', answerType: 'multiSelect', required: true },
    // [DLB] [RESEARCH: DD-09]
    { id: 'ppe-missing', label: 'What are you missing?', answerType: 'multiSelect', required: true },
  ] },
]

export const walkCategories: WalkCategory[] = [
  { id: 'access', label: 'Access and walkways', infoText: 'Access and travel paths around the work area.', alwaysAsked: true, questions: [
    // [DLB]
    yn('access-problems', 'Are there access problems? (Elevated, poor footing)', 'yes'), yn('travel-obstructions', 'Are there travel path obstructions? (Debris, tools)', 'yes'), yn('weather', 'Is there inclement weather?', 'yes'), yn('outdoors', 'Does work take place outdoors?', 'yes'), yn('floor-coverings', 'Are floor coverings removed?', 'yes'), yn('barriers', 'Are there work area barriers in place?', 'no'), yn('cords', 'Did you examine extension cords for damage and place them to avoid tripping hazards?', 'no'),
  ], mitigationChips: ['Signage', 'Barriers', 'Specific PPE', 'Cord covers', 'Housekeeping'] },
  { id: 'environment', label: 'Lighting, air and noise', infoText: 'Conditions in the space that make it harder or riskier to work: light, air, noise and things you could hit.', alwaysAsked: true, questions: [
    // [DLB]
    yn('lighting', 'Are there lighting issues? (Dark areas, excessive glare)', 'yes'), yn('ventilation', 'Is there poor ventilation? (Inert gases, airborne pathogens, etc.)', 'yes'), yn('striking', 'Are there head and body striking hazards?', 'yes'), yn('sharp-edges', 'Are there any sharp edges? (Mechanical or other)', 'yes'), yn('noise', 'Are there elevated noise levels or excessive vibration?', 'yes'),
  ], mitigationChips: ['Barriers', 'Tape', 'Signage', 'Temporary lighting', 'Specific accessibility tools/keys'] },
]
const screened = (id: string, label: string, questions: Question[], mitigationChips: string[], competentPicker?: WalkCategory['competentPicker'], tradePriority?: Trade[]): WalkCategory => ({ id, label, infoText: label, alwaysAsked: false, screening: { id: `${id}-screening`, label, answerType: 'option', options: ["Part of today's work", "Not part of today's work"], required: true }, questions, mitigationChips, competentPicker, tradePriority })
walkCategories.push(
  screened('energy', 'Are there any energy hazards? (Electric, shock, x-ray, heat)', [
    // [DLB]
    { id: 'energy-types', label: 'Energy types to isolate', answerType: 'multiSelect', options: ['Electrical', 'Stored energy', 'Mechanical', 'Hydraulic', 'Pneumatic'], required: true },
    yn('individual-lock', 'Does each company person have an individual lock and tag, per NFPA 70E?', 'no'), yn('isolation-confirmed', 'Has each competent person confirmed the isolation process and identified the switching operator/contractor?', 'no'), yn('loto-competent', 'Is the employee assigned to LOTO designated competent per company standards?', 'no'), yn('loto-guidelines', "If not competent in LOTO, is the employee following the GC / Energy Marshal's guidelines?", 'no'), yn('testing-aware', 'Did you confirm the site is aware of electrical testing/inspection and that the area will be kept clear by the energy marshal / GC?', 'no'), yn('danger-barriers', 'Did you confirm proper danger barriers and signage are set up per NFPA 70E?', 'no', true), yn('backfeed', 'Did you confirm all secondary power sources or backfeed hazards are identified and mitigated? (Generators, ATSs, etc.)', 'no'), yn('neta-tests', 'Did you confirm all NETA or contractor electrical tests on this or connected equipment? (Hi-pot, insulation resistance, VLF, primary injection)', 'no'), yn('loto-ldl', "Has the LOTO and LDL process been established for today's work?", 'no', true),
  ], ['Pre-work safety meeting', 'LOTO', 'Signage', 'Barriers', 'Specific PPE', 'Isolation'], { id: 'loto-competent-people', label: 'LOTO competent employees', flag: 'No LOTO competent person on site' }, ['Electrical']),
  screened('arc-flash', 'Are you working within an arc flash boundary?', [
    // [DLB]
    yn('arc-suit', 'Is an arc flash suit being used today?', 'no'), yn('arc-suit-condition', 'Is the arc flash suit in good working condition? (Face shield clear, stitching, fasteners and gloves in good shape)', 'no'), yn('arc-suit-rated', 'Are all parts of the arc flash suit properly rated for the work?', 'no', true), yn('arc-boundaries', 'Have proper arc flash boundaries been established?', 'no'), yn('arc-competent', 'Is the employee assigned to arc flash work designated competent per company standards?', 'no'),
  ], [], { id: 'arc-competent-people', label: 'Arc flash competent employees', flag: 'No arc flash competent person on site' }, ['Electrical']),
  screened('chemicals', 'Are there any chemical hazards? (Solvents, acids, caustics, etc.)', [yn('chemical-exposure', 'Will employees be exposed to or work near these materials?', 'yes'), yn('sds', 'Are safety data sheets (SDS) available for all hazardous materials?', 'no')], ['SDS present', 'Material removal', 'Material isolation', 'Ventilation']),
  screened('height', 'Will you be working at an elevated height? (Roof, elevated platform, etc.)', [yn('fall-trained', 'Are you trained in fall protection?', 'no', true), yn('fall-plan', 'Are you creating or implementing a fall protection plan or procedure?', 'no')], []),
  screened('confined', 'Are you working in a confined space?', [yn('supervisor-notified', 'Was a supervisor notified?', 'no'), { id: 'permit-required', label: 'Is a permit required?', answerType: 'yesNoNa', required: true }, yn('confined-competent', 'Is the employee assigned to confined space work designated competent per company standards?', 'no')], [], { id: 'confined-competent-people', label: 'Confined space competent employees', flag: 'No confined space competent person on site' }),
  screened('trenches', 'Is there a trench present?', [yn('trench-competent', 'Is there a competent person on site?', 'no'), yn('trench-evaluated', 'Has the site been evaluated today by the competent person?', 'no'), { id: 'trench-depth', label: 'Depth of trench', answerType: 'option', options: ['Under 4 ft', '4 to 5 ft', '5 to 20 ft', 'Over 20 ft'], required: true }, yn('trench-exits', 'Are ladders or other exits placed every 25 ft or less?', 'no')], []),
  // [RESEARCH: Session 1]
  { id: 'other', label: 'Other hazards', infoText: 'Found something else?', alwaysAsked: true, questions: [], mitigationChips: [] },
)
export const alwaysAskedSections = [...formSteps.filter((step) => step.alwaysAsked).map((step) => step.id), ...walkCategories.filter((category) => category.alwaysAsked).map((category) => category.id)]
export const orderedCategories = (trade: Trade) => { const priority = walkCategories.filter((c) => c.tradePriority?.includes(trade)); return [...walkCategories.filter((c) => c.alwaysAsked), ...priority, ...walkCategories.filter((c) => !c.alwaysAsked && !priority.includes(c))] }
