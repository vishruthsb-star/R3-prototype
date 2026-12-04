import { useState, type ReactNode } from 'react'
import { ActionButton, BottomActionBar, Card, MissingNote, ReportTopBar, RequiredLegend, RequiredMark, KendoReferenceCard, NavButton, PrimaryActionBar, ChipPicker, ChoiceList, FlagBanner, NumberField, OptionList, PhotoPicker, QuestionCard, SectionCard, SegmentedAnswer, StatusPill, StepHeader, StopWorkPanel, TextArea, TextField, Toast, ToggleTile } from './components'

/**
 * Development-only gallery (open /?gallery=1). Every component in components.tsx appears here in every state it can be in,
 * so a restyle or a change of the underlying library can be checked by eye in one place. Fixed states use no-op handlers;
 * the "Live" examples are interactive.
 */

type Answer = 'yes' | 'no' | 'na' | 'unanswered'
const noop = () => undefined
const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const statuses = ['Complete', 'Needs attention', 'Incomplete', 'Not part of today’s work'] as const

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="gallery-section" aria-label={title}><h2>{title}</h2>{children}</section>
}
function State({ label, children }: { label: string; children: ReactNode }) {
  return <div className="gallery-state"><h3>{label}</h3>{children}</div>
}

function LiveSegmented({ hideNa }: { hideNa?: boolean }) {
  const [value, setValue] = useState<Answer>('unanswered')
  return <SegmentedAnswer label={hideNa ? 'Live: Yes or No' : 'Live: Yes, No or N/A'} hideNa={hideNa} value={value} onChange={setValue}/>
}
function LiveTiles() {
  const [values, setValues] = useState<string[]>([])
  return <ToggleTile label="Live: tiles" options={['Hard hat', 'Safety glasses', 'Gloves']} values={values} onChange={setValues}/>
}
function LiveOptions() {
  const [value, setValue] = useState<string>()
  return <OptionList label="Live: options" options={['Data Center Site A', 'Data Center Site B']} value={value} onChange={setValue}/>
}
function LiveField() {
  const [text, setText] = useState('')
  return <TextField label="Live: type here" value={text} onChange={setText} helper="Saves on every keystroke."/>
}
function LivePicker({ multiline }: { multiline?: boolean }) {
  const [chips, setChips] = useState<string[]>([])
  const [text, setText] = useState('')
  return <ChipPicker multiline={multiline} chipsLabel={multiline ? 'Live: multiline examples' : 'Live: examples'} options={['Signage', 'Barriers']} values={chips} onChange={setChips} text={text} onTextChange={setText} label={multiline ? 'Live: notes' : 'Live: details'}/>
}
function LivePhoto() {
  const [photo, setPhoto] = useState<string>()
  return <PhotoPicker value={photo} onChange={setPhoto}/>
}
function LiveCard() {
  const [open, setOpen] = useState(false)
  return <><Card tappable expanded={open} indicator={open ? '▴' : '▾'} onClick={() => setOpen(!open)}>Version 2 · 9:41 AM · Update saved</Card>{open && <p className="ui-help" role="status">Hazard added: Open floor tile near rack row 14.</p>}</>
}
function LiveBar() {
  const [blocked, setBlocked] = useState(true)
  return (
    <>
      <BottomActionBar label="Continue" onBack={() => setBlocked(true)} onNext={noop} disabled={blocked}/>
      <ActionButton onClick={() => setBlocked((value) => !value)}>Toggle blocked</ActionButton>
    </>
  )
}

export default function Gallery() {
  return (
    <main className="ui ui-gallery">
      <h1>Component gallery</h1>

      <Section title="StepHeader">
        <State label="Step 1 of 6"><StepHeader title="Site and project" step={1} next="Crew on site today"/></State>
        <State label="Step 3 of 6"><StepHeader title="Plan of the day" step={3} next="PPE"/></State>
        <State label="Step 6 of 6"><StepHeader title="Review and submit" step={6} next="Submitted"/></State>
      </Section>

      <Section title="SegmentedAnswer">
        <State label="Yes / No / N/A: unanswered (no default)"><SegmentedAnswer label="Unanswered, three choices" value="unanswered" onChange={noop}/></State>
        <State label="Yes selected"><SegmentedAnswer label="Yes selected" value="yes" onChange={noop}/></State>
        <State label="No selected"><SegmentedAnswer label="No selected" value="no" onChange={noop}/></State>
        <State label="N/A selected"><SegmentedAnswer label="N/A selected" value="na" onChange={noop}/></State>
        <State label="Yes / No only: unanswered"><SegmentedAnswer hideNa label="Unanswered, two choices" value="unanswered" onChange={noop}/></State>
        <State label="Yes / No only: No selected"><SegmentedAnswer hideNa label="No selected, two choices" value="no" onChange={noop}/></State>
        <State label="Live"><LiveSegmented/><LiveSegmented hideNa/></State>
      </Section>

      <Section title="OptionList">
        <State label="Nothing selected (no default)"><OptionList label="Options, none selected" options={['Data Center Site A', 'Data Center Site B']} onChange={noop}/></State>
        <State label="One selected"><OptionList label="Options, one selected" options={['Data Center Site A', 'Data Center Site B']} value="Data Center Site B" onChange={noop}/></State>
        <State label="Live"><LiveOptions/></State>
      </Section>

      <Section title="ChoiceList">
        <State label="With descriptions, none selected"><ChoiceList label="Urgency, none selected" choices={[{ value: 'a', label: 'Routine concern', description: 'Needs correcting, no apparent immediate danger' }, { value: 'b', label: 'Prompt attention', description: 'Could expose someone if not addressed' }]} onChange={noop}/></State>
        <State label="One selected"><ChoiceList label="Urgency, one selected" value="b" choices={[{ value: 'a', label: 'Routine concern', description: 'Needs correcting, no apparent immediate danger' }, { value: 'b', label: 'Prompt attention', description: 'Could expose someone if not addressed' }]} onChange={noop}/></State>
        <State label="With an unavailable choice"><ChoiceList label="Update options" choices={[{ value: 'a', label: 'Plan changed', description: 'Update the plan of the day' }, { value: 'b', label: 'A hazard was resolved', description: 'No open hazards to resolve', disabled: true }]} onChange={noop}/></State>
      </Section>

      <Section title="ToggleTile">
        <State label="None selected (no default)"><ToggleTile label="Tiles, none selected" options={['Hard hat', 'Safety glasses', 'Gloves', 'Electrical rated gloves']} values={[]} onChange={noop}/></State>
        <State label="Some selected"><ToggleTile label="Tiles, some selected" options={['Hard hat', 'Safety glasses', 'Gloves', 'Electrical rated gloves']} values={['Hard hat', 'Gloves']} onChange={noop}/></State>
        <State label="All selected"><ToggleTile label="Tiles, all selected" options={['Hard hat', 'Safety glasses']} values={['Hard hat', 'Safety glasses']} onChange={noop}/></State>
        <State label="Live"><LiveTiles/></State>
      </Section>

      <Section title="TextField">
        <State label="Empty"><TextField label="Empty field" value="" onChange={noop}/></State>
        <State label="Filled, with helper"><TextField label="Filled field" value="Hall B Fit-out" helper="Shown under the field." onChange={noop}/></State>
        <State label="Error"><TextField label="Field with an error" value="" error="Enter a name to add this person." onChange={noop}/></State>
        <State label="Email type"><TextField label="Email field" type="email" autoComplete="email" value="pat@example.com" onChange={noop}/></State>
        <State label="Live"><LiveField/></State>
      </Section>

      <Section title="TextArea">
        <State label="Empty"><TextArea label="Empty text area" value="" onChange={noop}/></State>
        <State label="Filled, with helper"><TextArea label="Filled text area" value="Install cable tray in Hall B" helper="If the plan changes later, use Update report." onChange={noop}/></State>
        <State label="Error"><TextArea label="Text area with an error" value="" error="Add a short description." onChange={noop}/></State>
      </Section>

      <Section title="NumberField">
        <State label="Empty"><NumberField label="Operating voltage confirmed" unit="V" value="" onChange={noop}/></State>
        <State label="Filled"><NumberField label="Incident energy level identified" unit="cal/cm²" value="8.2" onChange={noop}/></State>
      </Section>

      <Section title="ChipPicker">
        <State label="Single line, nothing chosen"><ChipPicker chipsLabel="Examples, none chosen" options={['Signage', 'Barriers']} values={[]} onChange={noop} text="" onTextChange={noop}/></State>
        <State label="Single line, one chosen with text"><ChipPicker chipsLabel="Examples, one chosen" options={['Signage', 'Barriers']} values={['Barriers']} onChange={noop} text="Tape across the aisle" onTextChange={noop}/></State>
        <State label="Multiline"><ChipPicker multiline label="Plan of the day" helper="If the plan changes later, use Update report." chipsLabel="Plan examples" options={['Install cable tray…', 'Pull and terminate feeders…']} values={[]} onChange={noop} text="" onTextChange={noop}/></State>
        <State label="Live"><LivePicker/><LivePicker multiline/></State>
      </Section>

      <Section title="QuestionCard">
        <State label="Plain"><QuestionCard label="Are there work area barriers in place?"><SegmentedAnswer label="Barriers" value="unanswered" onChange={noop}/></QuestionCard></State>
        <State label="With an info button (tap to expand)"><QuestionCard label="Lighting, air and noise" info="Conditions in the space that make it harder or riskier to work: light, air, noise and things you could hit."><SegmentedAnswer label="Lighting" value="no" onChange={noop}/></QuestionCard></State>
      </Section>

      <Section title="StopWorkPanel and FlagBanner">
        <State label="Stop work"><StopWorkPanel text="Did you confirm proper danger barriers and signage? Contact the PM or Safety Director before continuing."/></State>
        <State label="Flagged for review"><FlagBanner heading="Flagged for review" text="Missing PPE: Hearing protection"/></State>
      </Section>

      <Section title="StatusPill">
        {statuses.map((status) => <State key={status} label={status}><StatusPill status={status}/></State>)}
      </Section>

      <Section title="SectionCard">
        {statuses.map((status) => <State key={status} label={status}><SectionCard title="Access and walkways" status={status} detail="2 of 7 answered" onClick={noop}/></State>)}
        <State label="Without a detail line"><SectionCard title="Trenches" status="Incomplete" onClick={noop}/></State>
      </Section>

      <Section title="BottomActionBar">
        <State label="Ready to continue"><BottomActionBar label="Continue" onBack={noop} onNext={noop}/></State>
        <State label="Blocked (faded, aria-disabled): pressing it jumps to the first unanswered required question"><BottomActionBar label="Continue" onBack={noop} onNext={noop} disabled/></State>
        <State label="One primary action (Home): Start report, Continue report or View today's report"><PrimaryActionBar label="Continue report" onClick={noop}/></State>
        <State label="Live"><LiveBar/></State>
      </Section>

      <Section title="Report chrome and required markers">
        <State label="Back link at the top-left of every report screen (56px high, 80px wide or more)"><ReportTopBar/></State>
        <State label="Legend and a required field (red asterisk, hidden word 'required', aria-required)"><RequiredLegend/><TextField label="Name" required value="" onChange={noop}/></State>
        <State label="A required label by itself"><strong className="ui-label">Plan of the day<RequiredMark/></strong></State>
        <State label="Inline message (shown after Continue was pressed; here it needs that context, so it renders nothing)"><MissingNote show/></State>
      </Section>

      <Section title="Card">
        <State label="Kendo reference (a stock Kendo Card, then ours below it)"><KendoReferenceCard><h3 className="ui-label">Kendo reference</h3><p>Same content, same card.</p></KendoReferenceCard><Card><h3 className="ui-label">Our static card</h3><p>Same content, same card.</p></Card></State>
        <State label="Static: Kendo Card look (shadow, radius and padding from the theme)"><Card label="Static card"><h3 className="ui-label">Today</h3><p>Last updated: 9:41 AM</p><p>1 hazard · 1 flag · 0 pending tasks</p></Card></State>
        <State label="Static tones: icon and words carry the state, the tint is extra">
          <Card tone="warning" role="status"><strong><span aria-hidden="true">⚠</span> Flagged for review</strong><br/>Immediate danger</Card>
          <Card tone="danger" role="alert"><strong><span aria-hidden="true">⛔</span> Stop work</strong><br/>Contact the PM or Safety Director before continuing.</Card>
          <Card tone="success"><strong><span aria-hidden="true">✓</span> Resolved</strong><br/>Tile replaced and area reopened.</Card>
          <Card tone="info"><strong>Hazard record</strong><br/>One hazard, clearly contained.</Card>
        </State>
        <State label="Tappable: one real button, chevron, 56px or more"><Card tappable onClick={noop}><strong>Access and walkways</strong><span className="ui-section-detail">0 of 7 answered</span></Card></State>
        <State label="Tappable: pressed"><Card tappable pressed onClick={noop}><strong>Lighting, air and noise</strong><span className="ui-section-detail">3 of 5 answered</span></Card></State>
        <State label="Tappable: focused (the ring is drawn inside the card)"><Card tappable focused onClick={noop}><strong>Electrical and stored energy</strong><span className="ui-section-detail">Nothing more to answer</span></Card></State>
        <State label="Tappable: disabled"><Card tappable disabled onClick={noop}><strong>Maria Lopez</strong><em>Already in your report</em></Card></State>
        <State label="Tappable: expandable (live)"><LiveCard/></State>
      </Section>

      <Section title="ActionButton and NavButton">
        <State label="ActionButton: default"><ActionButton onClick={noop}>Edit</ActionButton></State>
        <State label="ActionButton: primary"><ActionButton primary onClick={noop}>Update report</ActionButton></State>
        <State label="ActionButton: disabled"><ActionButton disabled onClick={noop}>Already in your report</ActionButton></State>
        <State label="ActionButton: link style"><ActionButton fillMode="link" className="review-link" onClick={noop}>Site and project</ActionButton></State>
        <State label="NavButton: the second tab is current">
          <nav className="final-nav" aria-label="Navigation example"><NavButton current={false} onClick={noop}>Home</NavButton><NavButton current onClick={noop}>Reports</NavButton><NavButton current={false} onClick={noop}>Profile</NavButton></nav>
        </State>
      </Section>

      <Section title="Toast">
        <State label="Default text"><Toast show/></State>
        <State label="Custom text"><Toast show text="Hazard added to your report"/></State>
        <State label="Hidden (renders nothing)"><Toast show={false}/><p className="ui-help">Nothing is shown above this line.</p></State>
      </Section>

      <Section title="PhotoPicker">
        <State label="No photo"><PhotoPicker onChange={noop}/></State>
        <State label="With a photo and the Remove button"><PhotoPicker value={pixel} onChange={noop}/></State>
        <State label="Live"><LivePhoto/></State>
      </Section>
    </main>
  )
}
