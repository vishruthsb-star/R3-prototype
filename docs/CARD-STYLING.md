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
| Border color | `$kendo-card-border` | `--kendo-color-border` | `oklch(0% 0 0 / 0.08)`, about 1.2:1 on white | static cards: `color-mix(in srgb, var(--kendo-color-on-app-surface) 12%, transparent)`, set through the variable; tappable cards: `--kendo-color-border` (`#60717c`, our override, 3:1 or better) |
| Border radius | `$kendo-card-border-radius` | `--kendo-border-radius-lg` = `calc(var(--kendo-border-radius-base) * 1.5)` | 6px (base `0.25rem`) | 9px (our base is `0.375rem`) |
| **Shadow** | `$kendo-card-shadow` | **`null`** (stock): no `box-shadow` is emitted | none | `--kendo-elevation-2`, set through the variable (below) |
| Body padding | `$kendo-card-body-padding-y` / `-x` | `--kendo-spacing-4` / `--kendo-spacing-4` | 16px / 16px | same |
| Header padding | `$kendo-card-header-padding-y` / `-x` | `--kendo-spacing-3` / `--kendo-spacing-4` | 12px / 16px | not used |
| Footer padding | `$kendo-card-footer-padding-y` / `-x` | `--kendo-spacing-2` / `--kendo-spacing-2` | 8px / 8px | not used |
| Actions padding, gap | `$kendo-card-actions-padding-*`, `-gap` | `--kendo-spacing-2` | 8px | not used |
| Title | `$kendo-card-title-*` | `--kendo-font-size-lg`, `--kendo-line-height-sm`, `--kendo-font-weight-normal`, margin-bottom `--kendo-spacing-2` | 16px / 1.25 / 400 | not used (our headings stay `<h2>`) |
| Subtitle | `$kendo-card-subtitle-*` | `--kendo-font-size-sm`, `--kendo-line-height-lg`, color `--kendo-color-subtle` | 12px | not used |
| Overflow | (layout) | `.k-card{overflow:hidden; display:flex; flex-direction:column; position:relative}` | | same |
| Focus | `$kendo-card-focus-border` | `.k-card:focus, .k-card.k-focus{border-color: var(--kendo-color-border-alt)}`; no focus shadow (`$kendo-card-focus-shadow: null`; the theme file carries the comment "the default theme is not supposed to elevate the Card on focus") | border-alt | not used: our focus ring is an outline on the inner button |
| Variants | `type` prop | `k-card-primary/info/success/warning/error` classes are **not defined** in the Default theme's CSS | none | tones are our own (below) |

**The stock Default theme's Card has no shadow.** `$kendo-card-shadow` is `null`, and the theme's `box-shadow()` mixin emits nothing for a null value, so a stock `.k-card` computes `box-shadow: none` (the same in the browser: a Kendo `Card` rendered with no configuration has no shadow). That is why the first attempt showed none: it copied the stock values. The theme does ship an elevation scale (`--kendo-elevation-1` = `0 2px 3px rgba(0,0,0,.04)` up to `-5`); no Card rule uses it.

## Configured through Kendo's own Card variables

`src/ui/kendo.scss` sets two of the theme's documented Card variables when it loads the theme, using Kendo tokens only:

```scss
@use '@progress/kendo-theme-default/scss/index.scss' as * with (
  $kendo-card-shadow: var(--kendo-elevation-2),
  $kendo-card-border: color-mix(in srgb, var(--kendo-color-on-app-surface) 12%, transparent)
);
```

Because it is the theme's own variable, **every** `.k-card` gets the same values, ours and a stock Kendo `Card` alike. Nothing is hard-coded in `components.css`. `--kendo-elevation-2` is the lightest elevation that is clearly visible on a white page (elevation 1 is 4% black, which is not).

### Ground truth, measured in the browser

`?gallery=1` renders a stock Kendo `Card` ("Kendo reference", `KendoReferenceCard`) directly above our static `Card`. `tests/cards.spec.ts` reads the computed style of both and requires them to be equal, and requires the Home card to equal the reference. Measured:

| Property | Kendo reference card | Our static card | Token |
|---|---|---|---|
| box-shadow | `rgba(0,0,0,.06) 0 4px 6px 0, rgba(0,0,0,.12) 0 4px 16px 0` | identical | `--kendo-elevation-2` via `$kendo-card-shadow` |
| border | 1px solid, `color-mix(in srgb, on-app-surface 12%, transparent)` | identical | `$kendo-card-border`, `--kendo-color-on-app-surface` |
| border-radius | 9px | identical | `--kendo-border-radius-lg` (base `0.375rem` x 1.5, our override of Kendo's `0.25rem`) |
| body padding | 16px on all sides | identical | `--kendo-spacing-4` |
| background | `oklch(1 0 0)` (white) | identical | `--kendo-color-surface-alt` |

## How the app uses it: one `Card` in `src/ui/components.tsx`

One component, two variants, both drawn by Kendo's own `Card` and `CardBody` (`@progress/kendo-react-layout`, an exact dependency; the Card does not call the license check) and by the theme's `.k-card` styles included in `src/ui/kendo.scss`.

| | Static | Tappable |
|---|---|---|
| Element | Kendo `Card` (`div.k-card`) around a `CardBody`. Takes `role="region"` (named by `label` or `labelledBy`), `alert`, `status`, `alertdialog` or `article` when needed | the same `div.k-card`, whose only child is a Kendo `Button` that fills it: a real `<button>` with an accessible name, not a div with a click handler |
| Shadow, radius, padding, background | exactly the table above | the same |
| Border | the light 1px outline above (no heavy border) | 1px in `--kendo-color-border` (`#60717c`), 3:1 or better against the page, so the control is bounded without relying on the shadow |
| Target | | at least 56px high (`--kendo-spacing-14`), the whole card |
| Affordance | | a visible chevron `›` (▾/▴ for an expandable card), bold text |
| Hover, pressed | | Kendo's flat Button hover and `.k-active` fills |
| Focus | | a 3px inset outline in `--kendo-color-primary` drawn inside the card (the card clips its overflow, as Kendo's does) |
| Tones | `warning`, `danger`, `success`, `info`: a tinted background and a border from `--kendo-color-*-subtle` / `--kendo-color-*`, plus a 4px accent on the start edge. The shadow stays | the same |

A tone and a shadow are never the only signal: every flag, stop-work panel, status and toast keeps its icon and its word in the content (DD-19, DD-22).

## What could cancel a shadow, and what was found

Searched: every `box-shadow` and `overflow` in `src/**/*.css` (the iPhone frame's CSS excluded), the global resets, the `.is-embedded` rules, the fluid-layout rules and the Kendo theme output.

| Candidate | Finding |
|---|---|
| The theme | **The cause.** `$kendo-card-shadow: null`, so no shadow is emitted. Fixed by configuring the theme's variable (above). |
| Global resets (`index.css`, `.ui` base rules) | none touches `box-shadow` |
| `.is-embedded` rules (iPhone frame) | none touches `box-shadow`; they only set heights and the island padding |
| Fluid-layout rules (`App.css`, the 900px media query) | none touches `box-shadow` |
| `box-shadow: none !important` | only Kendo's **flat Button**, which is the button inside a tappable card, not the card itself. The nav tab bar and the text-field outline use `box-shadow` on purpose |
| `.k-card{overflow:hidden}` | does not clip the card's own shadow (a shadow is drawn outside the box); it would clip a nested card's shadow at the outer card's edge, and the nested cards sit 16px inside their parent's padding |
| Scrolling parents (`.steps-scroll`, `.home-scroll`, `.final-screen`, `.final-content`) | **A second cause, fixed.** They clip at their padding box. The shadow reaches about 20px below a card (4px offset plus a 16px blur), and the bottom padding was 16px, so the last card's shadow was cut off. `.steps-scroll` and `.final-content` now have 24px bottom padding (`.home-scroll` already had 24px). The side padding is 16px, which holds the blur |
| `html, body { overflow-x: clip }` | cards are 16px from the screen edges; the blur fits |

The old 2px card borders (`.step-card`, `.final-card`, `.ui-question`, `.ui-section`) and the one-off panel styles (`.ui-panel`, `.ui-flag`, `.ui-stop`, `.ui-toast`, `.walk-hazard`, `.hazard-record`) are removed.
