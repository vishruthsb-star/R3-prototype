/** "Thursday, December 3" from a local ISO date such as 2026-12-03. */
export const longDate = (iso: string) => new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${iso}T00:00:00`))
