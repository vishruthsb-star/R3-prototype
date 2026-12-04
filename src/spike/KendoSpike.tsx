/**
 * THROWAWAY. Tests the items docs/KENDO-MIGRATION-PLAN.md marks "unverified". Not imported by the app.
 * Open it at /R3-prototype/spike.html?kendo-spike=1 (add &premium=1 for the licensing positive control, &override=1 for our colour overrides).
 */
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import '@progress/kendo-theme-default/dist/all.css'
import { Button, ButtonGroup, ChipList, SegmentedControl } from '@progress/kendo-react-buttons'
import { Checkbox, NumericTextBox, RadioGroup, Switch, TextArea, TextBox } from '@progress/kendo-react-inputs'
import { BottomNavigation, Card, CardBody, CardHeader, CardTitle, Stepper } from '@progress/kendo-react-layout'
import { ProgressBar } from '@progress/kendo-react-progressbars'
import { Dialog } from '@progress/kendo-react-dialogs'
import { fileTxtIcon, homeIcon, userIcon } from '@progress/kendo-svg-icons'

const PremiumControls = lazy(() => import('./PremiumControls'))
const params = new URLSearchParams(window.location.search)

/* Our override layer, as the plan proposes it. Only applied inside .ours so the theme-only controls stay comparable. */
const css = `
:root { font-family: system-ui, sans-serif; }
body { margin: 0; }
.spike { padding: 16px; font-size: 17px; line-height: 1.45; color: #15232d; }
.spike section { border: 2px solid #60717c; border-radius: 8px; padding: 12px; margin: 0 0 16px; }
.spike h2 { font-size: 18px; margin: 0 0 8px; }
.spike p { margin: 4px 0; }
.spike .row { display: grid; gap: 8px; }
.ours .k-button { min-height: 56px; min-width: 56px; font-size: 1.0625rem; }
.ours [aria-disabled=true] { opacity: .55; cursor: not-allowed; }
.ours :focus-visible { outline: 3px solid #005a9c; outline-offset: 2px; }
.ours .ui-reason:focus { outline: 3px solid #005a9c; outline-offset: 2px; }
.nav64 .k-bottom-nav-item { min-height: 64px; }
${params.get('override') === '1' ? ':root { --kendo-color-primary: #005a9c; --kendo-color-border: #60717c; --kendo-color-border-alt: #60717c; --kendo-color-subtle: #334955; --kendo-color-on-app-surface: #15232d; }' : ''}
`

/** Item 1: our blocked Continue, built on a Kendo Button that is aria-disabled instead of disabled. */
function BlockedContinue() {
  const reasonId = useId()
  const reasonRef = useRef<HTMLParagraphElement>(null)
  const [blocked, setBlocked] = useState(true)
  const [pressedFor, setPressedFor] = useState<string | null>(null)
  const [next, setNext] = useState(0)
  const [blockedPresses, setBlockedPresses] = useState(0)
  const [nativeDisabledClicks, setNativeDisabledClicks] = useState(0)
  const reason = 'Still needed: Site, Project and 2 more.'
  const text = blocked ? reason : ''
  const alerting = blocked && pressedFor === text && !!text
  return (
    <section id="s1" className="ours" aria-label="Item 1">
      <h2>1. Blocked Continue (Kendo Button, aria-disabled)</h2>
      <footer data-testid="bar" className="row">
        <p id={reasonId} ref={reasonRef} tabIndex={-1} className="ui-reason" role={alerting ? 'alert' : undefined} aria-live={alerting ? undefined : 'polite'} data-testid="reason">{text}</p>
        <Button data-testid="continue" themeColor="primary" size="large" aria-disabled={blocked || undefined} aria-describedby={text ? reasonId : undefined}
          onClick={() => { if (blocked) { setBlockedPresses((n) => n + 1); setPressedFor(text); window.setTimeout(() => reasonRef.current?.focus(), 0); return } setNext((n) => n + 1) }}>Continue</Button>
        <Button data-testid="toggle" size="large" onClick={() => setBlocked((b) => !b)}>Toggle blocked</Button>
        <Button data-testid="native-disabled" size="large" disabled onClick={() => setNativeDisabledClicks((n) => n + 1)}>Control: Kendo disabled prop</Button>
      </footer>
      <p data-testid="counts">next={next} blockedPresses={blockedPresses} nativeDisabledClicks={nativeDisabledClicks}</p>
    </section>
  )
}

/** Item 2: ProgressBar and aria-valuetext. */
function Progress() {
  const refB = useRef<{ element: HTMLDivElement | null } | null>(null)
  const [step, setStep] = useState(5)
  useEffect(() => { refB.current?.element?.setAttribute('aria-valuetext', `Step ${step} of 6`) }, [step])
  const passThrough = { 'aria-valuetext': 'Step 5 of 6' } as Record<string, string>
  return (
    <section id="s2" aria-label="Item 2">
      <h2>2. ProgressBar</h2>
      <p>A. aria-valuetext passed as a prop</p>
      <div data-testid="pbA"><ProgressBar value={5} min={0} max={6} ariaLabel="Report progress" labelVisible={false} {...passThrough} /></div>
      <p>B. aria-valuetext set on the element after mount</p>
      <div data-testid="pbB"><ProgressBar ref={refB as never} value={step} min={0} max={6} tabIndex={-1} ariaLabel="Report progress" labelVisible={false} /><Button data-testid="pb-next" onClick={() => setStep((n) => Math.min(6, n + 1))}>Next step</Button></div>
      <p>C. visible label component</p>
      <div data-testid="pbC"><ProgressBar value={5} min={0} max={6} ariaLabel="Report progress" label={() => <span>Step 5 of 6</span>} /></div>
      <p>D. the same data, our own markup, for comparison</p>
      <div data-testid="pbD" role="progressbar" aria-label="Report progress" aria-valuetext="Step 5 of 6" aria-valuenow={5} aria-valuemin={1} aria-valuemax={6} style={{ height: 10, background: '#dce4e8', borderRadius: 999 }}><span style={{ display: 'block', width: '83%', height: '100%', background: '#005a9c', borderRadius: 'inherit' }} /></div>
    </section>
  )
}

/** Item 3: BottomNavigation. */
function Navigation() {
  const [selected, setSelected] = useState(0)
  const items = [{ text: 'Home', svgIcon: homeIcon }, { text: 'Reports', svgIcon: fileTxtIcon }, { text: 'Profile', svgIcon: userIcon }].map((item, index) => ({ ...item, selected: index === selected }))
  return (
    <section id="s3" aria-label="Item 3">
      <h2>3. BottomNavigation</h2>
      <p>A. default, sticky, horizontal flow</p>
      <div data-testid="navA" style={{ position: 'relative', height: 120, overflow: 'auto', border: '1px dashed #60717c' }}>
        <BottomNavigation items={items} positionMode="sticky" itemFlow="vertical" onSelect={(event) => setSelected(event.itemIndex)} />
      </div>
      <p>B. with a 64px override on the items</p>
      <div data-testid="navB" className="nav64" style={{ position: 'relative', height: 120, overflow: 'auto', border: '1px dashed #60717c' }}>
        <BottomNavigation items={items} positionMode="sticky" itemFlow="vertical" onSelect={(event) => setSelected(event.itemIndex)} />
      </div>
    </section>
  )
}

/** Item 4: relative colour tokens. The probes use the derived tokens directly. */
function ThemeProbe() {
  return (
    <section id="s4" aria-label="Item 4">
      <h2>4. Theme tokens</h2>
      <div data-testid="probe-primary" style={{ background: 'var(--kendo-color-primary)', height: 20 }} />
      <div data-testid="probe-primary-hover" style={{ background: 'var(--kendo-color-primary-hover)', height: 20 }} />
      <div data-testid="probe-primary-active" style={{ background: 'var(--kendo-color-primary-active)', height: 20 }} />
      <div data-testid="probe-primary-subtle" style={{ background: 'var(--kendo-color-primary-subtle)', height: 20 }} />
      <div data-testid="probe-on-primary" style={{ background: 'var(--kendo-color-primary)', color: 'var(--kendo-color-on-primary)', height: 20 }}>on-primary</div>
      <div data-testid="probe-on-app-surface" style={{ background: 'var(--kendo-color-app-surface)', color: 'var(--kendo-color-on-app-surface)', height: 20 }}>on-app-surface</div>
      <Button data-testid="solid-primary" themeColor="primary" fillMode="solid">Solid primary</Button>
      <div style={{ height: 8 }} />
      <Button data-testid="btn-lg-theme" size="large">Large (theme only)</Button>
    </section>
  )
}

/** Item 5 (and sizes): every free component the plan intends to use. No licence key is configured. */
function FreeComponents() {
  const [dialog, setDialog] = useState(params.get('dialog') === '1')
  return (
    <section id="s5" aria-label="Item 5" className="ours">
      <h2>5. Free components only</h2>
      <div className="row" data-testid="free">
        <Button size="medium" data-testid="btn-md">Button medium</Button>
        <Button size="large" data-testid="btn-lg">Button large</Button>
        <ButtonGroup><Button>One</Button><Button>Two</Button></ButtonGroup>
        <ChipList defaultData={[{ text: 'Chip A' }, { text: 'Chip B' }]} selection="multiple" />
        <SegmentedControl items={[{ value: 'yes', text: 'Yes' }, { value: 'no', text: 'No' }]} />
        <Checkbox label="Checkbox" />
        <RadioGroup data={[{ label: 'Radio one', value: '1' }, { label: 'Radio two', value: '2' }]} />
        <Switch />
        <TextBox placeholder="TextBox" data-testid="textbox" />
        <TextArea placeholder="TextArea" />
        <NumericTextBox placeholder="NumericTextBox" />
        <Card><CardHeader><CardTitle>Card</CardTitle></CardHeader><CardBody>Card body</CardBody></Card>
        <Stepper items={[{ label: 'One' }, { label: 'Two' }]} value={0} />
        <Button onClick={() => setDialog(true)}>Open Dialog</Button>
      </div>
      {dialog && <Dialog title="Dialog" onClose={() => setDialog(false)}>Dialog content</Dialog>}
    </section>
  )
}

export default function KendoSpike() {
  return (
    <main className="spike" data-spike-ready="true">
      <style>{css}</style>
      <h1 style={{ fontSize: 22 }}>Kendo spike</h1>
      <BlockedContinue />
      <Progress />
      <Navigation />
      <ThemeProbe />
      <FreeComponents />
      {['1', 'import'].includes(params.get('premium') ?? '') && <Suspense fallback={null}><PremiumControls /></Suspense>}
    </main>
  )
}
