import type { SectionStatus } from '../form/logic'

/** Section status in words, for StatusPill (DD-18). */
export const statusPillText = { complete: 'Complete', not_today: 'Not part of today’s work', needs_attention: 'Needs attention', incomplete: 'Incomplete' } as const satisfies Record<SectionStatus, string>
