import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import './components.css'

type YN = 'yes' | 'no' | 'na' | 'unanswered'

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

export function SegmentedAnswer({ value, onChange, hideNa = false, label }: { value: YN; onChange: (value: YN) => void; hideNa?: boolean; label?: string }) {
  const choices = (hideNa ? [['yes', 'Yes'], ['no', 'No']] : [['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']]) as [YN, string][]
  const keys = radioGroup(choices.length, choices.findIndex(([id]) => id === value), () => false, (index) => onChange(choices[index][0]))
  return (
    <div className={`ui-segmented${hideNa ? ' ui-segmented--two' : ''}`} role="radiogroup" aria-label={label}>
      {choices.map(([id, text], index) => (
        <button key={id} className="ui-button" role="radio" aria-checked={value === id} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(id)}>{value === id && <span aria-hidden="true">✓ </span>}{text}</button>
      ))}
    </div>
  )
}

export interface Choice { value: string; label: string; description?: string; disabled?: boolean }

/** A single-choice list of large options, each with an optional description. */
export function ChoiceList({ choices, value, onChange, label, className = 'ui-option' }: { choices: Choice[]; value?: string; onChange: (value: string) => void; label: string; className?: string }) {
  const keys = radioGroup(choices.length, choices.findIndex((choice) => choice.value === value), (index) => !!choices[index].disabled, (index) => onChange(choices[index].value))
  return (
    <div className="ui-options" role="radiogroup" aria-label={label}>
      {choices.map((choice, index) => (
        <button key={choice.value} className={className} role="radio" aria-checked={value === choice.value} disabled={choice.disabled} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(choice.value)}>
          <strong>{value === choice.value && <span aria-hidden="true">✓ </span>}{choice.label}</strong>
          {choice.description && <span>{choice.description}</span>}
        </button>
      ))}
    </div>
  )
}

export function OptionList({ options, value, onChange, label }: { options: string[]; value?: string; onChange: (value: string) => void; label?: string }) {
  const keys = radioGroup(options.length, options.findIndex((option) => option === value), () => false, (index) => onChange(options[index]))
  return (
    <div className="ui-options" role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <button key={option} className="ui-option" role="radio" aria-checked={value === option} tabIndex={keys.tabIndex(index)} onKeyDown={(event) => keys.onKeyDown(event, index)} onClick={() => onChange(option)}>{value === option && <span aria-hidden="true">✓ </span>}{option}</button>
      ))}
    </div>
  )
}

export function ToggleTile({ options, values, onChange, label }: { options: string[]; values: string[]; onChange: (values: string[]) => void; label?: string }) {
  return (
    <div className="ui-tiles" role="group" aria-label={label}>
      {options.map((option) => {
        const selected = values.includes(option)
        return (
          <button className="ui-tile" aria-pressed={selected} key={option} onClick={() => onChange(selected ? values.filter((item) => item !== option) : [...values, option])}>
            <span className="ui-icon" aria-hidden="true">{selected ? '✓' : '○'}</span>{option}
          </button>
        )
      })}
    </div>
  )
}

export function TextField({ label, value, onChange, helper, error, type = 'text', autoComplete }: { label: string; value: string; onChange: (value: string) => void; helper?: string; error?: string; type?: string; autoComplete?: string }) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <input className="ui-field" id={id} type={type} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={helper || error ? `${id}-help` : undefined}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

export function TextArea({ label, value, onChange, helper, error }: Parameters<typeof TextField>[0]) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <textarea className="ui-field" id={id} rows={4} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={helper || error ? `${id}-help` : undefined}/>
      {helper && <p id={`${id}-help`} className="ui-help">{helper}</p>}
      {error && <p className="ui-error" role="alert">{error}</p>}
    </div>
  )
}

export function ChipPicker({ options, values, onChange, text, onTextChange, label = 'Additional details (optional)', helper, multiline = false, chipsLabel }: { options: string[]; values: string[]; onChange: (values: string[]) => void; text: string; onTextChange: (value: string) => void; label?: string; helper?: string; multiline?: boolean; chipsLabel?: string }) {
  const Field = multiline ? TextArea : TextField
  return <><ToggleTile options={options} values={values} onChange={onChange} label={chipsLabel}/><Field label={label} value={text} onChange={onTextChange} helper={helper}/></>
}

export function NumberField({ label, value, onChange, unit }: { label: string; value: string; onChange: (value: string) => void; unit: string }) {
  const id = useId()
  return (
    <div>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <div className="ui-number">
        <input className="ui-field" id={id} inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} aria-describedby={`${id}-unit`}/>
        <strong id={`${id}-unit`}>{unit}</strong>
      </div>
    </div>
  )
}

export function StopWorkPanel({ text }: { text: string }) {
  return <div className="ui-panel ui-stop" role="alert"><strong><span aria-hidden="true">⛔</span> Stop work</strong><br />{text}</div>
}

export function FlagBanner({ heading, text }: { heading: string; text: string }) {
  return <div className="ui-flag" role="status"><strong><span aria-hidden="true">⚠</span> {heading}</strong><br />{text}</div>
}

export function QuestionCard({ label, info, children }: { label: string; info?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const infoId = useId()
  return (
    <section className="ui-question">
      <div className="ui-question-head">
        <strong className="ui-label">{label}</strong>
        {info && <button className="ui-info" aria-expanded={open} aria-controls={infoId} aria-label={`More about: ${label}`} onClick={() => setOpen(!open)}>i</button>}
      </div>
      {open && <p id={infoId} className="ui-help">{info}</p>}
      {children}
    </section>
  )
}

export function StepHeader({ title, step, next }: { title: string; step: number; next: string }) {
  return (
    <header>
      <h1 data-screen-heading tabIndex={-1}>{title}</h1>
      <p>Step {step} of 6</p>
      <div className="ui-progress" role="progressbar" aria-label="Report progress" aria-valuetext={`Step ${step} of 6`} aria-valuenow={step} aria-valuemin={1} aria-valuemax={6}><span style={{ width: `${step / 6 * 100}%` }}/></div>
      <p><strong>Next: {next}</strong></p>
    </header>
  )
}

/**
 * Fixed bottom bar. A blocked primary button stays focusable (aria-disabled) so it can explain itself:
 * pressing it moves focus to the reason, announced as an alert (DD-17).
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
      <button className="ui-button" onClick={onBack}>{back}</button>
      <button className="ui-primary ui-button" aria-disabled={blocked || undefined} aria-describedby={text ? reasonId : undefined}
        onClick={() => { if (!blocked) return onNext(); setPressedFor(text); window.setTimeout(() => reasonRef.current?.focus(), 0) }}>{label}</button>
    </footer>
  )
}

const pillKinds = { Complete: 'complete', 'Needs attention': 'attention', Incomplete: 'incomplete', 'Not part of today’s work': 'skipped' } as const
const pillIcons = { Complete: '✓', 'Needs attention': '⚠', Incomplete: '!', 'Not part of today’s work': '—' } as const
export function StatusPill({ status }: { status: keyof typeof pillKinds }) {
  return <span className={`ui-status ui-${pillKinds[status]}`}><span aria-hidden="true">{pillIcons[status]}</span> {status}</span>
}

export function Toast({ show, text = 'Added to your report' }: { show: boolean; text?: string }) {
  return show ? <div className="ui-toast" aria-live="polite"><span aria-hidden="true">✓</span> {text}</div> : null
}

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
      {value && <><img className="ui-photo" src={value} alt="Selected hazard"/><button className="ui-button" onClick={() => onChange()}>Remove photo</button></>}
    </div>
  )
}

export function SectionCard({ title, status, detail, onClick }: { title: string; status: Parameters<typeof StatusPill>[0]['status']; detail?: string; onClick: () => void }) {
  return <button className="ui-section" onClick={onClick}><strong>{title}</strong><StatusPill status={status}/>{detail && <span className="ui-section-detail">{detail}</span>}</button>
}
