import type { Flag } from '../form/types'
import { ActionButton } from '../ui/components'

const groups: { kind: Flag['kind']; icon: string; heading: string }[] = [
  { kind: 'stop_work', icon: '⛔', heading: 'Stop work answers' },
  { kind: 'immediate_danger', icon: '⛔', heading: 'Immediate danger' },
  { kind: 'missing_ppe', icon: '⚠', heading: 'Missing PPE' },
  { kind: 'competent_person', icon: '⚠', heading: 'No competent person' },
  { kind: 'orientation', icon: '⚠', heading: 'Orientation' },
  { kind: 'cannot_mitigate', icon: '⚠', heading: 'Cannot be fully mitigated' },
  { kind: 'hazard_answer', icon: '⚠', heading: 'Answers that need attention' },
]

/** Flags grouped by type, each with an icon and words (DD-19). `onEdit` adds a button that goes to the section. */
export function FlagGroups({ flags, onEdit }: { flags: Flag[]; onEdit?: (sectionId: string) => void }) {
  return (
    <>
      {groups.map((group) => {
        const items = flags.filter((flag) => flag.kind === group.kind)
        if (!items.length) return null
        return (
          <section className="flag-group" key={group.kind} aria-label={group.heading}>
            <h3><span aria-hidden="true">{group.icon}</span> {group.heading}</h3>
            <ul>
              {items.map((flag) => (
                <li key={flag.id}>
                  <span>{flag.message}</span>
                  {onEdit && <ActionButton className="flag-edit" aria-label={`Edit: ${flag.message}`} onClick={() => onEdit(flag.sectionId)}>Edit</ActionButton>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}
