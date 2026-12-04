/** Example starters for free text (DD-12). Tapping one adds its words to the text; tapping it again takes them out. */
const stem = (starter: string) => starter.replace(/…$/, '').trim()
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const selectedStarters = (starters: string[], text: string) => starters.filter((starter) => text.toLowerCase().includes(stem(starter).toLowerCase()))

export const applyStarters = (starters: string[], text: string, next: string[]) => {
  const before = selectedStarters(starters, text)
  let result = text
  for (const removed of before.filter((starter) => !next.includes(starter))) result = result.replace(new RegExp(escapeRegExp(stem(removed)), 'i'), '').replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, '')
  for (const added of next.filter((starter) => !before.includes(starter))) result = result.trim() ? `${result.trimEnd()}\n${stem(added)} ` : `${stem(added)} `
  return result
}
