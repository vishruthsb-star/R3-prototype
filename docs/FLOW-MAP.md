# Site Safety product flow map

Factual map from `src/App.tsx` and `src/App.css`, read on 2026-12-03. `docs/REPO-MAP.md` was read first. Screen render branches are at `src/App.tsx:34–43`; shared controls are at `src/App.tsx:46–57`.

## 1. FLOW OVERVIEW

### Screens, in flow order

| Screen value | Purpose | Render reference |
| --- | --- | --- |
| `home` | Starts/resumes a daily report and displays the current summary. | `src/App.tsx:34,53` |
| `checkin` | Selects site and confirms on-site status. | `src/App.tsx:35` |
| `people` | Selects people currently on site. | `src/App.tsx:36` |
| `add-person` | Adds a person to the on-site list. | `src/App.tsx:37` |
| `plan` | Records work area and plans. | `src/App.tsx:38` |
| `hazards` | Lists, adds, edits, and deletes hazards during initial reporting. | `src/App.tsx:39,55` |
| `ppe` | Reviews/edits PPE for each hazard. | `src/App.tsx:40` |
| `review` | Shows report summary and submits it. | `src/App.tsx:41` |
| `submitted` | Shows the submitted-demo report and starts updates. | `src/App.tsx:42,56` |
| `update` | Uses the hazard editor to update an existing submitted report. | `src/App.tsx:39,55` |
| `menu` | Shows profile/site/help stubs, reports return, and reset/sign-out controls. | `src/App.tsx:43,57` |

### Transitions

| From | Trigger (exact label/control) | Condition | To | Back available? |
| --- | --- | --- | --- | --- |
| Home | `Start today’s report` / `Resume report`; bottom `Reports` | none | `checkin`; start sets `status` to `in_progress` only from `not_started` | Yes: `Back` on check-in |
| Home | header `Open menu` icon | none | `menu` | Menu header `Go back` |
| Home | each previous-report row (`Thursday, November 5`, `Wednesday, November 4`, `Tuesday, November 3`) | none; directly changes status | `submitted` | Header menu, then return path |
| Check-in | workflow `Continue` | disabled until `checkedIn` is true | `people` | `Back` → home |
| People | `Add person` | none | `add-person` | `Back` → people |
| People | workflow `Continue` | disabled unless at least one person is on site | `plan` | `Back` → check-in |
| Add person | workflow `Add person` | `Full name` must contain non-whitespace | `people` | `Back` → people |
| Plan | workflow `Continue` | none | `hazards` | `Back` → people |
| Hazards | workflow `Continue to PPE` | disabled when no hazards exist | `ppe` | `Back` → plan |
| Hazards | hazard list row | selected existing hazard must exist | stays `hazards`, opens editor | `Cancel`/`Back` return appropriately |
| Hazards | `Add hazard` / editor `Add hazard` | editor save requires non-blank `Hazard details` | stays/reopens `hazards` as a new blank draft | Yes |
| PPE | workflow `Continue` | none | `review` | `Back` → hazards |
| PPE | `Edit` on a hazard | none | `hazards`, with that hazard editor open | Yes |
| Review | workflow `Submit report` | none | `submitted`; sets status to `submitted` | `Back` → PPE before submission |
| Review | any `Edit` | none | check-in, people, plan, or hazards according to section | Each destination has its normal Back |
| Submitted | `Update report`, bottom `Reports`, or `Add hazard or update report` | none | `update`, initialized as a new hazard draft | `Back` → submitted |
| Submitted | existing hazard row | selected hazard must exist | `update`, with it open | `Back` → submitted |
| Submitted | header `Open menu` icon | none | `menu` | Menu header `Go back` |
| Update | workflow `Save update` | none | `submitted`; updates `lastUpdated` and shows `Report update saved.` | `Back` → submitted |
| Update | editor `Save changes` / `Add hazard` | details required | `submitted`; shows `Hazard updated.` / `Hazard added.` | `Cancel`/`Back` → submitted |
| Update | editor `Remove` → dialog `Remove hazard` | user confirms | `submitted`; shows `Hazard removed.` | Dialog `Cancel` closes only |
| Menu | header back; bottom `Home`; bottom `Reports`; menu row `Reports` | status determines destination | `submitted` when submitted, `checkin` when in progress, otherwise home | destination-specific |
| Menu | `Reset demo and clear stored draft` | none | home; clears storage and resets report | n/a |
| Menu | `My profile`, `My sites`, `Help and support`, `Sign out`; Home `View site plan` | none | generic dialog, not a screen change | `Close` |

```
home ── Start/Resume or Reports ──> checkin ─> people ─> plan ─> hazards ─> ppe ─> review ─> submitted
 │                                      │          │                         │                    │
 │                                      └ Back     └ Add person → add-person  └ Add/edit hazard     ├ Update report → update
 ├ Menu ────────────────────────────────────────────────────────────────────────────────────────────┘                  │
 ├ previous-report row ─────────────────────────────────────────────────────────────────────────────> submitted <─────┘
 └ View site plan → stub dialog

review Edit links: checkin / people / plan / hazards
menu returns to: home | checkin | submitted (based on Report.status)
```

Required to reach the enabled initial-submit button: check-in checkbox, at least one selected person, and at least one hazard. The plan textareas, work-area selection, Work type chips, hazard category, severity, and PPE selections are not validation-required. The submit handler itself has no final validation gate, so default/prefilled report values are accepted as-is.

## 2. SCREEN-BY-SCREEN INVENTORY

“None” means no code-level required rule. Shared `Step` provides header `Go back`, workflow `Back`, and the labelled next button (`src/App.tsx:48`).

### Home (`src/App.tsx:34,53–54`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Friday, November 6`; `Good morning, John`; `Site A` | static header | none | n/a | fixed | none | none | none |
| `Draft saved on this device. This demo does not send reports to a supervisor.` | banner | none | n/a | fixed | none | none | none |
| `No report filed today` / `Today’s report in progress` | heading | none | n/a | derived from status | two states | none | `status` |
| `Complete your daily site safety report before beginning work.` / `Continue your daily site safety report.` | static text | none | n/a | derived from status | two states | none | `status` |
| `Start today’s report` / `Resume report` | button | tap/click/keyboard | no | derived from status | two labels | none | `status` becomes `in_progress` when applicable |
| `Today’s overview`; `Site`; current site; `Work area`; `Hall B · Level 1` | static summary | none | n/a | site is prefilled | none | none | site only is Report data; work area is fixed display |
| `View site plan` | list row/button | tap/click/keyboard | no | fixed | none | opens `Site plan` dialog | none |
| `Previous reports`; three dated rows; `Data Center Site A` | list rows | tap/click/keyboard | no | fixed mock list | three dates | none | row sets `status: 'submitted'` only |
| `Reset demo and clear stored draft` | button | tap/click/keyboard | no | fixed | none | none | clears storage and resets all Report data |
| bottom `Home`, `Reports`, `Menu` | tabs/buttons | tap/click/keyboard | no | Home active | three | none | Reports calls start; Menu navigates |

### Check-in (`src/App.tsx:35`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Site check-in`; `Step 1 of 6`; `Confirm that you are on site before starting today’s report.` | heading/static text | none | n/a | fixed | none | none | none |
| `Site` | dropdown | popup list | no | `Data Center Site A` | `Data Center Site A`; `Data Center Site B` | none | `site` |
| `Check-in status`; `I am on site and ready to work` | checkbox | checkbox | **Yes to enable Continue** | unchecked | checked/unchecked | `Complete the required selection above to enable Continue.` | `checkedIn` |
| `Your report can be updated whenever conditions change.` | helper text | none | n/a | fixed | none | none | none |
| `Back`; `Continue` | workflow buttons | tap/click/keyboard | Continue condition above | fixed | none | disabled help text above | navigation only |

### People (`src/App.tsx:36`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `People on site`; `Step 2 of 6`; `Confirm everyone working with your crew today.` | heading/static | none | n/a | fixed | none | none | none |
| `3 people selected` (dynamic) | status text | none | n/a | three initially | count of on-site people | none | derived from `people` |
| `John Briggs`; `R3 · Field technician`; `Maria Lopez`; `R3 · Electrician`; `Aditi Shah`; `R3 · Safety lead`; `On site`/`Off site` | checkbox list rows | checkbox | at least one overall | all initially on | each person on/off | disabled Continue help if zero | `people[].isOnSite` |
| `Add person` | button | tap/click/keyboard | no | fixed | none | none | none until add form saves |
| `Back`; `Continue` | workflow | tap/click/keyboard | Continue requires selected count > 0 | fixed | none | `Complete the required selection above to enable Continue.` | navigation |

### Add person (`src/App.tsx:37`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Add person on site`; `Add someone who is working on site today.` | heading/static | none | n/a | fixed | none | none | none |
| `Full name` / `Enter full name` | text field | typing | **Yes** | empty | free text | `Error: Enter a name to add this person.` | new `people[] .name` |
| `Company` / `Company name` | text field | typing | no | empty | free text | none | new `people[] .company` |
| `Role` / `Role or trade` | text field | typing | no | empty | free text | none | new `people[] .role` |
| `Back`; `Add person` | workflow | tap/click/keyboard | Add person requires name | fixed | none | error above | adds new on-site person |

### Plan (`src/App.tsx:38`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Plan of the day`; `Step 3 of 6`; `What work is planned for your crew today?` | heading/static | none | n/a | fixed | none | none | none |
| `Work area` | dropdown | popup list | no | `Hall B · Level 1` | `Hall B · Level 1`; `Hall A · Level 1` | none | **not stored** |
| `Team plan` | textarea | typing | no | `Install cable tray in Hall B` | free text | none | `teamPlan` |
| `My plan` | textarea | typing | no | `Inspect scaffold and confirm exclusion zone before work.` | free text | none | `personalPlan` |
| `Work type` | chip-button choice | tap/click/keyboard | no | `Installation` | `Installation`; `Maintenance`; `Commissioning`; `Other` | none | **not stored** |
| `Back`; `Continue` | workflow | tap/click/keyboard | no condition | fixed | none | navigation |

### Hazards (`src/App.tsx:39,55`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Workplace hazards`; `Step 4 of 6`; `Select hazards that apply to today’s work.` | heading/static | none | n/a | fixed | none | none | none |
| current hazard category + description rows | list rows | tap/click/keyboard | no | two seed hazards | dynamic hazards | none | opens `hazards[]` item |
| `Add hazard` | button | tap/click/keyboard | no | fixed | none | none | opens blank draft |
| `New hazard` / `Edit hazard` | editor heading | none | n/a | depends on draft | two states | none | none |
| `Hazard category` | dropdown | popup list | no | `Working at heights` for new; item value for edit | categories listed in section 5 | none | `hazards[].category` |
| `Severity` | chip-button choice | tap/click/keyboard | no | `Medium` for new; the chip state initializes from the `value` prop only when the component mounts | `Low`; `Medium`; `High` | none | **not stored by this component’s local choice state** |
| `Hazard details` / `Describe the hazard and where it is located` | textarea | typing | **Yes** | blank for new; existing description for edit | free text | `Error: Add a short description for this hazard.` | `hazards[].description` |
| `Required PPE` and six checkboxes | checkbox grid | checkbox | no | blank/new or copied item PPE | PPE list in section 5 | none | `hazards[].ppe` |
| `Add hazard` / `Save changes`; `Cancel`; `Remove` | editor buttons | tap/click/keyboard | details required for save | varies | none | error above; Remove opens dialog | add/update/delete hazards |
| `Back`; `Continue to PPE` | workflow | tap/click/keyboard | Continue requires at least one hazard | fixed | none | `Complete the required selection above to enable Continue.` and `Error: Add at least one hazard to continue.` | navigation |

### PPE (`src/App.tsx:40`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PPE per hazard`; `Step 5 of 6`; `Confirm personal protective equipment (PPE) required for each documented hazard.` | heading/static | none | n/a | fixed | none | none | none |
| each hazard category, description, `Edit` | card/static/button | tap/click/keyboard | no | Report hazard values | each hazard | none | Edit opens hazard editor |
| `Hard hat`; `Safety glasses`; `High-visibility vest`; `Cut-resistant gloves`; `Hearing protection`; `Fall protection` | checkbox grid per hazard | checkbox | no | each hazard’s prefilled PPE | six PPE values | none | matching `hazards[].ppe` |
| `Selected: …` / `Selected: Not yet selected` | summary text | none | n/a | derived | selected PPE list | none | derived |
| `Back`; `Continue` | workflow | tap/click/keyboard | no condition | fixed | none | navigation |

### Review (`src/App.tsx:41`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Review and submit`; `Step 6 of 6`; `Review your report before submitting it to the site team.` | heading/static | none | n/a | fixed | none | none | none |
| `Site / check-in`; `People on site`; `Team plan`; `My plan`; `Hazards and PPE` with each `Edit` | summary blocks/buttons | tap/click/keyboard | no | derived Report values; empty fallbacks `None selected`, `No team plan entered`, `No personal plan entered`, `None selected` PPE | none | none | navigation only |
| `Back`; `Submit report` | workflow | tap/click/keyboard | no handler validation | fixed | none | none | sets `status`, `lastUpdated` |

### Submitted (`src/App.tsx:42,56`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| optional `Report submitted successfully.` / `Report update saved.` / `Hazard updated.` / `Hazard added.` / `Hazard removed.` | status message | none | n/a | derives from last action | five messages | none | transient `notice`, not Report |
| `Submitted in this demo`; `Today’s site safety report`; `This report remains in this browser; it has not been delivered to a supervisor.`; `Last updated …` | static text | none | n/a | Report lastUpdated | none | none | lastUpdated only |
| `Update report`; `Add hazard or update report`; hazard rows | buttons/list rows | tap/click/keyboard | no | Report hazards | dynamic | none | opens update flow |
| `N hazards documented`; `Previous reports` and three date rows | static/list rows | rows tap/click/keyboard | no | dynamic count; fixed dates | none | previous rows have no-op handler here | none |
| bottom `Home`, `Reports`, `Menu`; header `Open menu` | tabs/header button | tap/click/keyboard | no | Home active | none | none | Reports opens update; Home is no-op |

### Update (`src/App.tsx:39,55`)

The same editor inventory as Hazards applies, with exact changed copy: `Update report`, `Add, edit, or remove hazards as site conditions change.`, workflow `Save update`, no step indicator, and Back → submitted. `Save update` is enabled regardless of editor state and records `Report update saved.`. Editor save returns to submitted and uses the update notices listed above.

### Menu and dialogs (`src/App.tsx:43–44,57`)

| Element label (exact copy) | Type | Input modality | Required? | Default/prefilled value | Options | Validation / error text | Report storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Menu`; `Friday, November 6`; `John Briggs`; `Field technician · Data Center Site A` | heading/static | none | n/a | fixed | none | none | none |
| `My profile`; `My sites`; `Reports`; `Help and support` | list rows | tap/click/keyboard | no | fixed | none | all except Reports open stub dialog | Reports returns by status |
| `Reset demo and clear stored draft`; `Sign out` | buttons | tap/click/keyboard | no | fixed | none | Sign out opens stub dialog | reset clears Report/storage |
| dialog title `Site plan`, `My profile`, `My sites`, `Help and support`, or `Sign out`; `This area is outside the current prototype.`; `Close` | modal dialog | tap/click/keyboard/Escape via Kendo | no | triggered label | five titles | none | none |
| dialog `Remove hazard?`; `Remove “{category}”? This can be cancelled now.`; `Cancel`; `Remove hazard` | modal confirmation | tap/click/keyboard/Escape via Kendo | confirmation required to delete | selected category | none | none | deletes selected hazard only on confirm |

## 3. DATA MODEL

| Report field | Type | Prefilled at start? | Collected/changed on |
| --- | --- | --- | --- |
| `status` | `'not_started' \| 'in_progress' \| 'submitted'` | `not_started` | Home start; Review submit; prior-report rows |
| `site` | `string` | `Data Center Site A` | Check-in Site dropdown |
| `checkedIn` | `boolean` | `false` | Check-in checkbox |
| `people` | `Person[]` (`id`, `name`, optional `company`, optional `role`, `isOnSite`) | three seed people | People toggles; Add person |
| `teamPlan` | `string` | `Install cable tray in Hall B` | Plan textarea |
| `personalPlan` | `string` | `Inspect scaffold and confirm exclusion zone before work.` | Plan textarea |
| `hazards` | `Hazard[]` (`id`, `category`, `description`, `severity`, `ppe: string[]`) | two seed hazards | Hazards/PPE/update |
| `lastUpdated` | `string` | `7:42 AM` | generic `save`, Review submit, update hazard save; not every direct mutation |

Seed data lives in `src/App.tsx:15–17`: sites, areas, categories, PPE options, initial people/plans/hazards. Previous reports are the fixed date array in `src/App.tsx:54`; they do not have Report records. Work area and Work type are local control state only and are not Report fields.

Persistence is `localStorage['site-safety-demo-report-v1']` (`src/App.tsx:19–24`), storing `{ version: 1, report }` after every Report mutation. Read accepts only version 1 and otherwise falls back to `initial`. Reset removes the key, restores `initial`, and returns home (`src/App.tsx:33`). Screen, person form, hazard draft/editor state, notice, dialog, Work area, and Work type are not persisted.

## 4. CONDITIONAL AND ROLE LOGIC

There is no role-based logic, permissions, authentication, site-specific branching, work-area branching, hazard-category branching, or hazard-severity branching. Role, site, work area, and titles are display values only.

- Home heading/button depend on `status`; Menu’s return destination depends on `status`.
- People count, on/off-site label, and People Continue availability depend on `people[].isOnSite`.
- Check-in Continue depends on `checkedIn`; Hazards Continue depends on nonempty `hazards`.
- Submitted count/cards and PPE cards depend on hazards; Review uses fallback copy for empty Report strings/arrays.
- Prefilled values include all initial Report data, work area, Work type, new hazard category/severity, and initial people selected on site.
- A user can leave plan fields empty, leave PPE empty, accept seed hazards/plans without editing, and submit. The Work area and Work type selections do not persist. No section is collapsible in code.

## 5. HAZARD FLOW IN DETAIL

`Add hazard` calls `openNew` (`src/App.tsx:28`): fresh UUID, category `Working at heights`, blank description, severity `Medium`, empty PPE. Existing list rows copy that item into draft state. Save requires only non-whitespace details. Save either replaces the matching ID or appends draft; on initial hazards it immediately opens another new blank hazard draft, while update returns submitted (`src/App.tsx:29`).

Hazard controls are `Hazard category` dropdown (seven options: `Working at heights`, `Electrical work`, `Mobile equipment`, `Hot work`, `Confined space`, `Housekeeping`, `Other`); `Severity` chips (`Low`, `Medium`, `High`); `Hazard details`; and `Required PPE` checks. Category, severity, PPE are optional; only details are validated. The `Choice` component owns severity internally, so it changes visual chip state but does not receive a setter for `draft.severity` (`src/App.tsx:50,55`).

Hazards are listed by category and description. Editing exposes `Remove`; it opens `Remove hazard?` with the selected category. Confirm filters it from `hazards`; cancel/onClose does not delete (`src/App.tsx:30,44`). PPE is selected once in the editor and shown again in PPE per hazard, where the same six checkbox labels directly update the same `hazards[].ppe`. Each PPE card repeats the hazard category, description, PPE selections, and selected-PPE summary; `Edit` returns to the hazards editor.

## 6. NAVIGATION AND PROGRESS

- Header: home/submitted have `Open menu`; every Step and Menu has `Go back` icon. Header has no visible button text for these icons; its accessible labels are in `src/App.tsx:46`.
- Workflow: every Step has `Back` plus `Continue`, `Continue to PPE`, `Submit report`, `Add person`, or `Save update` (`src/App.tsx:48`).
- Bottom: Home/Submitted/Menu render `Home`, `Reports`, `Menu`. Duplicates: Home start and Reports; Submitted update and Reports; Menu Home/Reports/menu `Reports` all resolve through status; a submitted Home tab is no-op.
- Inline duplicates: Hazard edit is available in hazard list, PPE, Review, and Submitted. `Update report` and `Add hazard or update report` both begin update. Reset exists Home and Menu.
- Progress is only textual `Step 1 of 6` through `Step 6 of 6`; no bar, percentage, or completion checklist. Review is the only all-section completion summary. Home/Submitted show partial summary; no persistent progress tracker exists.

## 7. VISUAL AND ACCESSIBILITY FACTS (OBSERVED FROM CODE, NOT JUDGED)

Color carries meaning in: active navigation `--ss-accent: #1f6f8b`; validation `--ss-danger: #b3261e`; success `--ss-success: #246b45`; helper/muted text `--ss-muted: #3f4a52`; warning action-help border `--ss-warning: #7a4b00`; primary Kendo actions `--kendo-color-primary: #005a9c`; selected chips use Kendo primary solid (`src/App.css:1,6–9`). Text also accompanies error/success/disabled states.

Observed sizing: icon button minimum `44px` then header buttons minimum `48px`; full-width buttons and workflow buttons `56px`; bottom buttons `64px`; bottom bar `76px`; list rows `56px`; people rows `64px`; checkbox box minimum `24px × 24px`; checkbox labels minimum `48px`; editor/reset/sign-out buttons `48px`; chips initially `40px` (`src/App.css:2,7`). Body is `16px`; major headings `22px`, header `h1` `20px`, section headings `14px`; intro/field/person/PPE/review/hazard/dialog copy `1rem`; eyebrow/helper/muted/summary/submitted label/bottom tabs `.875rem` (`src/App.css:2,7`).

Accessibility facts: `.phone` has `aria-label="Site Safety"`; live notices use `aria-live="polite"`; Bottom has `aria-label="Primary navigation"` and active Home gets `aria-current="page"`; Header controls have `aria-label="Go back"` or `Open menu`; Field is `role="group"` with `aria-label` and clones that label onto its control; errors use `role="alert"`, `tabIndex=-1`, and are focused; screen headings have `data-screen-heading`, `tabIndex=-1`, and are focused on screen changes (`src/App.tsx:25,44,46–51`). Native visible text labels for inputs are spans/checkbox labels rather than explicit HTML `label for` associations; no placeholder is the sole label, though `Enter full name`, `Company name`, `Role or trade`, and `Describe the hazard and where it is located` are placeholders. Kendo supplies component keyboard behavior; the code adds no custom keyboard handler. Focus-visible outlines are `3px solid var(--ss-focus)` with `4px` header and `2px` general offsets; forced colors uses `Highlight` (`src/App.css:7,9`).

Thumb-zone controls are the absolute/sticky bottom navigation and workflow bar; top-zone controls are header back/menu, site badge, and all screen form/list controls. Dialog actions are in the Kendo dialog action bar; exact placement is theme-defined. Images have no application `<img>` in this flow; SVG icons are decorative components without supplied alt text.

## 8. FEATURES THAT LOOK REAL BUT ARE MOCKED

- `View site plan`, `My profile`, `My sites`, `Help and support`, and `Sign out` show only `This area is outside the current prototype.`
- `Submit report` changes local state and displays `Submitted in this demo`; the home/submitted banners explicitly state reports are not sent/delivered to a supervisor.
- Previous-report rows are fixed dates, not loaded report records. On Home they merely set current status to submitted; on Submitted their handlers do nothing.
- Site badge, date, user name, company, role, work-area display, and menu profile text are fixed literals.
- No photo/camera upload, voice capture, date/time picker, supervisor delivery, authentication, or sign-out behavior exists in the code.

## 9. COPY INVENTORY

**Shared:** `Friday, November 6`; `Good morning, John`; `Site A`; `Go back`; `Open menu`; `Home`; `Reports`; `Menu`; `Back`; `Continue`; `Complete the required selection above to enable {nextLabel}.`

**Home:** `Draft saved on this device. This demo does not send reports to a supervisor.`; `No report filed today`; `Today’s report in progress`; `Complete your daily site safety report before beginning work.`; `Continue your daily site safety report.`; `Start today’s report`; `Resume report`; `Today’s overview`; `Site`; `Work area`; `Hall B · Level 1`; `View site plan`; `Previous reports`; `Thursday, November 5`; `Wednesday, November 4`; `Tuesday, November 3`; `Data Center Site A`; `Reset demo and clear stored draft`.

**Check-in:** `Site check-in`; `Step 1 of 6`; `Confirm that you are on site before starting today’s report.`; `Site`; `Data Center Site A`; `Data Center Site B`; `Check-in status`; `I am on site and ready to work`; `Your report can be updated whenever conditions change.`

**People/add person:** `People on site`; `Step 2 of 6`; `Confirm everyone working with your crew today.`; `{n} people selected`; `On site`; `Off site`; `Add person`; `Add person on site`; `Add someone who is working on site today.`; `Full name`; `Enter full name`; `Company`; `Company name`; `Role`; `Role or trade`; `Error: Enter a name to add this person.`

**Plan:** `Plan of the day`; `Step 3 of 6`; `What work is planned for your crew today?`; `Work area`; `Team plan`; `My plan`; `Work type`; `Installation`; `Maintenance`; `Commissioning`; `Other`.

**Hazards/PPE:** `Workplace hazards`; `Step 4 of 6`; `Select hazards that apply to today’s work.`; `Add hazard`; `New hazard`; `Edit hazard`; `Hazard category`; `Severity`; `Low`; `Medium`; `High`; `Hazard details`; `Describe the hazard and where it is located`; `Required PPE`; `Save changes`; `Cancel`; `Remove`; `Continue to PPE`; `Error: Add a short description for this hazard.`; `Error: Add at least one hazard to continue.`; `PPE per hazard`; `Step 5 of 6`; `Confirm personal protective equipment (PPE) required for each documented hazard.`; `Edit`; `Selected:`; `Not yet selected`; `Hard hat`; `Safety glasses`; `High-visibility vest`; `Cut-resistant gloves`; `Hearing protection`; `Fall protection`.

**Review/submitted/update:** `Review and submit`; `Step 6 of 6`; `Review your report before submitting it to the site team.`; `Site / check-in`; `Checked in`; `Not checked in`; `People on site`; `None selected`; `Team plan`; `No team plan entered`; `My plan`; `No personal plan entered`; `Hazards and PPE`; `PPE:`; `None selected`; `Submit report`; `Submitted in this demo`; `Today’s site safety report`; `This report remains in this browser; it has not been delivered to a supervisor.`; `Last updated`; `Update report`; `{n} hazards documented`; `Add hazard or update report`; `Report submitted successfully.`; `Report update saved.`; `Hazard updated.`; `Hazard added.`; `Hazard removed.`; `Update report`; `Add, edit, or remove hazards as site conditions change.`; `Save update`.

**Menu/dialogs:** `Menu`; `John Briggs`; `Field technician · Data Center Site A`; `My profile`; `My sites`; `Help and support`; `Sign out`; `This area is outside the current prototype.`; `Close`; `Remove hazard?`; `Remove “{category}”? This can be cancelled now.`; `Remove hazard`.

## 10. QUICK-REFERENCE TABLE FOR FEEDBACK MAPPING

| Screen | Inputs | Modalities | Required fields | Prefilled fields | Navigation controls | Known duplicates | Accessibility observations |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| home | 0 | buttons/list rows/tabs | none | site/status summary | menu, Reports, start, tabs | start = Reports; reset also Menu | live notice; labelled menu; tabs nav |
| checkin | 2 | dropdown, checkbox | checked-in checkbox | site | header back, Back, Continue | header/workflow both back | grouped labels; disabled help |
| people | n checkboxes | checkbox list, button | ≥1 on-site person | 3 on-site crew | Back, Continue, Add person | Back controls | visible person text/checkbox labels |
| add-person | 3 | typing | Full name | none | Back, Add person | n/a | group labels, placeholder supplementary, alert |
| plan | 4 | dropdown, typing, chip buttons | none | area/plans/work type | Back, Continue | n/a | grouped labels |
| hazards | 4 logical groups | dropdown, chips, typing, checkbox grid | details to save; ≥1 hazard to continue | seed hazards/new defaults | Back, Continue, rows/editor | edit/add paths recur elsewhere | alert error; grouped labels |
| ppe | 6 per hazard | checkbox grid, button | none | hazard PPE | Back, Continue, Edit | PPE duplicates editor PPE | checkbox labels |
| review | 0 | Edit buttons/workflow | none | all Report summary | Back, Submit, five Edits | plan has two Edit links | summary text with Edit buttons |
| submitted | 0 | buttons/list rows/tabs | none | Report summary | menu, update, rows, tabs | update = Reports = add/update | live notice; labelled menu/tabs |
| update | 4 logical groups | same as hazards | details to editor-save | selected/new hazard draft | Back, Save update, editor controls | same editor as hazards | same as hazards |
| menu | 0 | rows/buttons/tabs | none | fixed profile text | header back, tabs, reset | Home/Reports/Reports row return | header icon label; nav landmark |
