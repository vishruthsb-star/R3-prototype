# Form schema notes

`src/form/schema.ts` is the typed transcription of `FORM-CONTENT.md`: four always-asked daily steps plus Walk-the-area categories, their screening questions, exact question labels, answer controls, hazard polarity, stop-work triggers, mitigations, competent-person pickers, and trade order. Tags remain beside source items as comments.

`types.ts` separates unanswered answers from answered values, represents the profile/report/history/version/pending-task data shape, and models hazards and flags explicitly. `logic.ts` is UI-independent validation/flagging/navigation logic. `mockData.ts` supplies demo context and five previous working-day reports. `store.ts` owns versioned localStorage persistence at `site-safety-final-v1`.

Steps 1-4 are drawn from this schema by `src/steps/StepForm.tsx`. Question fields added for that: `optionsFrom`, `starters`, `excludesSelectedFrom`, `noneLabel` (`NONE_SELECTED` is stored in `ppe-missing` so 'none' is an answer, never a default), `needs` and `followedBy`. The crew step reads `crewCopy` and `outsidePersonFields`. The screen the user is on is stored as `resume` next to the report so a reload returns to the same step.
