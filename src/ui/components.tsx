import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from '@progress/kendo-react-buttons'
import { TextArea as KendoTextArea, TextBox } from '@progress/kendo-react-inputs'
import { ProgressBar, type ProgressBarHandle } from '@progress/kendo-react-progressbars'
import './kendo.scss'
import './components.css'

type YN = 'yes' | 'no' | 'na' | 'unanswered'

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
export function SegmentedAnswer({ value, onChange, hideNa = false, label }: { value: YN; onChange: (value: YN) => void; hideNa?: boolean; label?: string }) {
  const choices = (hideNa ? [['yes', 'Yes'], ['no', 'No']] : [['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']]) as [YN, string][]
  const keys = radioGroup(choices.length, choices.findIndex(([id]) => id === value), () => false, (index) => onChange(choices[index][0]))
  return (
    <div className={`ui-segmented${hideNa ? ' ui-segmented--two' : ''}`} role="radiogroup" aria-label={label}>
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
export function ChoiceList({ choices, value, onChange, label, className = 'ui-option' }: { choices: Choice[]; value?: string; onChange: (value: string) => void; label: string; className?: string }) {
  const keys = radioGroup(choices.length, choices.findIndex((choice) => choice.value === value), (index) => !!choices[index].disabled, (index) => onChange(choices[index].value))
  return (
    <div className="ui-options" role="radiogroup" aria-label={label}>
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
export function OptionList({ options, value, onChange, label }: { options: string[]; value?: string; onChange: (value: string) => void; label?: string }) {
  const keys = radioGroup(options.length, options.findIndex((option) => option === value), () => false, (index) => onChange(options[index]))
  return (
    <div className="ui-options" role="radiogroup" aria-label={label}>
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
export function ToggleTile({ options, values, onChange, label }: { options: string[]; values: string[]; onChange: (values: string[]) => void; label?: string }) {
  return (
    <div className="ui-tiles" role="group" aria-label={label}>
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
export function TextField({ label, value, onChange, helper, error, type = 'text', autoComplete }: { label: string; value: string; onChange: (value: string) => void; helper?: string; error?: string; type?: string; autoComplete?: string }) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <TextBox className="ui-field" value={value} valid={!error} onChange={(event) => onChange(String(event.value ?? ''))}
        inputAttributes={{ id, type, autoComplete, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy(id, helper, error) }}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p id={`${id}-error`} className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

/** Kendo: a Kendo TextArea with our <label for>, for the same reasons as TextField. */
export function TextArea({ label, value, onChange, helper, error }: Parameters<typeof TextField>[0]) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <KendoTextArea className="ui-field" id={id} rows={4} value={value} valid={!error} resizable="vertical" onChange={(event) => onChange(event.value)}
        aria-invalid={error ? true : undefined} ariaDescribedBy={describedBy(id, helper, error)}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p id={`${id}-error`} className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

export function ChipPicker({ options, values, onChange, text, onTextChange, label = 'Additional details (optional)', helper, multiline = false, chipsLabel }: { options: string[]; values: string[]; onChange: (values: string[]) => void; text: string; onTextChange: (value: string) => void; label?: string; helper?: string; multiline?: boolean; chipsLabel?: string }) {
  const Field = multiline ? TextArea : TextField
  return <><ToggleTile options={options} values={values} onChange={onChange} label={chipsLabel}/><Field label={label} value={text} onChange={onTextChange} helper={helper}/></>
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
 * Kept custom, styled with Kendo tokens (--ui-danger resolves to --kendo-color-error). The pinned Kendo packages have no
 * alert or banner component; Kendo's Notification is a separate package and is a fixed-position, auto-closing popup. A stop-work
 * panel must stay in the page, always visible, and be role="alert" with an icon and the words "Stop work" (DD-19, DD-22).
 * See docs/KENDO-MIGRATION-PLAN.md section 3.
 */
export function StopWorkPanel({ text }: { text: string }) {
  return <div className="ui-panel ui-stop" role="alert"><strong><span aria-hidden="true">⛔</span> Stop work</strong><br />{text}</div>
}

/**
 * Kept custom, styled with Kendo tokens (--ui-warning resolves to --kendo-color-warning). Same reasons as StopWorkPanel: no Kendo
 * banner component in the pinned packages, and it must stay inline in the page as a role="status" live region with an icon and
 * words, not a popup (DD-19).
 */
export function FlagBanner({ heading, text }: { heading: string; text: string }) {
  return <div className="ui-flag" role="status"><strong><span aria-hidden="true">⚠</span> {heading}</strong><br />{text}</div>
}

/**
 * Kept custom, styled with Kendo tokens (border and radius). Kendo's Card is a plain styled div. This is a <section> with a label
 * and an optional info disclosure (aria-expanded / aria-controls) whose accessibility is tested, so Card would add no behaviour.
 * Its info button is a Kendo Button.
 */
export function QuestionCard({ label, info, children }: { label: string; info?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const infoId = useId()
  return (
    <section className="ui-question">
      <div className="ui-question-head">
        <strong className="ui-label">{label}</strong>
        {info && <Button className="ui-info" rounded="full" aria-expanded={open} aria-controls={infoId} aria-label={`More about: ${label}`} onClick={() => setOpen(!open)}>i</Button>}
      </div>
      {open && <p id={infoId} className="ui-help">{info}</p>}
      {children}
    </section>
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
 * Fixed bottom bar. A blocked primary button stays focusable (aria-disabled) so it can explain itself:
 * pressing it moves focus to the reason, announced as an alert (DD-17).
 *
 * Kendo: both buttons are Kendo Buttons. Never pass Kendo's `disabled` prop here: it sets the native attribute, removes the
 * button from the tab order and so cannot explain itself (verified in docs/KENDO-SPIKE-RESULTS.md, item 1). Kendo's theme has
 * no [aria-disabled] styling, so the blocked look comes from our own rule in components.css.
 */
export function BottomActionBar({ label, back, onBack, onNext, disabled, reason }: { label: string; back: string; onBack: () => void; onNext: () => void; disabled?: boolean; reason?: string }) {
  const reasonId = useId()
  const reasonRef = useRef<HTMLParagraphElement>(null)
  const [pressedFor, setPressedFor] = useState<string | null>(null)
  const blocked = !!disabled
  const text = blocked && reason ? reason : ''
  return (
    <footer className="ui-bottom">
      <p id={reasonId} ref={reasonRef} tabIndex={-1} className="ui-reason" role={blocked && pressedFor === text && text ? 'alert' : undefined} aria-live={pressedFor === text && text ? undefined : 'polite'}>{text}</p>
      <Button className="ui-button" size="large" fillMode="outline" onClick={onBack}>{back}</Button>
      <Button className="ui-primary ui-button" size="large" themeColor="primary" aria-disabled={blocked || undefined} aria-describedby={text ? reasonId : undefined}
        onClick={() => { if (!blocked) return onNext(); setPressedFor(text); window.setTimeout(() => reasonRef.current?.focus(), 0) }}>{label}</Button>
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
 * Kept custom, styled with Kendo tokens. Kendo's Notification (kendo-react-notification, not a dependency) is a stacked,
 * fixed-position popup that closes itself. This is an inline, sticky confirmation inside a live region that the screen owns
 * (DD-18): it must be in the reading order, announced politely and stay until the screen clears it.
 */
export function Toast({ show, text = 'Added to your report' }: { show: boolean; text?: string }) {
  return show ? <div className="ui-toast" aria-live="polite"><span aria-hidden="true">✓</span> {text}</div> : null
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
 * Kendo: a Kendo Button (outline look from components.css) holding a title, a StatusPill and a detail line. Kendo's Card is not
 * interactive by itself. Kendo wraps a Button's children in <span class="k-button-text">, so the grid layout is applied to that span.
 */
export function SectionCard({ title, status, detail, onClick }: { title: string; status: Parameters<typeof StatusPill>[0]['status']; detail?: string; onClick: () => void }) {
  return <Button className="ui-section" onClick={onClick}><strong>{title}</strong><StatusPill status={status}/>{detail && <span className="ui-section-detail">{detail}</span>}</Button>
}
