# Kendo migration plan: rebuilding the UI layer on the Telerik / Kendo design system

**Sections 0 to 6 are the plan, written before any code changed. Section 7 records what was then built, which components are Kendo and which stayed custom, and what the migration found that the plan did not predict.**

## 0. Read this first

### What was read, and where

| Source | Where it came from |
|---|---|
| `docs/DESIGN-DECISIONS.md`, `docs/TRACEABILITY.md`, `docs/SCHEMA-NOTES.md`, every file in `src/ui/` | **Not on this branch.** The working branch is `kendo-design-system`, cut from the original R3 prototype (`e65a014`). It has no `docs/` and no `src/ui/`. I read all of them from branch `final-prototype` with `git show` (no checkout). The `src/ui/` there is the current custom component library: `tokens.css`, `components.css`, `components.tsx`, `Gallery.tsx`. |
| `package.json` | This branch. It declares Kendo; `final-prototype` does not (Kendo was removed in the accessibility pass). |
| The five Telerik pages | Fetched. See "How much the five pages helped" below. |
| Package facts (versions, token values, component props, ARIA, licensing) | Read from the **published npm tarballs** of the versions pinned in `package-lock.json`, downloaded into a scratch folder outside the repo. Nothing was installed into the project. |
| Contrast figures | Computed by script from those tarballs and from our token values. |

**Nothing here was observed running.** No Kendo component was rendered in this project. Every behavior statement is from reading source or CSS, and anything I could not confirm is marked **unverified** and listed as a spike check in section 6.

### How much the five pages helped

| Page | What it actually contains |
|---|---|
| `design-system/docs/foundation/get-started/` | Not a foundation overview. It describes setting up the "Kendo Design AI plugin" for coding agents (a `DESIGN.md` file, `kendo-design` and `kendo-themes` skills). It links to the foundation guides (color, typography, spacing, elevation, border radius, motion). No sizing or touch-target content. |
| `design-system/docs/themes/get-started/introduction/` | Lists six themes (**Meridian**, Bootstrap, Material, Fluent, Default, Classic). Says themes are "Sass-based themes written in SCSS", each "a single CSS file", compiled with Dart Sass. States that from Kendo Themes v14.0.0 **Meridian is the recommended starting point for new projects**, and that existing projects can stay on Default. Says nothing on customization. |
| `design-system/docs/foundation/guides/design-tokens/introduction/` | A generic definition of a design token, with illustrative `$primary` examples. No `--kendo-*` names, no categories, no size tokens. |
| `design-system/docs/themes/kendo-themes/default/customization/` | The useful one. Three ways to customize: helper functions (`k-color()`, `k-spacing()` ...), **CSS custom properties overridden in `:root`**, and Sass variables via `@use '@progress/kendo-theme-default/scss/all.scss' as * with (...)`. Typography is the exception: it needs the `k-body` class and `$kendo-enable-typography: true`. States that from **Kendo Themes v14 the themes derive hover, active, subtle and on-surface colors with CSS relative colors**. |
| `kendo-react-ui/components/styling/customizing/` | ThemeBuilder, Sass `@use ... with`, CSS variables ("supported from theme version 8.0.0 and KendoReact 8.0.0"), and overriding with custom CSS. **Nothing on component `size` props, nothing on license activation or the watermark.** |

So the pages settled how theming works. Component sizes, ARIA behavior and licensing came from the package source.

### The seven findings that shape the plan

1. **Kendo is not installed.** `package.json` declares it and the lockfile pins it, but `node_modules/@progress/` is empty. `npm ci` is needed first.
2. **The pinned theme (14.9.0) supports both** compiled CSS with CSS custom properties **and** Sass. Runtime customization works without a Sass build.
3. **Kendo's default focus ring is practically invisible**: `box-shadow: 0 0 0 2px` at 8% opacity. This alone breaks DD-22 until overridden.
4. **Kendo's default borders are 8% and 16% black**: 1.20:1 and 1.45:1 on white. DD-22 needs 3:1 for borders. Inputs, buttons and checkboxes all use `--kendo-color-border`.
5. **No Kendo size reaches 56px.** A `large` button is about 42px; a `large` checkbox or radio is 20px. DD-05 can only be met with our own CSS on top.
6. **Kendo has no component-level CSS variables** (0 of 281 `:root` variables name a button, input, chip, radio or checkbox). Sizing a component means a CSS override or a Sass build. Tokens alone cannot do it.
7. **Only some Kendo components check the license.** Everything we would use (Button, Checkbox, RadioGroup, TextBox, TextArea, ProgressBar, BottomNavigation, Card, Dialog) does not. The DropDownList and ComboBox family does.

---

## 1. Installed packages and the theme's customization model

### Versions

| Package | Declared (`package.json`, this branch) | Locked (`package-lock.json`) | Installed in `node_modules` now |
|---|---|---|---|
| `@progress/kendo-react-buttons` | `^16.3.0` | 16.3.0 | **not installed** |
| `@progress/kendo-react-dialogs` | `^16.3.0` | 16.3.0 | **not installed** |
| `@progress/kendo-react-dropdowns` | `^16.3.0` | 16.3.0 | **not installed** |
| `@progress/kendo-react-inputs` | `^16.3.0` | 16.3.0 | **not installed** |
| `@progress/kendo-react-layout` | `^16.3.0` | 16.3.0 | **not installed** |
| `@progress/kendo-svg-icons` | `^5.5.0` | 5.5.0 | **not installed** |
| `@progress/kendo-theme-default` | `^14.9.0` | **14.9.0** | **not installed** |

Locked transitive Kendo packages: `kendo-theme-core` 14.9.0, `kendo-theme-utils` 14.9.0, `kendo-react-common` 16.3.0, `kendo-react-popup` 16.3.0, `kendo-react-animation` 16.3.0, `kendo-react-intl` 16.3.0, `kendo-react-labels` 16.3.0, `kendo-react-progressbars` 16.3.0, `kendo-react-treeview` 16.3.0, `kendo-licensing` 1.13.0.

`npm ls` reports all seven as UNMET DEPENDENCY on this branch. `final-prototype` has none of them: they were removed in the accessibility pass because the Kendo theme was 785 kB of CSS and no Kendo component was in use.

### Sass or CSS variables?

**Both, in 14.9.0.** Verified in the published package:

| | |
|---|---|
| Compiled CSS | `dist/all.css` (792,171 bytes) plus per-swatch files (`default-blue.css`, `default-green.css`, ...). It defines **281 CSS custom properties on `:root`**, including `--kendo-color-primary`, `--kendo-spacing-*`, `--kendo-border-radius-*`, `--kendo-font-size*`. |
| Sass sources | `scss/all.scss`, `scss/index.scss` and one folder per component. Dart Sass (the page: Dart Sass only; Node Sass is unsupported; the React page says Sass migrated to Dart Sass after v10.0.0). |
| Runtime override | `:root { --kendo-color-primary: ... }` loaded after the theme CSS. The Default page documents this. The page does not explicitly promise it works on the precompiled `dist/all.css`, but the variables are present there, so it does. |
| Build-time override | `@use '@progress/kendo-theme-default/scss/all.scss' as * with ($kendo-colors: (primary: #005a9c))`. Needs `sass` in the toolchain (Vite supports it with the `sass` package). **Not in this project today.** |
| Typography | CSS variables exist for sizes and families, but typographic classes (`k-body`, `k-h1`...) need the Sass flag `$kendo-enable-typography`. |
| What the CSS variables cannot do | Component dimensions. The compiled CSS has **no component-level variables** (no `--kendo-button-*`, `--kendo-input-*`). Button padding, input height and checkbox size come from fixed rules using the global spacing and font tokens. Changing them means either Sass component variables (e.g. `$kendo-button-bg`, `$kendo-button-padding-*`) or our own override CSS. |
| Color derivation | In 14.9.0 hover, active, subtle, emphasis and on-primary colors are computed with CSS relative color syntax (`oklch(from var(--kendo-color-primary) calc(l - 0.044) ...)`). Setting one `--kendo-color-primary` re-derives the rest. Needs a browser with relative color support: **unverified which versions; check before committing** (section 5). |

**Recommended customization route: CSS variables plus a small override layer, no Sass**, at least for the first spike. Sass is the fallback if the override layer grows.

**Theme choice is an open decision.** The pinned package is `kendo-theme-default`. Telerik now recommends **Meridian** ("a modern, accessible theme") for new projects. Because we override every color, border and size anyway, the choice mainly affects how much we must override. It is cheap to compare in the spike (`@progress/kendo-theme-meridian`).

---

## 2. Our tokens mapped to Kendo tokens

Source: `src/ui/tokens.css` and the sizes used across `components.css`, on `final-prototype`.

### Colors

OKLCH values are our hex values converted by script. "Kendo default" is the value in `dist/all.css` 14.9.0.

| Our token | Value (OKLCH) | Kendo token | Kendo default and what it gives | Action |
|---|---|---|---|---|
| `--ui-blue` | `#005a9c` (45.98% 0.129 249.65) | `--kendo-color-primary` | `oklch(69.85% 0.1923 27.19)` = `#ff6358` coral. **White text on it is 2.93:1.** | **Set.** With ours, Kendo derives white on-primary at 7.14:1. |
| `--ui-blue-hover` | `#004b82` | `--kendo-color-primary-hover` | derived (`l - 0.044`) | **Derive.** Computed `#004e88`, white on it 8.62:1. Close enough to drop our own token. |
| (active state) | none | `--kendo-color-primary-active` | derived (`l - 0.088`) | Derive: `#034273`, 10.36:1. |
| `--ui-ink` | `#15232d` (24.83% 0.027 240.31) | `--kendo-color-on-app-surface` | derived from the surface: `#3d3d3d`, 10.86:1 on white | **Set** to keep our 16.0:1 body text. |
| `--ui-bg` | `#fff` | `--kendo-color-app-surface` | `oklch(100% 0 0)` = white | Same. No action. |
| `--ui-muted` | `#334955` (39.21% 0.034 232.61) | `--kendo-color-subtle` | `oklch(51.03% 0 0)` = `#666666`, **5.74:1** (below our 7:1) | **Set.** Also used by Kendo for hints and secondary text. |
| `--ui-border` | `#60717c` (53.86% 0.027 236.39) | `--kendo-color-border` and `--kendo-color-border-alt` | 8% black = `#ebebeb`, **1.20:1**; 16% black = `#d6d6d6`, **1.45:1** (need 3:1) | **Set both** to a solid color. Kendo inputs, buttons and checkboxes read `--kendo-color-border`; input focus reads `-alt`. |
| `--ui-success` | `#124f2e` (38.01% 0.083 154.93) | `--kendo-color-success` | `oklch(67.45% 0.2171 139.99)` = `#37b400`, 2.73:1 as text | **Set.** Derived subtle background and on-subtle text follow. |
| `--ui-warning` | `#6b4300` (41.94% 0.090 71.23) | `--kendo-color-warning` | `oklch(84.22% 0.1727 84.58)` = `#ffc000`, 1.64:1 as text | **Set**, but see note 1. |
| `--ui-danger` | `#8c1812` (41.54% 0.152 28.79) | `--kendo-color-error` | Kendo's name is **error**, not danger (`--kendo-color-danger` does not exist) | **Set.** |
| `--ui-success-bg`, `-warning-bg`, `-danger-bg`, `-neutral-bg` | `#e5f5eb`, `#fff4d8`, `#fde9e8`, `#e8edf0` | `--kendo-color-{success,warning,error}-subtle`, `--kendo-color-base-subtle` | derived from the base color at a fixed lightness (0.9326, 0.9674 ...) | **Derive.** Our hand-picked tints will change slightly. Re-check the pill contrast (needs 7:1) in the spike. |

Note 1: setting `--kendo-color-warning` to our dark brown also changes any Kendo warning fill (a warning-colored Button, for example). Our banners use a dark border plus text on a pale tint, which is Kendo's "subtle" pattern, so this is acceptable. We do not plan to use filled warning buttons.

### Typography

| Our value | Where | Kendo token | Kendo default | Action |
|---|---|---|---|---|
| Body 17px, line height 1.45 | `.ui` | `--kendo-font-size`, `--kendo-line-height` | `0.875rem` (14px), `1.4285714286` | **Set** `--kendo-font-size: 1.0625rem` and `--kendo-line-height: 1.45`. Every Kendo control inherits from `--kendo-font-size`; at 14px, iOS Safari zooms the page on input focus (inputs under 16px), which would be a regression. |
| Labels 18px, h1 26px, hints 15px | `.ui-label`, headings | `--kendo-font-size-{xxs..xl}` = 8, 10, 12, 14, 16, 20px | no 17, 18 or 26px token | **Keep custom.** No Kendo token matches, and Kendo heading classes need the Sass flag. |
| Weights 600 and 700 | buttons, labels | `--kendo-font-weight-semibold` (600), `-bold` (700) | same values | Map directly. |
| Font family | `index.css` (`Inter, system-ui ...`) | `--kendo-font-family` | `inherit` | **No action.** Kendo inherits from `body`. |

### Spacing, radius, elevation, motion

| Our value | Kendo token | Resolves to | Note |
|---|---|---|---|
| 4px | `--kendo-spacing-1` | 0.25rem | `--kendo-spacing-base` is `0.25rem`; every spacing token is a multiple |
| 8px (gap) | `--kendo-spacing-2` | 0.5rem | the DD-05 gap |
| 12px | `--kendo-spacing-3` | 0.75rem | |
| 16px (`--ui-pad`) | `--kendo-spacing-4` | 1rem | |
| 24px | `--kendo-spacing-6` | 1.5rem | |
| **56px (`--ui-touch`)** | `--kendo-spacing-14` | **3.5rem = 56px exactly** | not a component size, but the token gives the exact number |
| **64px (`--ui-nav`)** | `--kendo-spacing-16` | 4rem | |
| 720px (`--ui-read`) | none | | keep custom |
| Radius 6px (buttons, fields) | `--kendo-border-radius-md` | `0.25rem` (4px) by default | **Set** `--kendo-border-radius-base: 0.375rem`; then md = 6px, lg = 9px, xl = 12px |
| Radius 8px (cards) | `--kendo-border-radius-lg` | 9px after the change above | accept 9px, or keep 8px custom |
| Radius 10px (hazard record) | `--kendo-border-radius-xl` | 12px | accept or keep custom |
| Radius 999px (pills) | `--kendo-border-radius-full` | | direct |
| Elevation | `--kendo-elevation-1..3` | | we use borders, not shadows; no mapping needed |
| Motion | `--kendo-transition-rapid` etc. | | we have none. The theme includes a `prefers-reduced-motion` rule (verified). |

### Component size

Kendo components take `size` = `xs | small | medium | large`. Resulting heights, computed from the theme rules:

| Component | `medium` | `large` | Ours (DD-05) |
|---|---|---|---|
| Button | 4+4px padding + 14px × 1.4286 line + 2px border ≈ **30px** | 8+8px + 16px × 1.5 + 2px ≈ **42px** | **56px** |
| Checkbox / Radio | not computed (the `large` rule is below) | **20px** (`--kendo-spacing-5`) | 56px target |
| Switch | not computed | 68 × 34px | |
| Chip | not computed | roughly 26px (6px block padding, 14px × 1.0 line height, plus border) | 56px |
| Input / TextBox | not computed | not computed; it uses the same font and spacing scale as Button, so expect a similar figure | 56px |

**No Kendo size reaches DD-05.** The prototype R3 already worked around this: its `App.css` set `min-height: 56px`/`64px`/`76px` on Kendo buttons by hand. The override layer is unavoidable.

### Focus

| Ours | Kendo 14.9.0 |
|---|---|
| `.ui :focus-visible { outline: 3px solid var(--ui-blue); outline-offset: 2px }` | Buttons, inputs, chips: `box-shadow: 0 0 0 2px color-mix(in srgb, var(--kendo-color-on-app-surface) 8%, transparent)`. Focus state is driven mostly by a JS-set class (`.k-focus`, 220 selectors) and only 4 `:focus-visible` rules. `.k-button` also sets `outline: none`. |

**Action:** keep our focus rule as the single source and make it win over `.k-focus` and the Kendo shadow. See risk 2.

### Draft override block (documentation only; not applied anywhere)

```css
/* Loaded after @progress/kendo-theme-default/dist/all.css */
:root {
  --kendo-color-primary: #005a9c;
  --kendo-color-on-app-surface: #15232d;
  --kendo-color-subtle: #334955;
  --kendo-color-border: #60717c;
  --kendo-color-border-alt: #60717c;
  --kendo-color-success: #124f2e;
  --kendo-color-warning: #6b4300;
  --kendo-color-error: #8c1812;
  --kendo-font-size: 1.0625rem;
  --kendo-line-height: 1.45;
  --kendo-border-radius-base: 0.375rem;
  --app-touch: var(--kendo-spacing-14);   /* 56px */
  --app-nav: var(--kendo-spacing-16);     /* 64px */
}
```

Side effect to check: `--kendo-color-border` also colors Kendo dividers and card outlines, which become much more prominent.

---

## 3. Every component in `src/ui/`

Public props are those of `src/ui/components.tsx` on `final-prototype`. Kendo facts are from the 16.3.0 packages (props from the type definitions, ARIA from the compiled source).

**Key to the DD columns.** DD-05 = min 56px target, 8px gaps, no default selection, full-width, check icon plus text (not color alone). DD-22 = contrast, labels, keyboard.
✓ = Kendo meets it as shipped. ◐ = achievable with our CSS or props. ✗ = Kendo cannot, or contradicts it. **?** = unverified, needs the spike.

**Verdicts.** **Replace** = use the Kendo component as is. **Wrap** = a thin component of ours renders the Kendo component and restyles it. **Keep** = keep our markup, use Kendo tokens.

**Result: 0 replace, 11 wrap, 6 keep** across the 17 components (`ChipPicker` counts as a wrap because it is a composition of two wrapped parts). No component can be replaced by a Kendo component as is, because none reaches 56px and none lets us keep the radio semantics and the no-default rule without our own code.

| Component | Public props | Kendo candidate | DD-05 | DD-22 | Verdict |
|---|---|---|---|---|---|
| `SegmentedAnswer` | `value` ('yes'/'no'/'na'/'unanswered'), `onChange`, `hideNa?`, `label?` | `SegmentedControl` (free), or `Button` | ◐ / ✗ (see below) | ◐ | **Wrap `Button`** |
| `ChoiceList` | `choices` ({value, label, description?, disabled?}[]), `value?`, `onChange`, `label`, `className?` | `RadioGroup` or `Button` | ◐ | ◐ | **Wrap `Button`** |
| `OptionList` | `options` (string[]), `value?`, `onChange`, `label?` | same as `ChoiceList` | ◐ | ◐ | **Wrap `Button`** (shares one implementation with `ChoiceList`) |
| `ToggleTile` | `options`, `values`, `onChange`, `label?` | `Button` (`togglable`, `selected`) or `ChipList` (`selection="multiple"`) | ◐ | ✓ / ◐ | **Wrap `Button`** |
| `TextField` | `label`, `value`, `onChange`, `helper?`, `error?`, `type?`, `autoComplete?` | `TextBox` | ◐ | ◐ | **Wrap `TextBox`** |
| `TextArea` | same props as `TextField` | `TextArea` | ◐ | ◐ | **Wrap `TextArea`** |
| `ChipPicker` | `options`, `values`, `onChange`, `text`, `onTextChange`, `label?`, `helper?`, `multiline?`, `chipsLabel?` | composition of the two above | follows its parts | follows its parts | **Wrap** (follows `ToggleTile` + `TextField`/`TextArea`) |
| `NumberField` | `label`, `value` (string), `onChange`, `unit` | `NumericTextBox`, or `TextBox` with `suffix` | ◐ | ◐ / ✗ | **Wrap `TextBox`** with `inputMode="decimal"` and a `suffix` unit |
| `StopWorkPanel` | `text` | none in the pinned packages | n/a | needs `role="alert"` | **Keep** |
| `FlagBanner` | `heading`, `text` | none in the pinned packages | icon + text | needs `role="status"` | **Keep** |
| `QuestionCard` | `label`, `info?`, `children` | `Card` | ✓ | ✓ if we keep `<section>` + label | **Keep** |
| `StepHeader` | `title`, `step`, `next` | `ProgressBar` (free) for the bar; `Stepper` rejected | ✓ | ◐ | **Wrap `ProgressBar`** |
| `BottomActionBar` | `label`, `back`, `onBack`, `onNext`, `disabled?`, `reason?` | two `Button`s | ◐ | ◐ (aria-disabled) | **Wrap `Button`** |
| `StatusPill` | `status` (4 values) | `Chip` | icon + text | ✓ | **Keep** |
| `Toast` | `show`, `text?` | `Notification` (separate package, not pinned) | n/a | live region | **Keep** |
| `PhotoPicker` | `value?`, `onChange` | `Upload` / `FileSelect` (separate package, not pinned) | ◐ | ✓ native | **Keep** |
| `SectionCard` | `title`, `status`, `detail?`, `onClick` | `Button` (outline), or `Card` | ◐ | ✓ | **Wrap `Button`** |

Plus two things outside `src/ui/` that belong to the UI layer: the **bottom navigation** (`final-nav` in `App.tsx`) and the internal `radioGroup()` keyboard helper. Both are covered below.

### Reasons, component by component

**`SegmentedAnswer` (Yes / No / N/A)**
- `SegmentedControl` renders `role="group"` with `aria-pressed` buttons, not a `radiogroup`. Our tests, axe checks and screen-reader model use radios (`getByRole('radio')` appears throughout `tests/`).
- Its segments are contiguous with a sliding thumb. That contradicts the 8px gaps in DD-05.
- With no `value`, whether it leaves everything unselected (DD-04) is **unverified**.
- `Button` spreads unknown props onto the `<button>` (`...x` in its source), so `role="radio"`, `aria-checked` and `tabIndex` pass through. We keep the roving-tabindex hook and get Kendo's look and tokens. `layoutMode` is irrelevant then; we keep our own grid with `gap: var(--kendo-spacing-2)`.
- Check icon: our `<span aria-hidden>✓</span>` or a Kendo `svgIcon` (`checkIcon` from `kendo-svg-icons`), always next to the text.

**`ChoiceList` and `OptionList` (single choice, full-width, optional description)**
- Kendo `RadioGroup` is the semantically richest candidate: `<ul role="radiogroup">` with native radio inputs, so arrow keys, form behavior and screen-reader support are native.
- But the native radio is 20px at `large`, and our requirement is a 56px full-width card with a description. That means hiding the input and styling the label as the card: a heavier restyle than wrapping `Button`.
- Wrapping `Button` keeps the card look and the exact semantics we already tested. The `RadioGroup` route stays an option if native form semantics become a requirement.

**`ToggleTile`**
- `Button` with `togglable`/`selected` gives `aria-pressed` out of the box, which is the model we use today.
- `ChipList selection="multiple"` is a `listbox` of `option`s with `aria-multiselectable`. It would change the screen-reader model for every PPE, who-was-told and chip control, and does not suit 56px tiles in a 2-column grid.
- No default selection holds in both (no preselection unless we pass it). Check icon: `startIcon`/`svgIcon` on `Button`, or `selectedIcon` on `Chip`.

**`TextField` / `TextArea`**
- `TextBox` has no `label` prop. Label association must stay ours: `<label htmlFor>` plus `inputAttributes={{ id, 'aria-describedby', 'aria-invalid', type, autoComplete }}`. These spread onto the inner `<input>` (verified in `TextBox.js`).
- `TextArea` accepts `id`, `ariaDescribedBy`, `rows`, `autoSize`.
- The height is about 42px at `large`; we need `min-height: var(--app-touch)`. The font must be at least 16px (see the typography row above).
- The border contrast depends on the `--kendo-color-border` override.

**`NumberField`**
- `NumericTextBox` renders `role="spinbutton"`, parses and formats values, and commits on blur. Our rule needs free typing with immediate `onChange` as a string, and the task checks `Number.isFinite`. The parsing behavior is a risk for partial input like `4.`.
- `TextBox` with `inputAttributes={{ inputMode: 'decimal' }}` and `suffix={unit}` keeps our string semantics and uses Kendo's styling.

**`StopWorkPanel`, `FlagBanner`, `Toast`**
- The pinned packages contain no alert/banner component. `Notification` is a separate package (`@progress/kendo-react-notification`, not in the lockfile) and is a stacked, auto-closing, fixed-position popup. Our toast is an inline sticky live region, and the stop-work panel must be `role="alert"` and always visible.
- Keep ours. Use Kendo tokens: `--kendo-color-error-subtle` / `-on-subtle`, `--kendo-color-warning-subtle` / `-on-subtle`.

**`QuestionCard`**
- Kendo `Card` is a styled `div`. Ours is a `<section>` with a label and an info disclosure whose accessibility we tested. Using `Card` would add no behavior. Use `--kendo-border-radius-lg` and the border token.

**`StepHeader`**
- `ProgressBar` (free) renders `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and takes an `ariaLabel`. We also need `aria-valuetext="Step X of 6"`; whether the component passes it through is **unverified**.
- `Stepper` (free) is a labelled multi-step indicator. Six steps do not fit at 320px and it would duplicate the "Step X of 6" text.
- The `<h1>` and the "Next: ..." line stay ours.

**`BottomActionBar`**
- Two Kendo `Button`s (`themeColor="primary"` and an outline one).
- **Do not use Kendo's `disabled` prop.** It sets the native `disabled` attribute, which removes the button from the tab order and breaks the "blocked Continue explains itself" behavior (DD-17). Pass `aria-disabled` and guard `onClick` ourselves, as today. `Button` spreads unknown props, so this works; **verify in the spike**.
- The sticky container and the reason paragraph stay ours.

**`StatusPill`**
- A pill is static text with an icon. `Chip` is an interactive control (`aria-pressed`/`aria-selected`, focusable). A status badge component lives in `@progress/kendo-react-indicators`, which is not pinned.
- Keep ours with the subtle/on-subtle tokens. Neutral uses `--kendo-color-base-subtle` and its on-subtle color.

**`PhotoPicker`**
- Needs a native `<input type="file" capture="environment">`. `Upload`/`FileSelect` are in another package and bring file lists and async upload UI we do not need. Keep ours.

**`SectionCard`**
- One large tappable card with a title, a pill and a detail line. A `Button` (outline, full width, block content) is the closest fit; `Card` is not interactive by itself.

**Bottom navigation (shell, not in `src/ui/`)**
- `BottomNavigation` (free) renders `<nav aria-label>`; its items' ARIA (`aria-current`?) is **unverified**. It needs 64px, an 8px gap, and from 900px the left-rail layout (it has an `itemFlow` prop). `positionMode` `fixed` would overlap our sticky action bar inside the flex column.
- Treat as a spike item; keep ours if it cannot do the rail.

**`radioGroup()` keyboard helper**
- Kendo's `Button` does not provide roving tabindex or arrow keys. Keep this helper regardless; it is what makes the radio groups keyboard-complete.

---

## 4. Licensing

### How this project activates a license key

**It does not.** I found no key anywhere: no tracked or untracked key file, no `.npmrc`, no `TELERIK_LICENSE`, `KENDO_UI_LICENSE` or `TELERIK_LICENSE_PATH` environment variable, no `~/.telerik` or `%APPDATA%\Telerik` folder. The `.gitignore` has no entry for key files. There is no CI workflow; deploys are `npm run predeploy` (a build) then `gh-pages -d dist`, run from a developer machine.

### How activation works in the pinned version (`@progress/kendo-licensing` 1.13.0)

- **`kendo-ui-license activate`** validates a key and writes the evidence into the installed packages. In the source it replaces a placeholder inside the licensing package's own `dist/index*.js` and, if present, Vite's pre-bundled copies in `node_modules/.vite/deps/chunk-*.js`. So activation is **a change to `node_modules`**, not a file the app imports. It must be re-run after every fresh `npm ci` and whenever `node_modules/.vite` is rebuilt, and **on the machine that runs the production build**.
- **Where it looks for a key**, in order: the file named by `TELERIK_LICENSE_PATH`; the contents of `TELERIK_LICENSE` or `KENDO_UI_LICENSE`; then `telerik-license.txt` or `kendo-ui-license.txt` in the current directory, each parent directory, and `~/.telerik` (or `%APPDATA%\Telerik` on Windows).
- **Getting a key:** `kendo-ui-license get-key` opens a browser to telerik.com and saves a key file (default: the user's home directory). `kendo-ui-license info` prints the license status.
- **The package's own `postinstall`** runs `activate --ignore-no-license` (so a missing key does not fail the install). Note: npm 11 (installed here: 11.17.0) printed a warning that this postinstall is **not covered by `allowScripts`**. If install scripts are blocked, activation silently does not run. The plan should call `activate` explicitly from `predev` and `prebuild` instead of relying on `postinstall`.
- **Key handling:** the key file or the env var must never be committed. Today `.gitignore` would not protect `kendo-ui-license.txt` or `telerik-license.txt`. Reading the source, `activate` also sends usage evidence (package names and versions) to Telerik as telemetry. Confirm that with Telerik's licensing documentation before using it on a machine with restrictions. Also check `dist/` after an activated build to see exactly what ends up in a public bundle on GitHub Pages.

### What happens without a key

Read from `@progress/kendo-licensing` and `@progress/kendo-react-common` 16.3.0, **not observed at runtime**:

| Situation | What the source does |
|---|---|
| `npm install` with no key | `postinstall` prints `TKL201: No Telerik and Kendo UI License found...` and exits 0 (because of `--ignore-no-license`). The install succeeds. |
| **Free components** | **Nothing.** They never call the license check. Verified for: `Button`, `ButtonGroup`, `Chip`, `ChipList`, `SegmentedControl`, `Checkbox`, `RadioGroup`, `RadioButton`, `TextBox`, `TextArea`, `NumericTextBox`, `Switch`, `Card`, `BottomNavigation`, `Stepper`, `ProgressBar` and `Dialog`. The package READMEs label all of these free (SegmentedControl is not listed in the README; no license call in its code). |
| **Premium components** | A **watermark** is rendered over the component, and a console message is logged. The message map includes: TKL201 "Premium feature detected in {package} v{version}. Use Premium components without watermark. Start Free Trial..." with a **Start Free Trial** button linking to Telerik; TKL202 "No license found for {product} v{version}..." with **Buy Now**; TKL203 trial expired; TKL204 license expired for this version. |
| Which components are premium | Per the READMEs: `DropDownButton`, `SplitButton`, `SpeechToTextButton`, `ComboBox`, `DropDownTree`, `MultiColumnComboBox`, `MultiSelectTree`, `ColorPicker`, `ColorGradient`, `FlatColorPicker`, `RangeSlider`, `Signature`, `Splitter`, `TimeLine`, `ChunkProgressBar`. In code, the license check is also called by **`DropDownList`** and **`MultiSelect`**, which the README does not label. Treat both as premium until proven otherwise. `Toolbar` is labelled free in the README but its code calls the license check: verify before using it. |
| Other runtime UI | `kendo-react-common` also contains a **`TrialBadge`** (a colored status badge, used with trial licenses) and the `WatermarkOverlay` has an "obtrusive" mode and a **snooze store** (the overlay can apparently be dismissed for a period). I did not trace the exact conditions that show each, so treat "watermark only on premium components" as the verified part and the badge and snooze behavior as **unverified**. I found no site-wide banner for unlicensed *free* components. |

**Consequence for this project:** the planned component set above is free, so **a license key is not required to ship it**. The R3 branch imports `DropDownList`, which calls the license check, so R3 probably shows the watermark on its dropdowns without a key. We avoid it by design: no dropdowns (our `OptionList` replaces them). A 30-day trial key unlocks everything but expires (TKL203); do not use one for the R4 evaluation build.

---

## 5. Risks

| # | Risk | Evidence | Mitigation |
|---|---|---|---|
| 1 | **Bundle size** | Measured earlier in this project: the R3 build with Kendo was **784 kB CSS (107 kB gzip) and 247 kB JS (77.6 kB gzip)**; the current custom build is **13.7 kB CSS (3.5 kB gzip) and 301 kB JS (91.5 kB gzip)** with all features. The theme file is 792,171 bytes before gzip. | Measure in the spike. Cut the CSS with the Sass per-component includes (`scss/index.scss` + `@include kendo-button--styles()`), which requires adding `sass`. Our JS barely grows because we wrap 3 or 4 Kendo components, not the library. |
| 2 | **Focus behavior** | Kendo's focus ring is a faint 2px shadow, driven by `.k-focus` (220 selectors) with only 4 `:focus-visible` rules; `.k-button` sets `outline: none`. | One global rule (outline 3px, offset 2px) must beat `.k-focus` and the shadow, on `:focus-visible` and on the JS-managed focus class. Re-run `tests/keyboard.spec.ts`, which asserts a visible ring on every focused control, and axe. Add a forced-colors rule: the theme has none (verified). |
| 3 | **Mobile sizing and touch** | Largest Kendo button ≈ 42px; checkboxes 20px; default `--kendo-font-size` 14px, which makes iOS Safari zoom on input focus. | `--app-touch` min-height override on every wrapped control; set `--kendo-font-size: 1.0625rem`. Re-run `tests/a11y.spec.ts`: its target-size and gap checks are the acceptance test. |
| 4 | **Default colors fail DD-22** | primary `#ff6358` with white text 2.93:1; `subtle` 5.74:1; borders 1.20:1 and 1.45:1; success 2.73:1 and warning 1.64:1 as text. | All overridden in section 2. Axe with the 7:1 rule enabled stays in the suite. Derived colors (hover, subtle, on-subtle) must be re-measured after the override. |
| 5 | **Relative color syntax** | The 14.9.0 theme derives colors with `oklch(from ...)`. I did not verify the supported browser versions. | Check the browser support table for relative colors against our supported phones; if too new, set the derived tokens explicitly. |
| 6 | **Semantics change and test churn** | Kendo `SegmentedControl` and `ChipList` do not render radios and pressed buttons the way we do; `RadioGroup` uses native radios. About every Playwright locator is role-based (`getByRole('radio')`, `getByRole('button', {pressed})`). | Wrapping `Button` with explicit roles keeps every role and name. Class-based selectors in a few tests (`.crew-list .report-row`, `.walk-hazard`, `.ui-bottom`) will need updating. |
| 7 | **iPhone frame and `is-embedded` layout** | `html.is-embedded` sets `--island-top: 32px`, full height and a padded `.final-screen`. Kendo popups, dialogs and `BottomNavigation` (`fixed`) assume a document viewport; inside the iframe the viewport is the frame, which works, but R3's old `App.css` had to cap `.k-animation-container`, `.k-popup` and `.k-dialog-wrapper` at `100vw` to stop overflow. | We use no Kendo popups (no dropdowns, no dialogs). Keep the shell, bottom bar and nav layout ours, and check `tests/smoke.spec.ts` (frame, scenario links, base path) and `tests/responsive.spec.ts` at 1280px. |
| 8 | **Licensing slip** | `DropDownList` and `MultiSelect` call the license check. | Lint rule or import review: no `kendo-react-dropdowns` imports. Add a check to the spike. |
| 9 | **Activation fragility** | `activate` edits `node_modules`; npm 11 flagged the `postinstall` as not allowed to run. | Call `kendo-ui-license activate` from `predev` / `prebuild`; add key files to `.gitignore`. Only needed if a premium component is ever adopted. |
| 10 | **Theme choice** | Telerik recommends Meridian for new projects since v14. We pinned Default 14.9.0. | Compare both in the spike. The token set is the same. |
| 11 | **ARIA gaps in Kendo wrappers** | `ProgressBar` valuetext, `BottomNavigation` item semantics, `Button` `aria-disabled` pass-through, `SegmentedControl` with no initial value: all unverified. | Spike checks in section 6. |
| 12 | **Documentation gap** | The five pages do not document component sizes or licensing. | Everything above was taken from the package source; re-check against Telerik's component pages before the migration starts. |

---

## 6. Proposed order and spike checklist

**Before any component work (half a day):**

1. `npm ci` on this branch to install Kendo; confirm `npm ls @progress/kendo-theme-default` shows 14.9.0.
2. Add the draft override block (section 2) in a scratch file; render a Kendo `Button`, `TextBox`, `Checkbox` and `ProgressBar` and measure: height, border contrast, focus ring, text contrast. Run axe with the 7:1 rule.
3. Unverified items: `aria-disabled` pass-through on `Button`; `ProgressBar` `aria-valuetext`; `BottomNavigation` item ARIA and `itemFlow`; `SegmentedControl` with no value (only if we reconsider it).
4. Measure real bundle sizes with theme CSS only, and with Sass per-component includes.
5. Compare Default and Meridian with the same override block.

**Then, in this order, running the existing suites after each step:** tokens and focus layer, then `BottomActionBar`, `SegmentedAnswer`/`ChoiceList`/`OptionList`, `ToggleTile`, `TextField`/`TextArea`/`NumberField`, `StepHeader`, `SectionCard`, bottom navigation; the eight "keep" components get the Kendo tokens only.

**Acceptance for the whole migration:** `npm run build`, `npm run lint`, vitest, and all Playwright specs (accessibility at 7:1, target size and gaps, keyboard-only completion, responsive 320 to 1280px, presentation and base path, the six usability tasks) pass unchanged except for the class-based selectors noted in risk 6.


---

## 7. Migration status: what was built

The UI layer in `src/ui/components.tsx` now runs on Kendo components, in the order requested. Every public prop and export is unchanged. `src/form/`, `src/steps/` and `src/App.tsx` have no diff; the screens needed no change. Reasons for every component that stayed custom are in a comment on that component and in the table below.

### Order and test results

`npx vitest run` and `npx playwright test` were run after each group.

| Group | Components | vitest | Playwright | What had to be fixed |
|---|---|---|---|---|
| 1 | Buttons: `BottomActionBar`, `SectionCard`, the `QuestionCard` info button, the `PhotoPicker` Remove button | 68 / 68 | 61 / 61 | Found by eye, not by the tests: see finding 1 |
| 2 | `TextField`, `TextArea`, `NumberField` | 68 / 68 | 61 / 61 | Found by eye: findings 3 and 4 |
| 3 | `SegmentedAnswer` | 68 / 68 | 61 / 61 | none |
| 4 | `ToggleTile` | 68 / 68 | 61 / 61 | Found later by a new test: finding 2 |
| 5 | `OptionList`, `ChoiceList` | 68 / 68 | 61 / 61 | none |
| 6 | `StepHeader` (ProgressBar); Dialog and Notification assessed | 68 / 68 | 61 / 61 | none |
| After | Gallery rewrite, gallery tests, fixes from findings 1 to 6 | **73 / 73** | **65 / 65** | |

### Which components are Kendo and which stayed custom

| Component | Now | Built on | Why |
|---|---|---|---|
| `BottomActionBar` | **Kendo** | two Kendo `Button`s (`size="large"`, outline and primary) | Plan verdict confirmed by the spike. `aria-disabled`, never Kendo's `disabled` prop, so a blocked Continue stays focusable and explains itself. The bar container and the reason paragraph stay ours. |
| `SectionCard` | **Kendo** | Kendo `Button` | One large tappable card. Kendo's `Card` is not interactive. |
| `SegmentedAnswer` | **Kendo** (with our semantics) | Kendo `Button` with `role="radio"` | Kendo's `SegmentedControl` is `role="group"` with `aria-pressed`, has no gaps between segments (DD-05 needs 8px) and may not start unselected (DD-04, unverified). Our roving-tabindex hook stays, so keyboard and ARIA behavior are unchanged. |
| `ChoiceList`, `OptionList` | **Kendo** (with our semantics) | Kendo `Button` with `role="radio"` | Kendo's `RadioGroup` radio is 20px; we need a full-width 56px card with a description. Kendo's `disabled` is correct here: an unavailable choice should leave the tab order. |
| `ToggleTile` | **Kendo** | Kendo `Button`, `togglable` with controlled `selected` | Kendo's `ChipList` is a listbox of options (changes the announcement) and its chips are about 26px. |
| `TextField`, `TextArea` | **Kendo** | Kendo `TextBox`, `TextArea` | `TextBox` has no label prop, so the visible `<label for>` stays ours and the inner `<input>` gets the id (DD-22). Kendo's sizes top out near 42px, so `components.css` stretches the box to 56px (DD-05). |
| `NumberField` | **Kendo** | Kendo `TextBox` with the unit as `suffix` | Kendo's `NumericTextBox` parses, formats and commits on blur; our rule needs the raw typed string at every keystroke, such as `4.`. `inputMode="decimal"` gives the numeric keypad. |
| `ChipPicker` | **Kendo** (composition) | `ToggleTile` + `TextField` or `TextArea` | Follows its parts. |
| `StepHeader` | **Kendo** (the bar) | Kendo `ProgressBar` | `aria-valuetext` is not accepted as a prop, so it is set on the element through the ref; `tabIndex={-1}` removes the extra tab stop. The heading and text stay ours. |
| `StopWorkPanel`, `FlagBanner` | **Custom**, Kendo tokens | | No alert or banner component in the pinned packages. Kendo's `Notification` is another package and a popup; these must stay in the page as `role="alert"` and `role="status"` with an icon and words (DD-19). |
| `QuestionCard` | **Custom**, Kendo tokens (its info button is a Kendo `Button`) | | Kendo's `Card` is a plain styled div. This is a `<section>` with a label and a tested disclosure; `Card` would add nothing. |
| `StatusPill` | **Custom**, Kendo tokens | | Kendo's `Chip` is interactive; a status is static text. The static `Badge` is in `kendo-react-indicators`, which is not a dependency. |
| `Toast` | **Custom**, Kendo tokens | | Kendo's `Notification` is a separate package and a fixed-position, self-closing popup. This is an inline sticky confirmation in a live region the screen owns (DD-18). |
| `PhotoPicker` | **Custom** (native file input), Kendo tokens; its Remove button is a Kendo `Button` | | Kendo's `Upload` and `FileSelect` are in another package and add UI we do not need; `capture="environment"` needs the native input. |

**Result: 11 components on Kendo, 6 custom.** This is the plan's 11 wrap and 6 keep, unchanged. The seventeen are the plan's seventeen.

**Dialog and Notification.** No component in `src/ui/` is, or contains, a dialog or a notification, so there is nothing to put Kendo behind. The two confirm panels in the app (the observer's "Mark other sections" and the hazard "Remove") are inline `role="alertdialog"` blocks in `src/steps/`, which this work is not allowed to change. Kendo's `Dialog` is free and checked (no license call), but a modal would change the flow. `Notification` is not adopted (see `Toast`).

**Raw buttons in the screens.** There were 30 hand-written `<button className="ui-button">` elements in `src/App.tsx` and `src/steps/`. Section 8 replaces them with a shared `ActionButton` and `NavButton`, so no screen draws its own button any more.

### Kendo tokens

`src/ui/tokens.css` now overrides Kendo's tokens (section 2) and defines our `--ui-*` names as aliases of them (`--ui-blue` is `var(--kendo-color-primary)`, `--ui-touch` is `var(--kendo-spacing-14)`, and so on), so every custom component is styled from Kendo's token layer. Four hand-picked tints (`--ui-success-bg`, `--ui-warning-bg`, `--ui-danger-bg`, `--ui-neutral-bg`) stay as hex because each was verified at 7:1 with its text color; Kendo's derived `-subtle` tints differ slightly. Replacing them is a future, measured change.

### Things the plan and the spike did not predict

1. **Kendo's `Button` wraps its children in `<span class="k-button-text">`.** Every rule that styled a button's children (the section cards' grid, the tiles' flex row, the option cards' title and description) silently stopped applying. The tests did not notice; screenshots did (section cards ran their title, pill and detail together). Fixed by laying out the `k-button-text` span. It also needed `justify-content: stretch` on the cards, because Kendo's `justify-content: center` made the grid shrink-wrap.
2. **Kendo omits `aria-pressed="false"`.** It computes `aria-pressed` as `togglable ? state : (ariaPressed || undefined)`, so passing `ariaPressed={false}` renders no attribute: unselected tiles lost their toggle semantics. The Playwright suites did not notice, because `getByRole('button', { pressed: false })` also matches buttons with no `aria-pressed`. Fixed with `togglable` plus a controlled `selected`. A new gallery test counts `[aria-pressed=false]` directly.
3. **Kendo's input wrapper clips its overflow, so our outward focus ring was cut off** on every text field (only a sliver showed). The keyboard suite asserts a computed outline exists, so it passed. Fixed with an inset ring; a new test checks the ring's geometry is inside the box.
4. **A custom `suffix` is rendered bare**, with no `k-input-suffix` wrapper, so the planned CSS for it did not apply. The unit now has its own class.
5. **An existing wiring bug**: with an error and no helper text, `aria-describedby` pointed at an id that did not exist (`…-help`). The error paragraph now has its own id and the description lists only elements that exist.
6. **An existing layout flaw** that no screen had exposed: the `QuestionCard` info button touched the answers below it (0px, under DD-05's 8px). Found by auditing the gallery.
7. **Vite's dependency scan walks `spike.html`**, which imports packages the app does not install. The failed scan made Vite skip pre-bundling for the whole dev server. `optimizeDeps.entries` now limits it to `index.html`.

The lesson for the remaining volumes: role-and-name Playwright tests and computed-style checks cannot see attribute-level or visual regressions, so `src/ui/Gallery.test.tsx` and `tests/gallery.spec.ts` now guard them: every exported component appears in the gallery in every state; both axe (7:1) and the target-size audit run on the gallery; and the ARIA wiring on the Kendo-backed components is asserted attribute by attribute.

### What changed in the project

| | |
|---|---|
| Dependencies | `@progress/kendo-react-buttons`, `-inputs`, `-progressbars`, `-common` pinned at **16.3.0**, `@progress/kendo-theme-default` pinned at **14.9.0**, `sass` as a dev dependency. The spike's other packages (premium dropdowns, layout, dialogs, icons) were deliberately **not** added. |
| Styles | `src/ui/kendo.scss` includes only the `button`, `textbox`, `textarea` and `progressbar` styles; `src/ui/tokens.css` overrides Kendo's tokens; `src/ui/components.css` adapts the Kendo markup. |
| Config | `vite.config.ts`: `silenceDeprecations: ['if-function']` for the theme's Sass, and `optimizeDeps.entries`. `tsconfig.app.json`: `src/spike` excluded from the app's type-check. |
| Tests | `Gallery.test.tsx` (vitest), `tests/gallery.spec.ts` (4 Playwright tests); `tests/helpers.ts` gained an optional `skipRules` argument (used once, for `heading-order` on the gallery, where `StepHeader` renders its own `<h1>`). |
| Gallery | Rewritten: every component in every state (fixed, plus live examples). |

### Bundle, measured on the real app

Same method as `docs/KENDO-SPIKE-RESULTS.md` (gzip of each emitted file).

| | JS raw | JS gzip | CSS raw | CSS gzip |
|---|---|---|---|---|
| Before (custom components) | 301.2 kB | 90.8 kB | 13.7 kB | 3.5 kB |
| **After (Kendo, component-only styles)** | **331.6 kB** | **100.7 kB** | **158.6 kB** | **20.2 kB** |
| Change | +30.4 kB | **+9.9 kB** | +144.9 kB | **+16.7 kB** |

The CSS figure matches the spike's prediction (17.4 kB gzip for Kendo plus our 3.5 kB). With the full theme file it would have been about 108 kB gzip. The JS grew less than the spike's isolated 22 kB estimate because the app already contained code the Kendo wrappers replaced.

### Not done, and open

- **The spike page was deleted** in section 8 (`spike.html`, `src/spike/`). It needed packages the app does not install and no longer ran. `docs/KENDO-SPIKE-RESULTS.md` keeps its findings; the code stays in git history (commit `b0514b7`).
- **The theme choice (Default or Meridian) was not revisited.** Everything is overridden through tokens, so it stays cheap to compare.
- **Relative-color support in older browsers and WebKit is still untested** (spike item 4).
- **Kendo's derived `-subtle` tints** are not used; the four hand-picked tints remain.
- **Bottom navigation** was left as is (the spike recommends keeping it custom).


---

## 8. Screen by screen: what else became Kendo, and what stayed custom

Section 7 moved the components in `src/ui/`. This pass went through every screen (Sign-up, Home, Reports, Profile, steps 1 to 6, Update, Hazard record, Review, Submitted, the arc flash task) looking for hand-built UI that has a Kendo equivalent and for one-off colors, sizes and spacing. Copy, flow, logic and `src/form/` are unchanged; every `// @screen` annotation is where it was (`npm run docs:trace`: 26 screens, 23 decisions, nothing without a counterpart). The iPhone frame, `?showcase=0`, `?showcase=1` and `?scenario=` behave as before (the showcase and responsive Playwright suites cover them). `src/showcase/` is the device mockup, not app UI, and was not restyled.

### Hand-built UI that became Kendo

| Was | Now | Where |
|---|---|---|
| 25 raw `<button className="ui-button">` | `ActionButton` (Kendo `Button`, optional `primary`) | CrewPanel, FlagGroups, HazardRecord, ReportsList, ReportView, Review, WalkArea |
| 5 raw buttons in the shell (Start/Continue report, See all, Skip, Reset demo) | `ActionButton` | App.tsx |
| 3 raw navigation buttons | `NavButton` (Kendo `Button`, `aria-current="page"`) | App.tsx |
| the text-link buttons on Review ("Incomplete" list) | `ActionButton fillMode="link"` | Review.tsx |

Two new exports in `src/ui/components.tsx`, both in the gallery. `ActionButton` is what the plan's "shared Button" meant: one component, so every screen's Edit, Remove, Add and Update report keeps the same 56px target, focus ring and Kendo markup.

### Tokens instead of one-offs

- **Colors.** Every hex value outside `tokens.css` is gone from the app's CSS. The four hand-picked tints (`--ui-success-bg`, `--ui-warning-bg`, `--ui-danger-bg`, `--ui-neutral-bg`) now resolve to Kendo's derived `-subtle` colors, plus `--ui-info-bg`, `--ui-surface` and `--ui-divider`. Section 7 had kept the hex tints "until measured"; the axe 7:1 audit on every screen and on the gallery now passes with Kendo's tints, so they were replaced.
- **Type.** No pixel font sizes remain. Sizes use `--kendo-font-size` (and `-md`, `-lg`, `-xl`), weights use `--kendo-font-weight-*`, and two derived tokens carry our scale: `--ui-size-title` (1.5 x body, the 26px headings) and `--ui-size-lead` (1.0625 x body, the 18px labels).
- **Spacing and shape.** Padding, margin and gap use `--kendo-spacing-*`; radii use `--kendo-border-radius-*`; focus rings use `--ui-ring` and `--ui-ring-gap`; strokes use `--ui-rule` (2px; Kendo has no border-width token). The remaining literal lengths are the 720px reading width, the 900px and 359px breakpoints (media queries cannot read variables) and the 780px gallery width.
- **Rounding.** Where a value had no token it moved to the nearest one: 5px and 6px accents became 4px, 10px input padding became 12px, 9px radius 8px became 9px. The 56px targets are unchanged.

### Dead code removed

- `spike.html` and `src/spike/`, plus the `tsconfig.app.json` exclusion and the `optimizeDeps.entries` setting that only existed to keep the spike from breaking the build.
- The raw-button rules in `App.css` (`.final-primary` colors and height, `.final-nav button`) and the duplicated colors in `steps.css`, all replaced by Kendo's classes and tokens.
- Checked and kept: every other class in the four stylesheets is used, and every component in `src/ui/` is used by at least one screen (`ui-attention`, `ui-incomplete` and `ui-skipped` look unused but are built from the status name in `StatusPill`).

### Two things found on the way

1. **Kendo's flat Button forces its look with `!important`** (background, shadow and border), so the current-tab bar and the rail highlight in the navigation could not be drawn on it. `NavButton` uses the default fill instead. The Playwright suites did not notice; a screenshot of the desktop rail did.
2. **`.ui button { font: inherit }` outranks every single-class weight rule**, so buttons that ask for 600 or 700 (`.ui-button`, `.final-primary`) render at 400. It was already true before this pass and the audits depend on the current look, so it is left as it is, but it is the first thing to fix if buttons should look bolder.

### What remained custom, and why

| Hand-built | Closest Kendo | Why it stayed |
|---|---|---|
| ~~Cards (`.step-card`, `.final-card`, `.ui-question`, QuestionCard)~~ | `Card` | **Superseded by section 9**: every card is now the shared Kendo `Card`. |
| Tap-to-call link (`a.ui-button`) | none | Kendo's Button renders a `<button>`; a phone number must be a link (`tel:`). It shares the button's classes. |
| The two inline confirm panels (Observer "Mark them", hazard "Remove") | `Dialog` | Kendo's Dialog is a modal. These are inline `role="alertdialog"` blocks; a modal would change the flow, which is out of scope. They now use `ActionButton`. |
| Version timeline | `Timeline`, `ExpansionPanel` | Premium or layout packages; ours is an `<ol>` of disclosure buttons (now Kendo Buttons). |
| Review and Today's report detail lists (`<dl>`) | none | Static description lists. |
| Status pills, flag banners, stop-work panel, toast, photo picker | `Badge`, `Chip`, `Notification`, `Upload` | Unchanged from section 7: static or inline by design, or the equivalent is in a package not installed. |
| "Agree" tiles on Review and Update | `Checkbox`, `Switch` | Kendo's are 20px and a label click target; DD-05 needs a 56px target, so these stay `ToggleTile` (a Kendo Button). |
| The iPhone frame (`src/showcase/`) | none | A device mockup for usability tests, not app UI. |

### Checks

vitest 73/73, Playwright 65/65 (axe 7:1, 56px targets, keyboard, responsive, smoke, tasks, gallery), `tsc` and ESLint clean, `npm run build` clean. Bundle: JS 101.7 kB gzip (was 100.7), CSS 20.4 kB gzip (was 20.2). Screenshots of Sign-up, Home, step 2, the Walk overview, Review, Submitted and Update at 393px and Home at 1280px were reviewed; the navigation rail highlight was the one visual defect, fixed. Reports, Profile, step 1, a Walk category and the Hazard record were captured but not inspected by eye; the axe and target-size audits cover them.

---

## 9. Cards: one Kendo Card, static and tappable

Every hand-built card and bordered box is now one `Card` in `src/ui/components.tsx`, built on the free Kendo `Card` and `CardBody` from `@progress/kendo-react-layout` (added as an exact 16.3.0 dependency; its Card does not call the license check). Section 8 had kept cards custom because the package was not installed and the Card has no behavior; that decision is reversed because the card is now the one place the app's look is defined. The values, with their token names, are in `docs/CARD-STYLING.md`.

- **What the installed theme really defines:** a 1px border, radius `--kendo-border-radius-lg`, body padding `--kendo-spacing-4`, background `--kendo-color-surface-alt`, and **no shadow** (`$kendo-card-shadow: null`). The shadow now comes from configuring Kendo's own `$kendo-card-shadow` (`--kendo-elevation-2`) and `$kendo-card-border` in `kendo.scss`, so a stock Kendo Card and ours compute identical values; see `docs/CARD-STYLING.md`.
- **Static:** the Kendo card as found. **Tappable:** the same card whose only child is one Kendo `Button` that fills it: a real button with an accessible name, at least 56px high, with a chevron (or ▾/▴ for an expandable card), a 3:1 border and a focus ring drawn inside the card (the card clips its overflow).
- **Replaced:** Home cards, Today, emergency contact, Walk-the-area section cards, hazard cards and the hazard-record frame, Review sections, Reports rows, Profile, the Submitted summary, version timeline entries, the "Found something else?" and equipment-inspection rows, Add-person directory entries, the flag banner, the stop-work panel and the toast.
- **Removed CSS:** `.step-card`, `.final-card`, `.ui-question`, `.ui-section`, `.ui-panel`, `.ui-flag`/`.ui-stop`/`.ui-toast` styling, `.walk-hazard` and `.hazard-record` boxes, `.report-row`, `.timeline-row`, `.crew-pick`, `.walk-link` and `.review-unsafe`/`.review-incomplete` backgrounds, and every 2px card border.
- **State is never shadow alone:** tones (`warning`, `danger`, `success`, `info`) tint the card and mark its start edge, and every flag, stop-work panel, status and toast keeps its icon and words.
