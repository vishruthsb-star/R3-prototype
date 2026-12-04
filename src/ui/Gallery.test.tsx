import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as ui from './components'
import Gallery from './Gallery'
import gallerySource from './Gallery.tsx?raw'

const markup = renderToStaticMarkup(<Gallery/>)
const components = Object.entries(ui).filter(([, value]) => typeof value === 'function').map(([name]) => name)

describe('component gallery', () => {
  it('shows every exported component', () => {
    expect(components.length).toBeGreaterThanOrEqual(21)
    for (const name of components) expect(gallerySource, `${name} is missing from the gallery`).toContain(`<${name}`)
  })

  it('renders without throwing and with a section per component group', () => {
    for (const title of ['StepHeader', 'SegmentedAnswer', 'OptionList', 'ChoiceList', 'ToggleTile', 'TextField', 'TextArea', 'NumberField', 'ChipPicker', 'QuestionCard', 'StopWorkPanel and FlagBanner', 'StatusPill', 'SectionCard', 'BottomActionBar', 'Card', 'ActionButton and NavButton', 'Toast', 'PhotoPicker']) {
      expect(markup, title).toContain(`aria-label="${title}"`)
    }
  })

  it('shows the states that matter: nothing selected, selected, blocked, error, disabled', () => {
    expect(markup).toContain('aria-checked="false"')          // unanswered options exist (no defaults)
    expect(markup).toContain('aria-checked="true"')           // and selected ones
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).toContain('aria-disabled="true"')          // a blocked primary button
    expect(markup).toContain('Still needed: Site, Project and 2 more.')
    expect(markup).toContain('role="alert"')                  // stop work and field errors
    expect(markup).toContain('role="status"')                 // flag banner
    expect(markup).toContain('Enter a name to add this person.')
    expect(markup).toMatch(/<button[^>]*role="radio"[^>]*disabled/)   // an unavailable choice
  })

  it('renders all four statuses, both toast variants and the photo with its Remove button', () => {
    for (const status of ['Complete', 'Needs attention', 'Incomplete', 'Not part of today’s work']) expect(markup).toContain(status)
    expect(markup).toContain('Added to your report')
    expect(markup).toContain('Hazard added to your report')
    expect(markup).toContain('Remove photo')
  })

  it('draws every control with Kendo markup, not our old raw elements', () => {
    expect(markup).toContain('k-button')
    expect(markup).toContain('k-textbox')
    expect(markup).toContain('k-textarea')
    expect(markup).toContain('k-progressbar')
  })
})
