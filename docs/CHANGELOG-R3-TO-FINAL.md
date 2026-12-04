# What changed from the R3 prototype to the final prototype

**R3** is the prototype described in `docs/FLOW-MAP.md` (a six-step linear flow built on Kendo components, with a hamburger-style header menu). **Final** is the current build.

How to read the "Finding" column:

- **S1** = Session 1, the sketch feedback session with a safety expert (6 Nov).
- **S2** = Session 2, the wireframe feedback session with five ai2io staff (10 Nov).
- **R2** = the R2 final research: themes `R2-T1…T7` and user needs `R2-N1…N10`.
- Other codes (`F1–F10`, `D1–D6`, `CW-T1…T7`, `survey`) are the design implications, cognitive-walkthrough themes and survey figures that `docs/DESIGN-DECISIONS.md` cites next to the same decision. The underlying research documents are not in this repository, so the wording in brackets is the wording of that file's Evidence column, nothing more.
- **DLB form** means the change comes from the sponsor's safety form content (`docs/FORM-CONTENT.md`), not from a research finding.
- **R3 defect** means a fault in the R3 prototype itself, recorded in `docs/FLOW-MAP.md`.

Decision IDs are in `docs/DESIGN-DECISIONS.md`. Where each decision lives in the code is in `docs/TRACEABILITY.md`.

## 1. Structure and navigation

| # | R3 prototype | Final prototype | Finding | DD |
|---|---|---|---|---|
| 1 | Header with an "Open menu" icon leading to a menu screen. Bottom tabs Home / Reports / Menu. | Bottom navigation Home / Reports / Profile. No menu screen, no hamburger. | S2 (duplicate controls, unclear immediate action); team IA | DD-20 |
| 2 | The Reports tab started or resumed today's form. Home's "Start" and "Reports" did the same thing. | Reports opens history only and never starts a form. Home has one primary action: Start, Continue (with the step name) or View today's report. | S2 (the Reports tab started a form) | DD-20 |
| 3 | Reset appeared on Home and on the menu. Stub rows opened "This area is outside the current prototype" (View site plan, My profile, My sites, Help and support, Sign out). | Stub rows removed. Profile is a real screen. Reset lives in Profile only. | S2 (duplicate controls) | DD-20 |
| 4 | Fixed literals for the user's name, company and role. No sign-up. | Three-page sign-up collected once (identity, role and trade, default sites), a "Skip, use demo profile" shortcut, and an editable Profile. The daily report never asks for identity, company, role or trade. | R2-N4, R2 persona pain points, F3 | DD-03 |
| 5 | Only the report data was saved. The current screen and any open hazard or person form were lost on reload. | Every answer saves immediately, and the screen the user is on (including an open hazard record and an Update in progress) is stored, so leaving and returning resumes in place. | F2 (weak signal, interruptions) | DD-23 |
| 6 | One layout for all widths, shown in a phone frame on desktop. | Responsive from 320 px to desktop. From 900 px the content is centred at a readable width with the navigation as a side rail. The iPhone frame remains the root-URL presentation on desktop. | S2 (must be a web app) | DD-22 |

## 2. The daily report, step by step

| # | R3 prototype | Final prototype | Finding | DD |
|---|---|---|---|---|
| 7 | Step 1 "Site check-in": a site dropdown and a required "I am on site and ready to work" checkbox. | Step 1 "Site and project": site and project option lists, a read-only Project details card with a tap-to-call emergency contact, vehicle access, two optional access fields, and a Yes/No orientation question with no default. | DLB form (content); DD-04 for "no default" | DD-04 |
| 8 | Step 2 "People on site": a list of three checkboxes, all ticked, each marked On site / Off site, plus an "Add person" form. | Step 2 "Crew on site today": a "Same crew as your last report?" card (Yes, same crew / Edit), a list with a large Remove per person, an "Add person" screen with a searchable DLB directory and "Add someone outside DLB". No checkboxes. Confirms with "Added to your report". | CW-T5, S1 (add-person not found), S2 (checkbox vs Add person confusion) | DD-11 |
| 9 | Step 3 had two prefilled plans, "Team plan" and "My plan", plus a Work area dropdown and Work type chips. Work area and Work type were never stored. | One merged plan of the day that starts empty, with tappable example starters and the line "If the plan changes later, use Update report." Work area and Work type are stored. Three Yes/No questions added from the DLB form. | R2-N4 ("very redundant"), F3 (merge); F4, R2-T4, S2 (starters); R3 defect (not stored) | DD-10, DD-12 |
| 10 | PPE was a per-hazard checklist in Step 5, repeating the editor's PPE. | PPE is Step 4, before any hazards: "What PPE do you have with you today?" then "What are you missing?" (only items not already chosen) plus "I'm not missing anything". Missing items raise a flag at once. Per-hazard PPE removed. | S1 (PPE-first valued), CW-T1, S2 (PPE duplication removed from hazards) | DD-09, DD-19 |
| 11 | Step 4 "Workplace hazards": a free "Add hazard" button with a category dropdown, a Severity chip that was not stored, and two seeded hazards. | Step 5 "Walk the area": every category is asked, one by one. Always asked: Access and walkways, Lighting, air and noise. The rest open with a screening question (Part of today's work / Not part of today's work). Nothing can be skipped by omission. | R2-N6, F6, S2 (5/5 struggled with the hazard step), S1 (hazard categories), survey (37.5% don't check the area) | DD-01, DD-02 |
| 12 | One flat list of seven hazard categories. | Eight categories with plain names, ordered by the user's trade (all stay visible). An info line where the DLB form needs one. | F9, R2-T5; F8, CW-T3 (plain names) | DD-06, DD-08 |
| 13 | No observer role. | Observers get an opt-in "Mark other sections not applicable" that lists what it will mark and asks to confirm. Always-asked areas are never skipped. | S2 (observers answer 4 sections; the existing opt-in button) | DD-07 |
| 14 | A hazard was category + free-text details + a Severity chip (not stored) + PPE. | A hazard record is one hazard per screen: category, what and where, how it is handled (chips and text), can it be fully mitigated, who was told, urgency (three large options with descriptions, no default), optional photo. Records appear as cards inside their area and can be edited or removed with a confirm step. | F5, R2-N5, D5; urgency is one walkthrough expert's hypothesis, to validate with ai2io; R3 defect (Severity not stored) | DD-13 |
| 15 | No equipment inspection. | A linked placeholder row "Equipment inspection: outside this prototype" in Working at height. | Not raised by any participant; content design out of scope (R2) | DD-14 |
| 16 | Step 6 summary with Edit links. Submit had no final validation, so seeded values submitted as they were. | Review lists every step and area with a status in words and an Edit that returns straight to that section. Incomplete sections block Submit and are listed with links. Flags are grouped under "Unsafe working conditions" and need an acknowledgment tile. Optional notes and photos. Required certification. | F7, F5, D5 (flags); DLB form (wording, certification) | DD-17, DD-19 |
| 17 | No lead review. | Optional "Ask my lead to review first", which marks the report "Waiting for lead review" and gives a demo-only "Approve as lead". | F10, R2-N2 (optional because who fills it varies daily) | DD-15 |

## 3. Inputs, feedback and accessibility

| # | R3 prototype | Final prototype | Finding | DD |
|---|---|---|---|---|
| 18 | Kendo checkboxes (24 px box), dropdown popups, chips 40 px, a text field plus a sticky workflow bar. | Glove-ready inputs: Yes/No/N/A as full-width segmented controls, toggle tiles instead of checkboxes, option lists instead of dropdowns, every control at least 56 px with 8 px between neighbours, primary action in a fixed bottom bar, no swipe or drag. | F2, S1 (GLOVES, TIMING), S2 (small checkboxes), survey (87.5% start in trailer), CW-T5 | DD-05 |
| 19 | Seeded and default values everywhere: three people ticked, a plan, Work area, Work type, hazard category, severity, PPE per hazard. | No safety answer has a default. Context (last crew, project details, profile) may be suggested and confirmed. | S2 (lead engineer: prefills defeat daily assessment), team IA note, F3 vs F6 | DD-04 |
| 20 | Progress was the text "Step X of 6". Continue was disabled with a generic sentence. | Progress bar plus "Step X of 6" plus "Next: …" on every step. Continue stays disabled with the reason in words ("Still needed: …"), and pressing it moves focus to that sentence. | F7, CW-T4, S1 (preview 5/5, gating asked twice), S2 (2 asked for progress) | DD-17 |
| 21 | Notices existed only after submit and update. | Entries confirm themselves in words where something is added or saved ("Added to your report", "Saved", "Hazard added to your report", "Update saved"). Section status is text plus an icon. Steps 1, 3 and 4 do not confirm in words (see the gap listed in `docs/TRACEABILITY.md`). | F7, CW-T2 | DD-18 |
| 22 | Colour tokens for the accent, success and error states, always paired with text; focus outlines and keyboard behaviour came from Kendo (`docs/FLOW-MAP.md` section 7). | Never colour alone. Body text is above 7:1 and borders above 3:1. Visible focus rings, labelled inputs, one `<main>` per screen, radio groups with arrow keys, live regions for confirmations, headings take focus on each screen. Axe, target-size and keyboard-only checks are part of the Playwright suite. | S2 (color-blindness; keyboard and VoiceOver), F2 | DD-22 |

## 4. After submit

| # | R3 prototype | Final prototype | Finding | DD |
|---|---|---|---|---|
| 23 | "Submitted in this demo". Update reopened the same hazard editor. Saving a hazard update overwrote the report; there was no history. | Today's report shows status, last updated, flags, pending tasks, hazards grouped by category (resolved ones marked in words) and a version timeline. "Update report" opens "What changed?" with large options: Work area changed (new area, then a quick re-check), Found a new hazard, A hazard was resolved, Crew changed, Plan changed, Complete pending task. Every save creates a dated version with an auto summary and shows "Update saved". A new Immediate danger asks for the acknowledgment again. | F1, R2-T3 ("not a living document"), R2-N1, S1 (paper trail, trends) | DD-16, DD-19 |
| 24 | No deferred checks. | The arc flash pre-entry authorization becomes a pending task on submit. It is completed in four parts with Yes/No/N/A and number fields; completing it saves a version and any No adds a flag. | DLB form (the check is done "immediately prior to starting work"); F1, R2-T3 | DD-16 |
| 25 | "Previous reports" were three fixed dates that only set the status to submitted (Home) or did nothing (Submitted). | Previous reports are listed by date, newest first, with version and hazard counts. Each opens read only with its version timeline. | S1, R2-N1 (digging for past forms), F1 | DD-21 |

## 5. Defects in R3 that no longer exist

From `docs/FLOW-MAP.md`: Work area and Work type were not stored; the hazard Severity chip changed its look but not the stored value; Submit had no validation; previous-report rows had no real data. All four are gone. The first and the last are covered by changes 9 and 25; the Severity field is replaced by the urgency field in change 14.

## 6. Technical

| Change | Detail |
|---|---|
| Component library | Kendo packages and the 785 kB theme were removed. The app uses its own small component set (`src/ui/`). |
| Content | The question content is one typed schema (`src/form/schema.ts`) transcribed from `docs/FORM-CONTENT.md`. Steps 1 to 4 are rendered from it. |
| State | One versioned local store (`site-safety-final-v1`) holding the profile, today's report with its versions, the history, the current screen and any update in progress. |
| Scenarios | `?scenario=fresh`, `in-progress`, `submitted`, `observer`, `first-run` load a known state for testing. |
| Tests | Vitest for logic and rendering; Playwright for accessibility (axe at 7:1 contrast, 56 px targets), keyboard-only completion, responsive layouts from 320 to 1280 px, the iPhone-frame and base-path presentation, and click-through tests of the six usability tasks in `docs/TEST-TASKS.md`. |

## 7. Not changed

The prototype is still a demonstration: nothing is sent to a supervisor, PM or Safety Director, data stays in the browser, and the people, projects, work areas and directory are mock data (`[MOCK]` in `docs/FORM-CONTENT.md`).
