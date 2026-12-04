# Kendo spike results

Tests the items `docs/KENDO-MIGRATION-PLAN.md` marks **unverified**, plus a bundle measurement. **Nothing was committed. No tracked file was changed.** The only new files in the repo are the throwaway spike (`spike.html`, `src/spike/KendoSpike.tsx`, `src/spike/PremiumControls.tsx`) and this document.

## Summary

| # | Item | Result |
|---|---|---|
| 1 | Kendo `Button` with `aria-disabled` as our blocked Continue | **PASS.** Focusable, blocks click/Enter/Space, announces its reason, focus moves to the alert. Kendo's own `disabled` prop **fails** the same test and must not be used. |
| 2 | `ProgressBar` exposing `aria-valuetext` ("Step 5 of 6") | **PASS with a workaround.** Passing it as a prop **fails** (silently dropped). Setting it on the element through the component's `ref` works and survives re-renders. |
| 3 | `BottomNavigation` roles, `aria-current`, 64px fit | **Roles: reported (not what we use today). Fit: FAIL as shipped, PASS with our CSS. Focus ring: FAIL as shipped.** |
| 4 | Relative-color tokens in the Default theme | **PASS in Chrome 158 and Chromium 159** (pixel-exact). **WebKit: NOT TESTED** (not installed). |
| 5 | Free components: no watermark, banner or trial badge | **PASS.** Zero overlays, banners or console messages across 15 free components on both browsers and both licensing versions. Exact license-checking list below. |
| B | Bundle sizes; component-only styles | **Component-only styles cut CSS gzip from 104.5 kB to 17.4 kB (−83%) and render identically.** |

## Corrections to the plan found by the spike

1. **`npm ci` does not install Kendo on this branch.** The branch is now cut from `final-prototype`, whose `package.json` and lockfile contain no Kendo. The plan assumed the old R3 lockfile. I installed Kendo with `npm install --no-save` at the pinned versions (`package.json` and `package-lock.json` untouched). A later `npm ci` removes it again.
2. **`DropDownList` and `MultiSelect` are not premium for basic use.** They pass a `features` list to the license check; only specific premium features count. The plan said to treat both as premium until proven. They showed no overlay.
3. **`Toolbar` does not call the license check itself.** It watermarks only when its children include a premium component. The plan said its code calls the check.
4. **`TreeView` is also premium** (it was not in the plan's list; its package is a dependency of the installed set).
5. **The watermark does not appear on page load.** For `ComboBox`, the overlay and a fixed "Get started with KendoReact" notice appeared only when the dropdown popup opened.
6. **`BottomNavigation` renders `role="link"` items with `aria-current="true"/"false"`**, and has **no focus ring** on keyboard focus.

## Environment

| | |
|---|---|
| OS, viewport | Windows 11; 393 × 852 for every test |
| Browsers | System Chrome **158.0.8127.89** (`channel: 'chrome'`) and Playwright's Chromium **159.0.8154.6**. **WebKit is not installed** (only `chromium-1243/1255`, headless shells and ffmpeg are in `ms-playwright`), so it was not tested and was not downloaded. |
| Kendo | `kendo-react-{buttons,inputs,layout,progressbars,dropdowns,dialogs,common}` **16.3.0**, `kendo-svg-icons` 5.5.0, `kendo-theme-default` **14.9.0** (as pinned in the old lockfile). `sass` installed for the bundle test. |
| Licensing | `@progress/kendo-licensing` tested at **both 1.13.0 (the plan's pin) and 1.13.1** (what npm resolves unpinned). Behavior was identical. No key is configured; the package's `postinstall` did not run (npm's `allow-scripts` blocked it), so nothing was activated. |
| App | React 19.3.1, Vite 8.3.7 dev server for the spike |
| How | A harness outside the repo drove both browsers with Playwright's API and the DevTools accessibility tree (see "Reproducing"). Four runs: {Chrome, Chromium} × {licensing 1.13.0, 1.13.1}. All four agree on every result below unless stated. |

**A gotcha that cost one invalid run:** a second `npm install --no-save <one package>` **prunes every other `--no-save` package** (Kendo and `sass` disappeared; only the named package stayed). The dev server kept working from Vite's pre-bundled cache, so the run looked fine and was not valid. I discarded it, reinstalled everything in one command, deleted `node_modules/.vite` and restarted Vite with `--force` before the numbers below.

---

## 1. Blocked Continue on a Kendo `Button`: PASS

The spike renders `<Button themeColor="primary" size="large" aria-disabled aria-describedby={reason} onClick={...}>` next to a reason paragraph, using the same logic as our `BottomActionBar`: when blocked, a press records the attempt, does nothing else, and moves focus to the reason, which becomes `role="alert"`. A control button uses Kendo's own `disabled` prop.

| Check | Result |
|---|---|
| Markup | `<button class="k-button k-button-lg k-button-primary" aria-disabled="true" aria-describedby="…">`. **No `disabled` attribute**, no `aria-pressed`. |
| Reaches focus by keyboard | **Yes, with 1 Tab.** |
| Enter while blocked | `next=0`, blocked presses = 1, focus moved to the reason paragraph, which now has `role="alert"` |
| Space while blocked | `next=0`, blocked presses = 2 |
| Real mouse tap while blocked | `next=0`, blocked presses = 3, exactly one `alert` in the page, focus on it |
| After unblocking | The next click calls `onNext` (`next=1`); `aria-disabled` removed; reason cleared |
| Accessibility tree (Chrome DevTools) | `button`, name **"Continue"**, **description "Still needed: Site, Project and 2 more."** (from `aria-describedby`), properties `disabled=true, focusable=true`. Playwright's aria snapshot shows `button "Continue" [disabled]`, and `alert: "Still needed: …"` after the press. |
| Control: Kendo's `disabled` prop | Renders `disabled` plus class `k-disabled`. **Tab never reaches it** (not in the tab order) and a forced click does nothing. It cannot explain itself. |

**Findings that affect the migration**
- Kendo's `Button` forwards unknown props to the `<button>` (`aria-disabled`, `aria-describedby`), which is what makes this work.
- **Kendo's theme has no `[aria-disabled]` styling at all** (0 selectors in `dist/all.css`). Its disabled look is the class `k-disabled` (with `--kendo-disabled-opacity: .6`), which only the `disabled` prop sets. We must keep our own `[aria-disabled=true] { opacity: .55 }` rule. (Adding `k-disabled` by hand as a class was not tested; the theme may also change pointer behavior for it.)
- Focus ring: our `outline: 3px solid` wins over Kendo's (Kendo's own focus shadow measured `oklab(… / 0.10) 0 0 0 0.68px`, nearly invisible).
- Heights, theme only (confirms the plan): `medium` **29.98px**, `large` **42px**, `TextBox` **30px**. With our `min-height: 56px` the Button is **56px**.
- Playwright's own `click()` refuses an `aria-disabled` target ("element is not enabled"). Tests need `{ force: true }` or a coordinate click, as the existing specs already do.

---

## 2. `ProgressBar` and `aria-valuetext`: PASS with a workaround

| Variant | Result |
|---|---|
| A. `aria-valuetext` passed as a prop | **FAIL.** Not rendered (`aria-valuetext` is `null`). The component does not forward unknown props to its element. |
| B. Set on the element after mount (through the component `ref`'s `element`) | **PASS.** `aria-valuetext="Step 5 of 6"`. After a re-render with `value=6`, the effect updated it to `"Step 6 of 6"` with `aria-valuenow="6"`, so it survives re-rendering. |
| C. `label` render prop | Visible text, but **rendered twice** in the DOM ("Step 5 of 6" appears two times in `innerText`) and no `aria-valuetext`. |
| `ariaLabel` prop | Works: `aria-label="Report progress"`. Default is `"progress"`. |
| Roles | `role="progressbar"`, `aria-valuenow/min/max` correct. Default `aria-valuemin` is 0; passing `min={1}` matches our current 1 to 6. |
| **Extra tab stop** | **`tabindex="0"` by default**, so the bar is a keyboard tab stop. Our current markup has none. `tabIndex={-1}` fixes it (verified: `-1`). |

Conclusion: usable for `StepHeader` only with a small effect that sets `aria-valuetext` on `ref.element` and `tabIndex={-1}`. Plain-markup progress (variant D) would be simpler and fully ours.

---

## 3. `BottomNavigation`

**Markup rendered (all four runs):**

```html
<nav class="k-bottom-nav k-pos-sticky k-bottom-nav-item-flow-vertical k-bottom-nav-border" aria-label="Bottom navigation">
  <span class="k-bottom-nav-item k-selected" role="link" tabindex="0" aria-current="true">…Home</span>
  <span class="k-bottom-nav-item" role="link" tabindex="0" aria-current="false">…Reports</span>
  <span class="k-bottom-nav-item" role="link" tabindex="0" aria-current="false">…Profile</span>
</nav>
```

| Check | Result |
|---|---|
| Landmark | `<nav aria-label="Bottom navigation">` (good; our label is "Primary navigation") |
| Item role | **`role="link"` on a `<span>`**, not a `button`. Our nav items are buttons and the Playwright suites locate them with `getByRole('button', { name: 'Home' })`; every one of those would change to `link`. |
| `aria-current` | `"true"` on the selected item and the string **`"false"`** on the others. Our shell uses `aria-current="page"`. |
| Tab order | **Each item is its own tab stop** (`tabindex="0"`), not a roving tabindex. |
| Keyboard activation | **Enter and Space select** the focused item (`aria-current` follows). Click selects. **Arrow keys, Home and End do nothing.** |
| **Focus ring** | **FAIL.** On keyboard focus (`:focus-visible` matches) the item has `outline: none` and `box-shadow: none`. No visible focus indicator at all. Must be supplied by us (DD-22). |
| `positionMode` | Only `'sticky'` or `'fixed'` exist (no static). Default class `k-pos-sticky`. |

**Does it fit 64px? Not as shipped. Yes with CSS.**

| | Item height | Gap between items | Nav height | Item width |
|---|---|---|---|---|
| As shipped | **48px** | **4px** | 57px | 101 / 111 / 103px |
| With `padding: 0 8px; gap: 8px; width: 100%` and `.k-bottom-nav-item { min-height: 64px; flex: 1 1 0 }` | **64px** | **8px** | **65px** (66px with a 2px top rule) | 100 / 100 / 100px |

So DD-05's 64px nav and 8px gaps are reachable with a few lines of CSS, but the role, `aria-current` value, tab order and missing focus ring differ from our tested behavior. The plan's recommendation (treat as a spike item; keep ours if it cannot do the desktop rail) stands. It now has concrete reasons to keep ours: the role (`link` vs `button`), the `aria-current` value, the tab order and the missing focus ring each differ from what our accessibility and keyboard tests currently assert.

---

## 4. Relative-color tokens: PASS (Chromium family); WebKit not tested

The Default theme 14.9.0 derives hover, active, subtle and on-primary colors with `oklch(from var(--kendo-color-primary) …)`. The spike paints each derived token into a probe element and compares the **rendered pixels** (read back through a canvas) with the values predicted by the plan's formulas.

| | Chrome 158 | Chromium 159 |
|---|---|---|
| `CSS.supports('color', 'oklch(from red l c h)')` | true | true |
| `oklch()` / `color-mix()` supported | true / true | true / true |
| Default theme, `primary` / `hover` / `active` / `subtle` | `rgb(255,99,88)` / `rgb(234,90,80)` / `rgb(212,83,73)` / `rgb(255,236,233)`: **max channel error 0 on all four** | identical |
| With our override (`--kendo-color-primary: #005a9c`) | `rgb(0,90,156)` / `rgb(0,78,136)` / `rgb(3,66,115)` / `rgb(234,242,251)`: **max channel error 0** | identical |
| Solid primary `Button` | background `rgb(255,99,88)` with white text; with override `rgb(0,90,156)` with white text | identical |
| Console errors | 0 | 0 |

These match the plan's table (`#004e88` hover, `#034273` active, white on-primary). The derivation recomputes correctly when only `--kendo-color-primary` is overridden.

**Not tested:** WebKit (not installed; `npx playwright install webkit` would add it), Firefox, and **any browser without relative-color support**. If a supported-phone list includes older iOS or Android WebViews, run this probe there before committing. The spike page is the test: it reports `CSS.supports(…)` and the painted colors.

---

## 5. Free components only: PASS. Exactly what triggers the license check

**Spike page, free components, no license key:** `Button` (medium, large), `ButtonGroup`, `ChipList`, `SegmentedControl`, `Checkbox`, `RadioGroup`, `Switch`, `TextBox`, `TextArea`, `NumericTextBox`, `Card`, `Stepper`, `ProgressBar`, `BottomNavigation`, plus an opened `Dialog`.

| Probe | Result (4 runs) |
|---|---|
| `[data-kendo-watermark]` overlays | **0** |
| Fixed-position elements | only the `Dialog` and its `k-overlay`, which are the dialog itself |
| Page text for "Premium feature", "license key", "Start Free Trial", "trial", "TKL…" | **none** |
| Links to telerik.com / prgress.co | none |
| Console messages mentioning licensing, premium, TKL or Kendo | **0** (total console errors: 0) |
| Trial badge | **not observed.** A `TrialBadge` component exists in `kendo-react-common`. I did not trace when it renders and had no trial key to try, so whether a trial key adds a badge is **untested**. It is irrelevant to the no-key case tested here. |

**Components that call the license check** (read from the installed 16.3.0 sources, then exercised where marked):

| Package | Component | What it passes | Observed when rendered without a key |
|---|---|---|---|
| `dropdowns` | **`ComboBox`** | `{component:"ComboBox"}`, no `features` (**always premium**) | Console: `[ERROR] No Telerik and Kendo UI License found` (TKL201) and `[WARN] License check was triggered by … ComboBox: all`. **Opening the popup showed one `[data-kendo-watermark]` overlay plus a fixed top notice: "Get started with KendoReact. You need a license key… Start a free trial".** Nothing visible before the popup opened. |
| `dropdowns` | `DropDownList` | `{component, features}` | **Free in basic use.** Popup opened: no overlay, no notice, no console message. Only the listed premium features count. |
| `dropdowns` | `MultiSelect` | `{component, features}` | **Free in basic use.** Same observation. |
| `dropdowns` | `DropDownTree`, `MultiSelectTree` | `{component}` | Not rendered (source only) |
| `buttons` | `DropDownButton`, `SplitButton`, `SpeechToTextButton`, `FloatingToolbar` | `{component}` | Not rendered (source only) |
| `buttons` | `Toolbar` | uses a "paid children" hook, not its own check | Watermarks only if a child is premium. Not rendered |
| `inputs` | `ColorGradient`, `ColorPicker`, `FlatColorPicker`, `RangeSlider`, `Signature` | `{component}` | Not rendered (source only) |
| `layout` | `Splitter`, `Timeline` | `{component}` | Not rendered (source only) |
| `progressbars` | `ChunkProgressBar` | `{component}` | Not rendered (source only) |
| `treeview` | `TreeView` | `{component}` | Not rendered (source only) |

**No other component in `buttons`, `inputs`, `layout`, `progressbars`, `dialogs`, `dropdowns` (apart from the ones above), `popup`, `labels`, `intl` or `animation` calls the check.** That scan covers every component file in the installed packages.

Other license facts established:
- **Importing is free; rendering triggers.** A page that imports `ComboBox`, `DropDownList` and `MultiSelect` (module evaluated) but renders none of them produced **0 license console messages and 0 overlays**.
- The console warning is batched and printed about 1 second after the first premium render.
- Licensing 1.13.0 and 1.13.1 behaved identically.
- The validator exempts hostnames `telerik.com`, `progress.com`, `stackblitz.io`, `csb.app` and `webcontainer.io`. `localhost` is not exempt, which is why the overlay appeared in the test.

---

## Bundle measurement

Production build of the app (`npm run build`, spike excluded; `spike.html` is not a Vite input and nothing imports `src/spike`). The `dist/` has no reference to Kendo or the spike, and its JS file hash is unchanged from before the spike existed.

All rows use the same method: gzip of each emitted `.js` and `.css` file (Node default level). Vite's own report says 91.70 kB for the app JS (a slightly different gzip level).

| Build | JS raw | JS gzip | CSS raw | CSS gzip |
|---|---|---|---|---|
| **App, production, spike excluded** (no Kendo) | 301.2 kB | **90.8 kB** | 13.7 kB | **3.5 kB** |
| React-only baseline (one `<div>`) | 219.5 kB | 67.8 kB | none | none |
| 5 Kendo components we'd wrap (`Button`, `TextBox`, `TextArea`, `ProgressBar`, `BottomNavigation`) + **full theme** `dist/all.css` | 285.1 kB | 89.9 kB | **769.7 kB** | **104.5 kB** |
| Same 5 components + **component-only styles** (Sass, only the five `kendo-*--styles()` mixins) | 285.1 kB | 89.9 kB | **150.1 kB** | **17.4 kB** |
| Whole spike page, full theme (adds `Stepper`, `Dialog`, `SegmentedControl`, chips, etc.), main chunk | 369.3 kB | 113.2 kB | 769.7 kB | 104.5 kB |
| …its lazy premium-dropdown chunk (loaded only with `?premium=`) | 231.5 kB | 66.7 kB | | |

**Reading the table**
- **The Kendo JS for the five planned components costs about 22 kB gzip** (89.9 − 67.8; 65.6 kB raw). The theme CSS is the large part.
- **Component-only styles cut CSS gzip by 83% (104.5 → 17.4 kB) and raw by 81% (769.7 → 150.1 kB).** Rules fell from 5,943 to 1,002.
- **They render identically.** I served both builds and compared the browser's computed styles for the Button, TextBox, TextArea, ProgressBar, BottomNavigation and its item, plus five root tokens: **all 8 groups identical.** Each component mixin pulls in its own dependencies (core tokens, icons, badge) automatically.
- Cost to get there: add `sass` to the toolchain. The current `sass` printed many **"The Sass if() syntax is deprecated" warnings** from the theme's SCSS; the build still passes.
- Projection, not a measurement of a migrated app: our own CSS (3.5 kB gzip) plus component-only Kendo styles (17.4 kB gzip) is about **21 kB gzip**, against about **108 kB gzip** (3.5 + 104.5) with the full theme. Our own CSS would shrink as wrapped components drop their custom rules, so the real figure should be lower.

---

## What this means for the plan

| Plan item | Status after the spike |
|---|---|
| `BottomActionBar`: wrap Kendo `Button`, use `aria-disabled` | **Confirmed.** Never use the `disabled` prop. Keep our own `[aria-disabled]` styling. |
| `StepHeader`: wrap `ProgressBar` | **Feasible with a ref effect and `tabIndex={-1}`.** A plain element is simpler. |
| Bottom navigation: Kendo `BottomNavigation` | **Recommend keeping ours.** Different role, `aria-current` value, tab order, no focus ring, and 48px/4px as shipped. |
| Theme overrides via CSS variables | **Confirmed**, pixel-exact in Chromium. WebKit and older browsers untested. |
| Licensing: free set needs no key | **Confirmed** for everything in the plan. Avoid `ComboBox` (always premium) and any component in the table above. |
| Bundle | Use **component-only SCSS** (−83% CSS gzip, identical rendering) rather than the full `all.css`. |

---

## Reproducing

| What | Where |
|---|---|
| The spike | `spike.html` + `src/spike/KendoSpike.tsx` (+ `PremiumControls.tsx`, lazy). Open `/R3-prototype/spike.html?kendo-spike=1`; add `&override=1` for our color overrides, `&premium=1` for the licensing positive control, `&premium=import` for import-only, `&dialog=1` to open the dialog. It has its own HTML entry (not a hook in `main.tsx`), so no app file changed and it is excluded from production builds automatically. |
| Harness, raw results, bundle builds | Scripts and JSON are in the session scratch folder, **not in the repo** (as instructed): `…\scratchpad\spike\run.cjs` (+ `results-{chrome,chromium}-lic{1.13.0,1.13.1}.json`) and `…\scratchpad\bundle\` (`measure.cjs`, `fidelity.cjs`, `e0`–`e2`). Say if you want any of them kept in the repo. |
| Kendo install | `npm ci`, then one command: `npm install --no-save @progress/kendo-react-buttons@16.3.0 … @progress/kendo-theme-default@14.9.0 @progress/kendo-licensing@1.13.0 sass` (all in a single call, or earlier ones are pruned). |

## State left behind

- Uncommitted new files: `spike.html`, `src/spike/` (2 files), `docs/KENDO-SPIKE-RESULTS.md`. No tracked file modified; `package.json` and `package-lock.json` are unchanged.
- `node_modules` currently contains the `--no-save` Kendo packages, `sass` and licensing **1.13.0**. A later `npm ci` removes them.
- **`npm run build` needs Kendo installed while `src/spike/` exists**, because `tsc -b` type-checks the spike. (`npm run lint` does not: it passed with the spike present.) Delete the spike, or install Kendo, before building on a clean checkout. With Kendo installed, the build passes and its output is unchanged.
- Dev server stopped; the scratch junction to `node_modules` was removed with `rmdir` (link only).
