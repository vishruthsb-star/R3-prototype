# Kendo migration results: accessibility, layout and bundle

Checks run against the migrated UI (branch `kendo-design-system`, after the K3 screen sweep), compared with the build before the migration (`a6bbe98`, the last commit before any Kendo work).

**Result: every check passes. No failure needed a fix, and no threshold was loosened.** That is a result to be a little suspicious of, so each new check was shown to fail first: with the border color lightened and the focus outline removed, the contrast test named the weak controls (1.46:1) and the focus test failed. Both changes were reverted.

Playwright: **177 passed** (was 65). vitest 73/73, `tsc`, ESLint and `npm run build` clean.

## 1. axe, and screenshots at 320, 360, 393, 430 and 1280 px

| Check | Where | Result |
|---|---|---|
| axe, WCAG 2.0/2.1/2.2 A and AA, best practice, plus the stricter **7:1 text contrast** rule (`color-contrast-enhanced`) | the 13 main screens at all 5 widths (`tests/targets.spec.ts`, 65 runs); the existing screen-by-screen walk (`tests/a11y.spec.ts`); the component gallery | 0 violations |
| No horizontal overflow: page `scrollWidth`, every scroll area, and any element that sticks out of the viewport | the same 13 screens at all 5 widths (`tests/responsive.spec.ts`, 65 runs) | none |

The 13 screens: Sign-up, Home, Profile, Step 1, Step 2 (crew), Step 4 (PPE), Walk overview, Walk category, Hazard record, Review, Today's report, Update menu, Reports. The earlier responsive test covered 7 of them; Sign-up, Profile, Step 1, Step 4, Today's report and Update were added, and the list now lives in `tests/screens.ts` so every check walks the same screens.

### Screenshots

130 images, 13 screens x 5 widths x before and after:

- `test-results/screens/before/<screen>-<width>.png`: the pre-migration build (`a6bbe98`), photographed with the same spec (`SHOT_DIR` points the spec at another folder).
- `test-results/screens/after/<screen>-<width>.png`: the migrated UI.

`test-results/` is git-ignored, so these files exist only in this working copy. Re-create them with `npx playwright test tests/responsive.spec.ts` (after) and the same command from a checkout of `a6bbe98` with `SHOT_DIR=test-results/screens/before` (before).

Looked at side by side (hazard record at 320px, Home at 393 and 1280, Review, Walk overview, Update, Sign-up), the layouts match. The visible differences are small:

- the Hazard record's outer border is 4px (was 3px), because it now uses a spacing token;
- the page headings are about 0.5px smaller (1.5 x body size instead of 26px), so a title can wrap one word differently;
- the buttons in the bottom action bar are bold (Kendo's `.k-button` class beats the old `font: inherit` reset there; other buttons are unchanged);
- the warning panels (for example on Today's report) use Kendo's derived tint, a little warmer than the old hand-picked one.

## 2. Targets of at least 56px (navigation 64px) and gaps of at least 8px

`tests/targets.spec.ts` measures every visible `button`, `a[href]`, `input`, `textarea`, `summary`, `[role=radio]`, `[role=button]` and focusable `[tabindex]` on each of the 13 screens at each of the 5 widths (65 measurements, 885 controls), and fails on any shorter, narrower or closer than the floor. Controls in the bottom bar, the navigation and the scrolling content are compared within their own region, as the layout separates the regions.

| Smallest found, over all 65 runs | Floor | Measured |
|---|---|---|
| Target width | 56px | 72.3px |
| Target height, outside the navigation | 56px | **56px** (inputs, buttons and cards sit exactly on the floor) |
| Navigation button height | 64px | **64px** |
| Gap between neighbouring controls | 8px | **8px** |

The per-screen numbers are written to `test-results/targets/<screen>-<width>.json` on each run.

## 3. States, contrast, focus rings, keyboard

`tests/states.spec.ts` (17 tests) and the existing suites:

| Requirement | How it is checked | Result |
|---|---|---|
| A selected answer is not colour only | the selected radio's text contains a check mark and the unselected ones do not; a pressed tile shows a check, an unpressed one a circle | pass |
| Statuses and flags are not colour only | every status pill has an icon and words; every flag group, flag banner and stop-work panel has an icon and a heading in words | pass |
| Blocked, error and unavailable states say why | a blocked Continue is `aria-disabled` and its reason is visible text; the field error is words plus `aria-invalid`; the unavailable choice says "No open hazards to resolve" | pass |
| The current tab is not colour only | `aria-current="page"`, a bar (box-shadow) and a bolder weight than the other tabs, on the bottom bar and on the desktop rail | pass |
| Text contrast | axe at 7:1 (stricter than the 4.5:1 minimum, and applied to all text, not only body text) on all 13 screens at 5 widths | pass |
| Control and border contrast | for each bounded control (Kendo buttons, text boxes, the file input) the border, inset ring or fill against the background behind it is at least **3:1** (WCAG 1.4.11), colors resolved by the browser | pass on 13 screens |
| Focus rings visible | Tab through up to 45 stops on each of the 13 screens: a solid outline at least 2px thick (ours is 3px), at least 3:1 against what is behind it | pass |
| Focus rings not clipped | the ring's outer edge stays inside every ancestor that clips (the Kendo input wrappers clip; their ring is drawn inset). Vertical clipping by scroll areas is not counted, since scrolling a control to the edge of a scroll area is normal | pass |
| Keyboard-only completion of the morning report | the existing `keyboard.spec.ts` presses Tab, Enter and arrows only (no clicks) through steps 1 to 6, submit, an update and Reports, and records any stop without a visible ring | pass |

## 4. Bundle size against the pre-migration build

Both builds with `vite build`, sizes as Vite reports them (the plan and spike documents used a separate gzip measurement, so their gzip numbers differ by about 1 kB).

| | Before (`a6bbe98`) | After (migrated) | Change |
|---|---|---|---|
| JS, raw | 301.21 kB | 331.29 kB | **+30.08 kB** |
| JS, gzip | 91.70 kB | 101.74 kB | **+10.04 kB** |
| CSS, raw | 13.73 kB | 163.14 kB | **+149.41 kB** |
| CSS, gzip | 3.52 kB | 20.37 kB | **+16.85 kB** |
| **JS + CSS, gzip** | **95.22 kB** | **122.11 kB** | **+26.89 kB (+28%)** |

The CSS growth is Kendo's component styles (button, textbox, textarea and progress bar only; the full theme would be about 108 kB gzip). The JS growth is the four Kendo React packages the UI imports.

## Not covered

- Chrome only (the installed Chrome). Safari/WebKit and older browsers are untested; the Kendo tokens use relative colors (`oklch(from ...)`), which older engines do not support, so this remains the largest open risk (plan section 5).
- Automated checks do not replace a screen-reader pass (VoiceOver, TalkBack) or a test with a real keyboard-only user. The ARIA wiring is asserted, not heard.
- Contrast of the focus ring is measured against the nearest opaque ancestor background, not against pixels, so a ring over an image would not be caught (the app has none, apart from a photo preview that is not focusable).
- The 3:1 control check skips disabled controls (exempt in WCAG) and text-only buttons (the Review links and navigation tabs), whose text is held to 7:1 by axe.
- The `.ui button { font: inherit }` rule still makes most buttons render at normal weight instead of the 600 their CSS asks for (see section 8 of `KENDO-MIGRATION-PLAN.md`). It is unchanged by the migration.
