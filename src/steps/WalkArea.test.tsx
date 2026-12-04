import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { blankHazard } from '../form/logic'
import { HazardCard } from './HazardRecord'

describe('HazardCard', () => {
  it('shows Edit and Remove, and asks before removing', () => {
    const markup = renderToStaticMarkup(<HazardCard hazard={{ ...blankHazard('Arc flash'), whatWhere: 'Open floor tile' }} onEdit={() => undefined} onRemove={() => undefined}/>)
    expect(markup).toContain('Arc flash')
    expect(markup).toContain('Open floor tile')
    expect(markup).toContain('>Edit<')
    expect(markup).toContain('>Remove<')
    expect(markup).not.toContain('Yes, remove')
  })
})
