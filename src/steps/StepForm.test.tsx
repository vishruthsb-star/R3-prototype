import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { emptyReport } from '../form/mockData'
import { formSteps } from '../form/schema'
import { StepForm } from './StepForm'

const noop = () => undefined
const html = (index: number, answers: Record<string, string | string[]> = {}) => {
  const report = emptyReport()
  report.answers = answers
  return renderToStaticMarkup(<StepForm step={formSteps[index]} report={report} siteOptions={['Data Center Site A', 'Data Center Site B']} onAnswer={noop} crew={{ confirmSame: noop, edit: noop, remove: noop, add: noop }}/>)
}
const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"')

describe('StepForm renders from the schema', () => {
  it.each([0, 1, 2, 3])('step %i shows every question label and fixed option, with nothing selected', (index) => {
    const markup = decode(html(index))
    for (const question of formSteps[index].questions) {
      expect(markup).toContain(question.label)
      for (const option of question.options ?? []) expect(markup).toContain(option)
    }
    expect(markup).not.toContain('aria-checked="true"')
    expect(markup).not.toContain('aria-pressed="true"')
    expect(markup).not.toMatch(/<input[^>]*type="checkbox"/)
  })
  it('hides the project card until a project is chosen, then shows editable details without the emergency contact', () => {
    expect(html(0)).not.toContain('Project details')
    const withProject = html(0, { project: 'Hall B Fit-out' })
    expect(withProject).toContain('Project details')
    expect(withProject).toContain('value="Northwind Cloud"')
    expect(withProject).not.toContain('tel:')
  })
  it('plan starts empty with the helper and starters', () => {
    const markup = decode(html(2))
    expect(markup).toMatch(/<textarea[^>]*><\/textarea>/)
    expect(markup).toContain('If the plan changes later, use Update report.')
    for (const starter of formSteps[2].questions.find((q) => q.id === 'plan-of-day')!.starters!) expect(markup).toContain(starter)
  })
  it('"missing" lists only items not selected as "have", and flags missing items', () => {
    const markup = html(3, { 'ppe-have': ['Hard hat', 'Gloves'], 'ppe-missing': ['Safety boots'] })
    const missingGrid = markup.slice(markup.indexOf('What are you missing?'))
    expect(missingGrid).not.toContain('>Hard hat<')
    expect(missingGrid).toContain('Safety boots')
    expect(markup).toContain('Missing PPE: Safety boots')
    expect(html(3)).not.toContain('Flagged for review')
  })
})
