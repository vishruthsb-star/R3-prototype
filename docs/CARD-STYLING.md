# Card styling: what Kendo's Default theme defines, and how the app uses it

Every value below was read from the installed packages (`@progress/kendo-theme-default` **14.9.0**, `@progress/kendo-theme-core`, `@progress/kendo-react-layout` **16.3.0**). Nothing is estimated.

## Where the values came from

| Source | What it gave |
|---|---|
| `node_modules/@progress/kendo-theme-default/scss/card/_variables.scss` | the Card variables and their token defaults (all rows below) |
| `node_modules/@progress/kendo-theme-core/scss/components/card/_layout.scss`, `_theme.scss` | which CSS properties use which variable |
| `node_modules/@progress/kendo-theme-default/dist/all.css` | the compiled `.k-card` rules and the resolved token values |
| `node_modules/@progress/kendo-react-layout/card/Card.mjs` | the React `Card` renders `<div class="k-card k-card-vertical">`; it has no click behavior, and contains no license check |
| https://www.telerik.com/design-system/docs/components/card/ | read in full. It documents anatomy (title, subtitle, header, content area, body, action button, actions), the vertical and horizontal variants, the disabled state and action alignment. **It contains no colors, borders, radii, shadows, paddings or token names, and it does not link to a Styles page.** The framework pages it links to (React, jQuery, Blazor and others) were not read; the installed theme is the authority used here. |

## The Card in the Default theme

| Property | Variable | Token / value | Resolves to (Kendo defaults) | In this app |
|---|---|---|---|---|
| Background | `$kendo-card-bg` | `--kendo-color-surface-alt` = `oklch(from var(--kendo-color-surface) calc(l + 0.02) c h)`, surface = `oklch(98.51% 0 0)` | white (`oklch(100%)`) | same |
| Text | `$kendo-card-text` | `--kendo-color-on-app-surface` | near black | `#15232d` (our override) |
| Border width | `$kendo-card-border-width` | `1px` | 1px | same |
| Border color | `$kendo-card-border` | `--kendo-color-border` | `oklch(0% 0 0 / 0.08)`, about 1.2:1 on white | `#60717c` (our override, 3:1 or better) |
| Border radius | `$kendo-card-border-radius` | `--kendo-border-radius-lg` = `calc(var(--kendo-border-radius-base) * 1.5)` | 6px (base `0.25rem`) | 9px (our base is `0.375rem`) |
| **Shadow** | `$kendo-card-shadow` | **`null`**; the compiled rule is `.k-card{box-shadow:none}` | none | none |
| Body padding | `$kendo-card-body-padding-y` / `-x` | `--kendo-spacing-4` / `--kendo-spacing-4` | 16px / 16px | same |
| Header padding | `$kendo-card-header-padding-y` / `-x` | `--kendo-spacing-3` / `--kendo-spacing-4` | 12px / 16px | not used |
| Footer padding | `$kendo-card-footer-padding-y` / `-x` | `--kendo-spacing-2` / `--kendo-spacing-2` | 8px / 8px | not used |
| Actions padding, gap | `$kendo-card-actions-padding-*`, `-gap` | `--kendo-spacing-2` | 8px | not used |
| Title | `$kendo-card-title-*` | `--kendo-font-size-lg`, `--kendo-line-height-sm`, `--kendo-font-weight-normal`, margin-bottom `--kendo-spacing-2` | 16px / 1.25 / 400 | not used (our headings stay `<h2>`) |
| Subtitle | `$kendo-card-subtitle-*` | `--kendo-font-size-sm`, `--kendo-line-height-lg`, color `--kendo-color-subtle` | 12px | not used |
| Overflow | (layout) | `.k-card{overflow:hidden; display:flex; flex-direction:column; position:relative}` | | same |
| Focus | `$kendo-card-focus-border` | `.k-card:focus, .k-card.k-focus{border-color: var(--kendo-color-border-alt)}`; no focus shadow (`$kendo-card-focus-shadow: null`; the theme file carries the comment "the default theme is not supposed to elevate the Card on focus") | border-alt | not used: our focus ring is an outline on the inner button |
| Variants | `type` prop | `k-card-primary/info/success/warning/error` classes are **not defined** in the Default theme's CSS | none | tones are our own (below) |

**The Default theme's Card has no shadow and no elevation.** It is a 1px outlined box. An elevation scale exists in the theme (`--kendo-elevation-1` = `0 2px 3px rgba(0,0,0,.04)` up to `-5`), but no Card rule uses it. The brief for this change assumed a shadowed card; since the values were to be read, not guessed, neither variant here has a shadow. If a shadow is wanted, `--kendo-elevation-1` is the token to start from, and it would have to be added on purpose, because it is not what Kendo ships.

## How the app uses it: one `Card` in `src/ui/components.tsx`

One component, two variants, both drawn by Kendo's own `Card` and `CardBody` (`@progress/kendo-react-layout`, added as an exact dependency; the Card does not call the license check, so no key is needed) and by the theme's `.k-card` styles included in `src/ui/kendo.scss`.

| | Static | Tappable |
|---|---|---|
| Element | Kendo `Card` (`div.k-card`) around a `CardBody`. Gets `role="region"` (a name from `label` or `labelledBy`), `alert`, `status`, `alertdialog` or `article` when one is passed | the same `div.k-card`, whose only child is a Kendo `Button` that fills the card: a real `<button>` with an accessible name, not a div with a click handler |
| Background, radius, border width, body padding | exactly the table above | the same |
| Border color | `--kendo-color-border` | the same, which is 3:1 or better against the page (checked by `tests/states.spec.ts`) |
| Shadow | none (as Kendo) | none (as Kendo) |
| Target | | at least 56px high (`--kendo-spacing-14`), the whole card |
| Affordance | | a visible chevron `›` (or a given indicator such as `▾`/`▴` for an expandable card), bold text |
| Hover, pressed | | Kendo's flat Button hover and `.k-active` fills |
| Focus | | a 3px inset outline in `--kendo-color-primary` drawn inside the card (the card clips overflow, so an outward ring would be cut off) |
| Tones | `warning`, `danger`, `success`, `info`: a tinted background and border from `--kendo-color-*-subtle` / `--kendo-color-*`, plus a 4px accent on the start edge | the same |

A tone is never the only signal. Every flag, stop-work panel, status and error keeps its icon and its word in the content; tone only adds color around them (DD-19, DD-22).

The old 2px card borders (`.step-card`, `.final-card`, `.ui-question`, `.ui-section`) and the one-off panel styles (`.ui-panel`, `.ui-flag`, `.ui-stop`, `.ui-toast`, `.walk-hazard`, `.hazard-record`) are removed.
