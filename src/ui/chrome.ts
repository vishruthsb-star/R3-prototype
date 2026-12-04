import { createContext, useContext } from 'react'

/**
 * Shared by the report-flow screens and their chrome: the Back link at the top registers whatever the screen's bottom bar was
 * given as onBack, and a blocked Continue press sets `attempted` so the unanswered required questions show their inline message.
 * Without a provider (the gallery, tests of single components) it does nothing.
 */
export interface Chrome { attempted: boolean; setAttempted: () => void; setBack: (back: (() => void) | null) => void; goBack: () => void }
export const ChromeContext = createContext<Chrome>({ attempted: false, setAttempted: () => undefined, setBack: () => undefined, goBack: () => undefined })
export const useChrome = () => useContext(ChromeContext)
