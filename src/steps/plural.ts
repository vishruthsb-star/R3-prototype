/** "1 hazard", "2 hazards", "0 hazards". Pass the plural when it is not just an added "s". */
export const count = (n: number, singular: string, plural = `${singular}s`) => `${n} ${n === 1 ? singular : plural}`
