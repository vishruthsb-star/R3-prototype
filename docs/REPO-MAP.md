# R3 Prototype repository map

This is a small Vite/React single-page prototype. There is no router, backend, API client, authentication flow, or server-side state. Nearly all application behavior is in `src/App.tsx`.

## 1. Entry point and render tree

`index.html` supplies only `<div id="root"></div>` and loads `/src/main.tsx`. `src/main.tsx` imports the global Kendo theme and baseline styles through `src/index.css`, then calls `createRoot(document.getElementById('root')!).render(...)`. It mounts:

```
React StrictMode
└─ App
   └─ main.page-shell
      ├─ section.phone[aria-label="Site Safety"]
      │  ├─ aria-live status text
      │  └─ current screen view
      └─ (when active) Dialog JSX, portal-rendered to document.body
```

At the top level, `App` always returns `<main className="page-shell">`, containing the `.phone` section and its selected `view`. It may also render either of two `Dialog`s: the remove-hazard confirmation and the generic “outside the current prototype” dialog. The Dialog JSX is written next to `.phone`, but Kendo portals it to the document body by default; see the Kendo section.

The screen views are assembled from these local components: `Header`, `Bottom`, `Step`, `Field`, `Message`, `Choice`, `Row`, `Ppe`, `HazardCard`, `Review`, `Home`, `Previous`, `Hazards`, `Submitted`, and `Menu`.

## 2. Screen/routing model

`Screen` is a local string union, not a URL route:

```
'home' | 'checkin' | 'people' | 'add-person' | 'plan' |
'hazards' | 'ppe' | 'review' | 'submitted' | 'update' | 'menu'
```

`App` initializes `screen` as `'home'`. `nav(to)` clears validation error text and calls `setScreen(to)`; it neither changes the URL nor maintains a history stack. On each screen change, an effect focuses the element marked `data-screen-heading`.

| Screen | Component rendered | Ways into it | Transitions out |
| --- | --- | --- | --- |
| `home` | `Home` | Initial render; Menu’s home/reports path when status is not submitted/in progress; reset demo | Start/Resume and bottom Reports: `checkin`; prior-report rows: mark report submitted, then `submitted`; menu: `menu`. “View site plan” opens a dialog only. |
| `checkin` | `Step` titled “Site check-in” | Home start/resume; Menu home when report is in progress; Review edit | Back: `home`; Continue (enabled only after check-in): `people`. |
| `people` | `Step` titled “People on site” | Check-in Continue; add-person completion; Review edit | Back: `checkin`; Add person: `add-person`; Continue (enabled only when at least one person is on site): `plan`. |
| `add-person` | `Step` titled “Add person on site” | People Add person | Back: `people`; valid Add person appends a person and goes to `people`; missing name stays here and shows an error. |
| `plan` | `Step` titled “Plan of the day” | People Continue; Review edit | Back: `people`; Continue: `hazards`. |
| `hazards` | `Hazards` titled “Workplace hazards” | Plan Continue; PPE hazard Edit; Review hazard Edit | Back: `plan`; Continue (requires at least one hazard): `ppe`. Hazard editor Add/Save stays in/reopens `hazards`; Cancel/Remove returns to `hazards`; a hazard-row edit stays here. |
| `ppe` | `Step` titled “PPE per hazard” | Hazards Continue | Back: `hazards`; Continue: `review`; a per-hazard Edit opens that item on `hazards`. |
| `review` | `Step` titled “Review and submit” | PPE Continue | Back: `ppe`; Submit marks report submitted and goes to `submitted`; section edit links go to `checkin`, `people`, `plan`, or `hazards`. |
| `submitted` | `Submitted` | Review Submit; Home prior-report rows; update save/cancel/remove flows; Menu home when report is submitted | Update report / bottom Reports / Add hazard: initializes a new hazard then `update`; existing hazard row: `update`; menu: `menu`. |
| `update` | `Hazards` titled “Update report” | Submitted update/add or existing hazard edit | Back or editor Cancel: `submitted`; Save update: `submitted`; hazard editor Save: `submitted`; Remove: confirmation, then `submitted`. |
| `menu` | `Menu` | Header menu from Home/Submitted; Menu is also the fallback `else` branch in `App` | Header back, bottom Home/Reports, or Menu’s Reports row: chooses `submitted`, `checkin`, or `home` from report status; reset: `home`. Other menu rows and sign-out open dialogs only. |

The `Screen` union is exhaustive in intent, but the final `else` means an unexpected runtime string would render `Menu` rather than fail.

## 3. Data model and persistence

The local types in `App.tsx` are:

```ts
type Status = 'not_started' | 'in_progress' | 'submitted'
type Person = { id: string; name: string; company?: string; role?: string; isOnSite: boolean }
type Hazard = { id: string; category: string; description: string; severity: string; ppe: string[] }
type Report = {
  status: Status
  site: string
  checkedIn: boolean
  people: Person[]
  teamPlan: string
  personalPlan: string
  hazards: Hazard[]
  lastUpdated: string
}
```

The `initial` report contains:

- `status: 'not_started'`, `site: 'Data Center Site A'`, `checkedIn: false`, and `lastUpdated: '7:42 AM'`.
- Three on-site R3 people: John Briggs (Field technician), Maria Lopez (Electrician), and Aditi Shah (Safety lead).
- Team plan: “Install cable tray in Hall B”; personal plan: “Inspect scaffold and confirm exclusion zone before work.”
- Two hazards: a high-severity working-at-heights mobile-scaffold/cable-tray hazard with hard hat, safety glasses, and fall protection; and a medium electrical temporary-power hazard with hard hat, safety glasses, and cut-resistant gloves.

`useState<Report>(readDraft)` initializes state by calling `readDraft`. It reads `localStorage['site-safety-demo-report-v1']`, parses `{ version?: number; report?: Report }`, and accepts the saved report only when `version === 1` and `report` is present. Missing storage, invalid JSON, a version mismatch, and storage errors all fall back to `initial`.

An effect writes `{ version: 1, report }` to the same key after every report change. Storage write errors are intentionally ignored. “Reset demo and clear stored draft” removes that key, resets in-memory report state to the original `initial` object, then moves to `home`. No persisted screen, draft editor state, dialogs, notices, or selected work type exists. New person/hazard IDs use `crypto.randomUUID()`. `lastUpdated` is formatted from the current browser time when the paths using `save`/`stamp` update it; several direct state updates intentionally do not update it.

## 4. Layout wrappers and CSS

`src/index.css` first imports `@progress/kendo-theme-default/dist/all.css`. Its global app CSS sets universal `box-sizing: border-box`; sets root font/color/background; and makes `body` have `margin: 0`, `min-width: 320px`, and `min-height: 100svh`.

`src/App.css` defines the app shell:

| Selector | Behavior |
| --- | --- |
| `.page-shell` | `min-height: 100svh`; light page background; flex row with `justify-content:center`. It centers the phone column horizontally. At `min-width:500px`, it gets inline padding of 24px. |
| `.phone` | `width:100%` plus `max-width:390px`; `min-height:100svh`; white background; relative positioning; vertical flex container. It is the containing block for the app’s absolutely positioned bars. At `min-width:500px`, it gains 18px vertical margin and a shadow, while still retaining a 100svh minimum height. |
| `.screen` | Flexible scrollable content area (`flex:1; overflow:auto`) with 24px/16px padding and bottom clearance for navigation. The later accessibility block overrides bottom padding to 104px. |
| `.top` | In-flow header with minimum height 96px and a bottom border. |
| `.bottom` | App navigation, `position:absolute; bottom:0; left:0; right:0`, 76px high after the accessibility override. It is positioned against `.phone`, not the browser. |
| `.workflow` | Step-action footer, `position:absolute; bottom:0; left:0; right:0`, with safe-area-aware bottom padding and a minimum height of 72px. It too is positioned against `.phone`. |

Specific viewport/safe-area/positioning uses:

- `100svh`: `body`, `.page-shell`, and `.phone`; the `.phone` declaration is repeated inside the desktop and short-height media queries. These give the app a minimum *viewport-height* layout even when embedded in a shorter iframe.
- `position:absolute`: `.phone` is `relative`; `.bottom` and `.workflow` are absolute. The visually-hidden live region `.sr-only` is also absolute, as is a native select internal to Kendo’s `DropDownList` implementation.
- `position:sticky`: at `@media (max-height:650px)`, `.workflow` and `.bottom` become sticky; `.bottom` also gets `margin-top:auto`.
- `position:fixed`: there is no application-authored `position:fixed` selector in `src`; Kendo’s modal overlay styling is external and portal-based.
- `env(safe-area-inset-*)`: only `env(safe-area-inset-bottom)`, in `.workflow` padding. There is no top/left/right safe-area usage.

The effective phone width is its parent’s available width until 390px, then 390px. In a phone-sized iframe at or below 390px it fills iframe width; above 500px it becomes a centered 390px card with desktop padding/margin/shadow. `body` still refuses to lay out below 320px wide.

## 5. Kendo components and overlays

Directly used Kendo React components are:

- `Button` from `@progress/kendo-react-buttons`.
- `Dialog` and `DialogActionsBar` from `@progress/kendo-react-dialogs`.
- `DropDownList` from `@progress/kendo-react-dropdowns`.
- `Checkbox`, `Input`, and `TextArea` from `@progress/kendo-react-inputs`.
- `SvgIcon` from `@progress/kendo-react-common`, with icons from `@progress/kendo-svg-icons`.

`@progress/kendo-react-layout` is declared but is not imported by application code.

Portal/overlay implications:

- The two `Dialog` instances do create a React portal by default. No `appendTo` prop is supplied, so Kendo appends the dialog wrapper and its modal `.k-overlay` to `document.body`, outside `.phone` (but still inside the iframe document when the app runs in an iframe). The overlay is modal by default. Its coverage/centering is therefore based on the iframe document viewport, not the 390px `.phone` rectangle.
- Every used `DropDownList` also creates an anchored Kendo `Popup` when opened. No `popupSettings.appendTo` is supplied. Kendo’s popup default is the anchor element’s owner document body, so its animated popup/list container is portal-rendered outside `.phone`. It is positioned relative to the trigger and listens to window resize and scrolling. The current controls are Site, Work area, and Hazard category.
- Buttons, inputs, text areas, checkboxes, and SVG icons do not themselves create app-wide portals or fixed overlays. Kendo global theme CSS is loaded for the whole iframe document and can style any matching Kendo markup in that document.

## 6. Build and deployment configuration

`vite.config.ts` uses `@vitejs/plugin-react` and sets Vite `base: '/R3-prototype/'`. Production asset URLs therefore expect the app to be hosted below `/R3-prototype/`; the generated `dist/index.html` uses `/R3-prototype/favicon.svg` and `/R3-prototype/assets/...`.

`package.json` has `dev`, `build`, `lint`, and `preview` scripts. It has `gh-pages` in `devDependencies`, but it has **no** `deploy` or `predeploy` script and no gh-pages configuration. Consequently, there is no repository-defined “gh-pages deploy” command at present. The likely conventional deployment would need to build and explicitly publish `dist/` (for example, a manually run `gh-pages -d dist`), but that behavior is not scripted here.

`dist/` is an ignored build output directory. In the current working tree it contains:

- `index.html` — production entry HTML with base-prefixed asset URLs.
- `favicon.svg` and `icons.svg` — copied public assets.
- `assets/index-Bm-9xfTe.js` — bundled application JavaScript.
- `assets/index-Chk_dR4Y.css` — bundled CSS, including the Kendo theme and application styles.

The content hashes will change on a future build. The public source assets are `public/favicon.svg` and `public/icons.svg`; `src/assets/*` are present but not imported by the app.

## Whole-browser-viewport assumptions relevant to iframe embedding

These are the parts that may break, duplicate UI, or need revisiting when the app lives in a phone-sized iframe:

1. `body`, `.page-shell`, and `.phone` all use `min-height:100svh`. In an iframe, `svh` is the iframe viewport, not the parent page viewport. If the iframe is shorter than the prototype’s content/fixed-bar expectations, the app can scroll internally or grow beyond the intended embedded frame. The triple full-height ownership is redundant for an embed.
2. `.page-shell` supplies its own full-height gray canvas and horizontal centering; `.phone` supplies a full-height white surface. If the host already provides a phone frame/background/card, the app will nest another canvas/card. At iframe widths of at least 500px it also applies 24px shell padding, 18px phone margins, and a phone shadow—desktop preview chrome that may double up with the host.
3. `body { min-width:320px }` can cause horizontal overflow/clipping if the iframe is narrower than 320px.
4. Bottom navigation and step workflow actions are independently anchored to the bottom of `.phone` with absolute positioning and rely on manually matched `.screen` bottom padding. They assume one screen owns the full screen and there is only one bottom control system. A host-provided persistent bottom bar would duplicate it; content can be obscured if height assumptions change.
5. At iframe heights of 650px or less, CSS changes both bottom systems from absolute to sticky. That conditional behavior can produce different stacking/scrolling than the desktop implementation and is particularly likely in a phone iframe.
6. The workflow footer adds `env(safe-area-inset-bottom)`. In most desktop iframe contexts this resolves to zero; on an embedded mobile browser it may reserve space in addition to any safe-area padding the host/frame already handles. There is no matching top safe-area treatment.
7. Kendo dialogs portal to the iframe document body and show a modal overlay outside `.phone`. Their overlay/dialog geometry treats the iframe viewport as the owned viewport, so an open dialog can cover the iframe’s entire rectangle instead of just the internal phone surface.
8. Kendo dropdown lists portal to iframe `document.body` too. They can escape `.phone` bounds, stack above its absolute bars, and be clipped by the iframe boundary rather than the phone container. They do not have `appendTo`/popup container configuration in app code.
9. The global Kendo theme import and global `:root`/`body` rules own the iframe document styling. They will not leak across a normal cross-document iframe boundary, but they will affect any other content placed in the same iframe document.
10. There is no responsive embed contract: no supplied host class, CSS variables for external dimensions, resize observer, or parent-window coordination. The app uses its own CSS media queries and the iframe’s viewport dimensions as the source of truth.

