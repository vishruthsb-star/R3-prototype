import { describe, expect, it } from 'vitest'
import { count } from './plural'

describe('count', () => {
  it('pluralizes correctly for 0, 1 and many', () => {
    expect(count(0, 'hazard')).toBe('0 hazards')
    expect(count(1, 'hazard')).toBe('1 hazard')
    expect(count(2, 'hazard')).toBe('2 hazards')
    expect(count(1, 'pending task')).toBe('1 pending task')
    expect(count(3, 'person', 'people')).toBe('3 people')
  })
})
