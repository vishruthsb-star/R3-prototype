import { useEffect, useId, useRef, useState, type ComponentProps, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from '@progress/kendo-react-buttons'
import { TextArea as KendoTextArea, TextBox } from '@progress/kendo-react-inputs'
import { Card as KendoCard, CardBody } from '@progress/kendo-react-layout'
import { ProgressBar, type ProgressBarHandle } from '@progress/kendo-react-progressbars'
import { useChrome } from './chrome'
import './kendo.scss'
import './components.css'

type YN = 'yes' | 'no' | 'na' | 'unanswered'

/**
 * A red asterisk after a required label (--ui-danger, well over 4.5:1). aria-hidden; the words "required" are visually hidden but
 * part of the accessible name, and the control carries aria-required (DD-17, DD-22).
 */
export function RequiredMark() { return <><span className="ui-req" aria-hidden="true"> *</span><span className="ui-sr"> required</span></> }
/** "* Required" legend at the top of a screen that has required questions. */
export function RequiredLegend() { return <p className="ui-legend"><span className="ui-req" aria-hidden="true">*</span> Required</p> }
/** The inline message under an unanswered required question once Continue was pressed. Icon plus words; it disappears when the question is answered. */
export function MissingNote({ show }: { show: boolean }) {
  const { attempted } = useChrome()
  return show && attempted ? <p className="ui-missing" role="status"><span aria-hidden="true">⚠</span> Answer this question to continue</p> : null
}
/**
 * The link at the top-left of every report-flow screen: a Kendo link Button, 56px high and at least 80px wide. On steps 1-6 and the
 * Walk overview it is "Back to home" (`toHome`); on deeper screens it is "Back" and runs the screen's own onBack.
 */
export function ReportTopBar({ toHome }: { toHome?: () => void }) {
  const { goBack } = useChrome()
  return <div className="report-top"><Button className="report-back" fillMode="link" onClick={toHome ?? goBack}><span aria-hidden="true">‹</span> {toHome ? 'Back to home' : 'Back'}</Button></div>
}
const groupLabel = (label: string | undefined, required?: boolean) => (required && label ? `${label} (required)` : label)

/**
 * Kendo: the button every screen uses for an action that is not an answer (Edit, Remove, Add, Update report, ...).
 * It is a Kendo Button with our look (.ui-button: 56px target, 2px border). `primary` is the one filled action on a screen.
 * Screens used to hand-build these as <button className="ui-button">; one component keeps their size, focus ring and Kendo
 * markup identical everywhere. Everything else a Kendo Button accepts (aria-*, disabled, fillMode, rounded) passes through.
 */
export function ActionButton({ primary = false, className = '', ...props }: ComponentProps<typeof Button> & { primary?: boolean }) {
  return <Button className={`ui-button${primary ? ' ui-primary' : ''}${className ? ` ${className}` : ''}`} themeColor={primary ? 'primary' : undefined} {...props}/>
}

/**
 * Kendo: one tab of the primary navigation (bottom bar on phones, left rail from 900px). A Kendo Button (not fillMode="flat": that mode forces its background and shadow with !important, which would block the current-tab bar); the current tab
 * is exposed with aria-current="page" and shown with a bar and bold text, not colour alone (DD-20, DD-22).
 */
export function NavButton({ current, children, onClick }: { current: boolean; children: ReactNode; onClick: () => void }) {
  return <Button className="ui-nav-item" aria-current={current ? 'page' : undefined} onClick={onClick}>{children}</Button>
}

/**
 * Kendo: the one card. Static and tappable cards share Kendo's Card look exactly as the installed Default theme defines it
 * (docs/CARD-STYLING.md): background --kendo-color-surface-alt, 1px border in --kendo-color-border, radius
 * --kendo-border-radius-lg, body padding --kendo-spacing-4, and no shadow (the theme sets none). Replaces every hand-built
 * bordered box (.step-card, .final-card, .ui-question, .ui-section, panels and banners).
 *
 * - Static: a Kendo Card (div.k-card) around a CardBody. Pass `label` or `labelledBy` to make it a named region, or `role`
 *   (alert, status, alertdialog, article, group) when it must be announced that way.
 * - Tappable: the same Kendo Card whose only child is one Kendo Button that fills it, so the WHOLE card is a real <button> with an
 *   accessible name (its text), at least 56px high, with a visible chevron or indicator and a focus ring drawn inside the card
 *   (the card clips its overflow, as Kendo's does). Not a div with a click handler. `expanded` adds aria-expanded for a disclosure.
 * - `tone` tints the card (warning, danger, success, info) from Kendo's colour tokens. A tone is never the only signal: callers keep
 *   an icon and words inside (DD-19, DD-22). The Default theme defines no coloured Card types, so these are ours.
 */
type CardTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success'
interface CardCommon { tone?: CardTone; className?: string; children: ReactNode }
type StaticCardProps = CardCommon & Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className' | 'onClick'> & { tappable?: false; label?: string; labelledBy?: string }
type TappableCardProps = CardCommon & { tappable: true; onClick: () => void; disabled?: boolean; expanded?: boolean; indicator?: ReactNode; pressed?: boolean; focused?: boolean }
export function Card(props: StaticCardProps | TappableCardProps) {
  const tone = props.tone ?? 'neutral'
  const cls = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ')
  if (props.tappable) {
    const { onClick, disabled, expanded, indicator = '›', pressed, focused, className, children } = props
    return (
      <KendoCard className={cls('ui-card ui-card--tappable', `ui-card--${tone}`, className)}>
        <Button className={cls('ui-card-action', pressed && 'k-active', focused && 'is-focused')} fillMode="flat" disabled={disabled} aria-expanded={expanded} onClick={onClick}>
          <span className="ui-card-main">{children}</span>
          <span className="ui-card-chevron" aria-hidden="true">{indicator}</span>
        </Button>
      </KendoCard>
    )
  }
  const { label, labelledBy, className, children, role, ...rest } = props
  const attributes: Record<string, unknown> = { ...rest }
  delete attributes.tone
  delete attributes.tappable
  return (
    <KendoCard className={cls('ui-card', `ui-card--${tone}`, className)} role={role ?? (label || labelledBy ? 'region' : undefined)} aria-label={label} aria-labelledby={labelledBy} {...attributes}>
      <CardBody>{children}</CardBody>
    </KendoCard>
  )
}


/**
 * Gallery and tests only: a stock Kendo Card with none of our classes. It is the ground truth the static Card is compared with
 * (tests/cards.spec.ts): same box-shadow, border, radius, padding and background, computed in the browser.
 */
export function KendoReferenceCard({ children }: { children: ReactNode }) {
  return <KendoCard><CardBody>{children}</CardBody></KendoCard>
}

/**
 * Kendo: a bar with one full-width primary action, pinned directly above the bottom navigation (Home). Same bar, border and
 * safe-area padding as BottomActionBar, so the two look alike; a Kendo Button at 56px with a centred label (DD-05, DD-20).
 */
export function PrimaryActionBar({ label, onClick }: { label: string; onClick: () => void }) {
  return <div className="ui-bottom ui-bottom--single"><ActionButton primary size="large" onClick={onClick}>{label}</ActionButton></div>
}

/**
 * Keyboard behaviour for a group of role="radio" buttons: one tab stop (the checked one, or the first), arrow keys
 * move and select, disabled choices are skipped.
 */
function radioGroup(count: number, selected: number, disabled: (index: number) => boolean, pick: (index: number) => void) {
  const enabled = Array.from({ length: count }, (_, i) => i).filter((i) => !disabled(i))
  const stop = selected >= 0 && !disabled(selected) ? selected : enabled[0]
  return {
    tabIndex: (index: number) => (index === stop ? 0 : -1),
    onKeyDown: (event: KeyboardEvent<HTMLElement>, index: number) => {
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
      if (!forward && !backward) return
      event.preventDefault()
      if (!enabled.length) return
      const at = enabled.indexOf(index)
      const next = enabled[(at + (forward ? 1 : enabled.length - 1)) % enabled.length]
      pick(next)
      event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=radio]')[next]?.focus()
    },
  }
}

/**
 * Kendo: each choice is a Kendo Button carrying role="radio". Kendo's SegmentedControl was not used because it renders
 * role="group" with aria-pressed (not a radiogroup), joins the segments with no gap (DD-05 needs 8px), and whether it can start
 * with nothing selected (DD-04) is unverified. Kendo Buttons forward role, aria-checked, tabIndex and onKeyDown to the <button>,
 * so our radio semantics and roving-tabindex keyboard handling (radioGroup above) stay exactly as tested. The check mark is
 * our own aria-hidden glyph next to the text, never colour alone. See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function SegmentedAnswer({ value, onChange, hideNa = false, label, required }: { value: YN; onChange: (value: YN) => void; hideNa?: boolean; label?: string; required?: boolean }) {
  const choices = (hideNa ? [['yes', 'Yes'], ['no', 'No']] : [['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']]) as [YN, string][]
  const keys = radioGroup(choices.length, choices.findIndex(([id]) => id === value), () => false, (index) => onChange(choices[index][0]))
  return (
    <div className={`ui-segmented${hideNa ? ' ui-segmented--two' : ''}`} role="radiogroup" aria-label={groupLabel(label, required)} aria-required={required || undefined}>
      {choices.map(([id, text], index) => (
        <Button key={id} className="ui-button" role="radio" aria-checked={value === id} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(id)}>{value === id && <span aria-hidden="true">✓ </span>}{text}</Button>
      ))}
    </div>
  )
}

export interface Choice { value: string; label: string; description?: string; disabled?: boolean }

/**
 * A single-choice list of large options, each with an optional description.
 *
 * Kendo: each option is a Kendo Button with role="radio". Kendo's RadioGroup (native radios in a role="radiogroup" list) was
 * considered and is the fallback if native form semantics are ever needed, but its radio is 20px and we need a full-width 56px
 * card holding a title and a description, which means hiding the input and restyling the label. A Button keeps the card look and
 * the exact radio semantics and arrow-key behaviour we already test. Kendo's own `disabled` prop is right here: an unavailable
 * choice should leave the tab order (radioGroup skips it). See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function ChoiceList({ choices, value, onChange, label, className = 'ui-option', required }: { choices: Choice[]; value?: string; onChange: (value: string) => void; label: string; className?: string; required?: boolean }) {
  const keys = radioGroup(choices.length, choices.findIndex((choice) => choice.value === value), (index) => !!choices[index].disabled, (index) => onChange(choices[index].value))
  return (
    <div className="ui-options" role="radiogroup" aria-label={groupLabel(label, required)} aria-required={required || undefined}>
      {choices.map((choice, index) => (
        <Button key={choice.value} className={className} role="radio" aria-checked={value === choice.value} disabled={choice.disabled} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(choice.value)}>
          <strong>{value === choice.value && <span aria-hidden="true">✓ </span>}{choice.label}</strong>
          {choice.description && <span>{choice.description}</span>}
        </Button>
      ))}
    </div>
  )
}

/** Kendo: same as ChoiceList (Kendo Buttons with role="radio"), for a plain list of strings. */
export function OptionList({ options, value, onChange, label, required }: { options: string[]; value?: string; onChange: (value: string) => void; label?: string; required?: boolean }) {
  const keys = radioGroup(options.length, options.findIndex((option) => option === value), () => false, (index) => onChange(options[index]))
  return (
    <div className="ui-options" role="radiogroup" aria-label={groupLabel(label, required)} aria-required={required || undefined}>
      {options.map((option, index) => (
        <Button key={option} className="ui-option" role="radio" aria-checked={value === option} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(option)}>{value === option && <span aria-hidden="true">✓ </span>}{option}</Button>
      ))}
    </div>
  )
}

/**
 * Kendo: each tile is a Kendo Button, `togglable` with a controlled `selected`, so the group is a plain role="group" of toggle
 * buttons. Both props are required: Kendo computes aria-pressed as `togglable ? state : (ariaPressed || undefined)`, so without
 * `togglable` an unselected tile gets no aria-pressed at all (caught by Gallery.test.tsx). Kendo's ChipList (selection="multiple") was not used: it renders a listbox of options, which
 * would change how every PPE, "who was told" and chip control is announced, and its chips are about 26px (DD-05 needs 56px).
 * The state shows as a check or circle glyph plus the text, never colour alone. See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function ToggleTile({ options, values, onChange, label, required }: { options: string[]; values: string[]; onChange: (values: string[]) => void; label?: string; required?: boolean }) {
  return (
    <div className="ui-tiles" role="group" aria-label={groupLabel(label, required)}>
      {options.map((option) => {
        const selected = values.includes(option)
        return (
          <Button className="ui-tile" togglable selected={selected} key={option} onClick={() => onChange(selected ? values.filter((item) => item !== option) : [...values, option])}>
            <span className="ui-icon" aria-hidden="true">{selected ? '✓' : '○'}</span>{option}
          </Button>
        )
      })}
    </div>
  )
}

/** The ids of the helper and error paragraphs that actually exist, so aria-describedby never points at a missing element. */
const describedBy = (id: string, helper?: string, error?: string) => [helper && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

/**
 * Kendo: the control is a Kendo TextBox. TextBox has no label prop, so the visible <label for> stays ours and the TextBox's
 * inner <input> gets the matching id through inputAttributes (DD-22). Kendo's own sizes top out near 42px, so components.css
 * stretches the box to 56px (DD-05). See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function TextField({ label, value, onChange, helper, error, type = 'text', autoComplete, required, missing }: { label: string; value: string; onChange: (value: string) => void; helper?: string; error?: string; type?: string; autoComplete?: string; required?: boolean; missing?: boolean }) {
  const id = useId()
  const lacking = required && (missing ?? !value.trim())
  return (
    <div data-required-missing={lacking || undefined}>
      <label className="ui-label" htmlFor={id}>{label}{required && <RequiredMark/>}</label>
      <TextBox className="ui-field" value={value} valid={!error} onChange={(event) => onChange(String(event.value ?? ''))}
        inputAttributes={{ id, type, autoComplete, 'aria-required': required || undefined, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy(id, helper, error) }}/>
      <MissingNote show={!!lacking}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p id={`${id}-error`} className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

/** Kendo: a Kendo TextArea with our <label for>, for the same reasons as TextField. */
export function TextArea({ label, value, onChange, helper, error, required, missing }: Parameters<typeof TextField>[0]) {
  const id = useId()
  const lacking = required && (missing ?? !value.trim())
  return (
    <div data-required-missing={lacking || undefined}>
      <label className="ui-label" htmlFor={id}>{label}{required && <RequiredMark/>}</label>
      <KendoTextArea className="ui-field" id={id} rows={4} value={value} valid={!error} resizable="vertical" onChange={(event) => onChange(event.value)}
        aria-required={required || undefined} aria-invalid={error ? true : undefined} ariaDescribedBy={describedBy(id, helper, error)}/>
      <MissingNote show={!!lacking}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p id={`${id}-error`} className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

export function ChipPicker({ options, values, onChange, text, onTextChange, label = 'Additional details (optional)', helper, multiline = false, chipsLabel, required, missing }: { options: string[]; values: string[]; onChange: (values: string[]) => void; text: string; onTextChange: (value: string) => void; label?: string; helper?: string; multiline?: boolean; chipsLabel?: string; required?: boolean; missing?: boolean }) {
  const Field = multiline ? TextArea : TextField
  return <><ToggleTile options={options} values={values} onChange={onChange} label={chipsLabel}/><Field label={label} value={text} onChange={onTextChange} helper={helper} required={required} missing={missing}/></>
}

/**
 * Kendo: a Kendo TextBox with the unit as its suffix. Kendo's NumericTextBox was rejected: it parses and formats the value and
 * commits on blur, but our rule needs the raw typed string at every keystroke (partial input such as "4." must survive).
 * inputMode="decimal" gives the numeric keypad. See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function NumberField({ label, value, onChange, unit }: { label: string; value: string; onChange: (value: string) => void; unit: string }) {
  const id = useId()
  const Unit = () => <strong id={`${id}-unit`} className="ui-unit">{unit}</strong>
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <TextBox className="ui-field ui-number" value={value} onChange={(event) => onChange(String(event.value ?? ''))} suffix={Unit}
        inputAttributes={{ id, inputMode: 'decimal', 'aria-describedby': `${id}-unit` }}/>
    </div>
  )
}

/**
 * Kendo: a danger-tone Card. The pinned Kendo packages have no alert or banner component (Kendo's Notification is a popup), so the
 * panel is a Card kept in the page, role="alert", with the icon, the words "Stop work" and the strong danger border on its start edge.
 * It never relies on colour or shadow alone (DD-19, DD-22).
 * See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function StopWorkPanel({ text }: { text: string }) {
  return <Card tone="danger" role="alert" className="ui-stop"><strong><span aria-hidden="true">⛔</span> Stop work</strong><br />{text}</Card>
}

/**
 * Kendo: a warning-tone Card, role="status", inline in the page (not a popup), with the icon and words (DD-19).
 */
export function FlagBanner({ heading, text }: { heading: string; text: string }) {
  return <Card tone="warning" role="status" className="ui-flag"><strong><span aria-hidden="true">⚠</span> {heading}</strong><br />{text}</Card>
}

/**
 * Kendo: a Card around a label, an optional info disclosure (aria-expanded / aria-controls, a Kendo Button) and the answer control.
 */
export function QuestionCard({ label, info, children, required, missing }: { label: string; info?: string; children: ReactNode; required?: boolean; missing?: boolean }) {
  const [open, setOpen] = useState(false)
  const infoId = useId()
  return (
    <Card data-required-missing={required && missing ? true : undefined}>
      <div className="ui-question-head">
        <strong className="ui-label">{label}{required && <RequiredMark/>}</strong>
        {info && <Button className="ui-info" rounded="full" aria-expanded={open} aria-controls={infoId} aria-label={`More about: ${label}`} onClick={() => setOpen(!open)}>i</Button>}
      </div>
      {open && <p id={infoId} className="ui-help">{info}</p>}
      {children}
      <MissingNote show={!!(required && missing)}/>
    </Card>
  )
}

/**
 * Kendo: the bar is a Kendo ProgressBar (verified in docs/KENDO-SPIKE-RESULTS.md, item 2). Two things it does not do by itself:
 * it does not accept aria-valuetext as a prop, so "Step X of 6" is set on its element through the ref; and it is a tab stop by
 * default, so tabIndex={-1} (our bar was never focusable). The heading and the "Step X of 6" and "Next:" text stay ours.
 */
export function StepHeader({ title, step, next }: { title: string; step: number; next: string }) {
  const bar = useRef<ProgressBarHandle>(null)
  useEffect(() => { bar.current?.element?.setAttribute('aria-valuetext', `Step ${step} of 6`) }, [step])
  return (
    <header>
      <h1 data-screen-heading tabIndex={-1}>{title}</h1>
      <p>Step {step} of 6</p>
      <ProgressBar ref={bar} className="ui-progress" ariaLabel="Report progress" min={1} max={6} value={step} tabIndex={-1} labelVisible={false} animation={false}/>
      <p><strong>Next: {next}</strong></p>
    </header>
  )
}

/**
 * Fixed bottom bar: the primary button, full width and 56px, or (steps 2-6, `withBack`) a Back button a third wide and the primary
 * button beside it with an 8px gap. Back runs the `onBack` each screen passes, with no validation; deeper screens also reach it
 * through the top-left link (ReportTopBar). A blocked button stays focusable (aria-disabled, faded); pressing it scrolls to the first unanswered
 * required question ([data-required-missing]), focuses it and lets its inline message appear (DD-17). Screens whose blocked state
 * has no such question get the same message here instead. `back` and `reason` are accepted and ignored so screens need no change.
 *
 * Kendo: a Kendo Button. Never pass Kendo's `disabled` prop: it sets the native attribute, removes the button from the tab order and
 * so cannot be pressed to jump to the missing answer (docs/KENDO-SPIKE-RESULTS.md, item 1). The faded look is our own rule.
 */
export function BottomActionBar({ label, onBack, onNext, disabled, withBack }: { label: string; back?: string; onBack: () => void; onNext: () => void; disabled?: boolean; reason?: string; withBack?: boolean }) {
  const chrome = useChrome()
  const [noTarget, setNoTarget] = useState(false)
  const blocked = !!disabled
  const { setBack } = chrome
  useEffect(() => { setBack(onBack) })
  const press = () => {
    if (!blocked) return onNext()
    chrome.setAttempted()
    setNoTarget(!document.querySelector('[data-required-missing]'))
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>('[data-required-missing]')
      if (!target) return
      target.scrollIntoView({ block: 'center' })
      const control = target.querySelector<HTMLElement>('input, textarea, [role=radio][tabindex="0"], button:not([disabled])') ?? target
      if (control === target) target.tabIndex = -1
      control.focus({ preventScroll: true })
    }, 0)
  }
  return (
    <footer className={`ui-bottom${withBack ? '' : ' ui-bottom--single'}`}>
      {blocked && chrome.attempted && noTarget && <p className="ui-missing ui-reason" role="alert"><span aria-hidden="true">⚠</span> Answer this question to continue</p>}
      {withBack && <Button className="ui-button" size="large" fillMode="outline" onClick={onBack}>Back</Button>}
      <Button className="ui-primary ui-button" size="large" themeColor="primary" aria-disabled={blocked || undefined} onClick={press}>{label}</Button>
    </footer>
  )
}

/**
 * StatusPill is kept custom, styled with Kendo tokens. Kendo's Chip is an interactive control (focusable, aria-pressed or
 * aria-selected); a status is static text. Kendo's static Badge lives in kendo-react-indicators, which is not a dependency.
 * Each status is an icon plus words, never colour alone (DD-18, DD-22). The tints are hand-picked and verified at 7:1; Kendo's
 * derived -subtle colours differ slightly and are not used yet.
 */
const pillKinds = { Complete: 'complete', 'Needs attention': 'attention', Incomplete: 'incomplete', 'Not part of today’s work': 'skipped' } as const
const pillIcons = { Complete: '✓', 'Needs attention': '⚠', Incomplete: '!', 'Not part of today’s work': '—' } as const
export function StatusPill({ status }: { status: keyof typeof pillKinds }) {
  return <span className={`ui-status ui-${pillKinds[status]}`}><span aria-hidden="true">{pillIcons[status]}</span> {status}</span>
}

/**
 * Kendo: a success-tone Card with a check and words, inline and sticky inside a live region the screen owns (DD-18). Kendo's
 * Notification (kendo-react-notification, not a dependency) is a fixed-position popup that closes itself; this must stay in the
 * reading order, be announced politely and stay until the screen clears it.
 */
export function Toast({ show, text = 'Added to your report' }: { show: boolean; text?: string }) {
  return show ? <Card tone="success" className="ui-toast" aria-live="polite"><strong><span aria-hidden="true">✓</span> {text}</strong></Card> : null
}

/**
 * Kept custom (native <input type="file" capture="environment">), styled with Kendo tokens. Kendo's Upload and FileSelect are in
 * another package and bring a file list and async-upload UI we do not need; the camera "capture" attribute needs the native
 * input. Only the Remove button is a Kendo Button.
 */
export function PhotoPicker({ value, onChange }: { value?: string; onChange: (value?: string) => void }) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>Photo</label>
      <input className="ui-file" id={id} type="file" accept="image/png,image/jpeg" capture="environment" onChange={(event) => {
        const file = event.target.files?.[0]
        if (!file) return onChange()
        const reader = new FileReader()
        reader.onload = () => onChange(String(reader.result))
        reader.readAsDataURL(file)
      }}/>
      {value && <><img className="ui-photo" src={value} alt="Selected hazard"/><Button className="ui-button" onClick={() => onChange()}>Remove photo</Button></>}
    </div>
  )
}

/**
 * Kendo: a tappable Card (the whole card is one Kendo Button with a chevron) holding a title, a StatusPill and a detail line.
 */
export function SectionCard({ title, status, detail, onClick }: { title: string; status: Parameters<typeof StatusPill>[0]['status']; detail?: string; onClick: () => void }) {
  return <Card tappable onClick={onClick}><strong>{title}</strong><StatusPill status={status}/>{detail && <span className="ui-section-detail">{detail}</span>}</Card>
}
