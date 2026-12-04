/** THROWAWAY positive control for item 5: components whose source calls the licence check. Loaded only with &premium=1. */
import { ComboBox, DropDownList, MultiSelect } from '@progress/kendo-react-dropdowns'

const data = ['One', 'Two', 'Three']

export default function PremiumControls() {
  // ?premium=import loads this module (so the premium components are imported and evaluated) but renders none of them.
  if (new URLSearchParams(window.location.search).get('premium') === 'import') return <p data-testid="imported">imported, not rendered</p>
  return (
    <section id="s6" aria-label="Premium positive control">
      <h2>Positive control: dropdowns</h2>
      <DropDownList data={data} defaultValue="One" />
      <ComboBox data={data} />
      <MultiSelect data={data} />
    </section>
  )
}
