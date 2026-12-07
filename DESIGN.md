---
name: Crowkeet AI
description: Reference-derived Windows desktop assistant with Gemini API-key access.
colors:
  app-ground: "light-dark(#fafafa, #09090b)"
  app-surface: "light-dark(#ffffff, #111113)"
  app-raised: "light-dark(#f4f4f5, #18181b)"
  app-ink: "light-dark(#18181b, #e4e4e7)"
  app-muted: "light-dark(#66666f, #a1a1aa)"
  app-line: "light-dark(#e4e4e7, #303035)"
  app-accent: "light-dark(#166534, #a3e635)"
  app-accent-ink: "light-dark(#ffffff, #14210a)"
  app-tint: "light-dark(#edf7e5, #202d13)"
  app-danger: "light-dark(#b91c1c, #fca5a5)"
  app-danger-tint: "light-dark(#fef2f2, #321819)"
  app-warning: "light-dark(#854d0e, #fde68a)"
  app-warning-tint: "light-dark(#fefce8, #30270e)"
  app-focus: "light-dark(#166534, #bef264)"
  app-selection: "light-dark(#dcf3c5, #365314)"
  app-shadow: "light-dark(#00000014, #00000055)"
  app-clear: "light-dark(#ffffff00, #09090b00)"
  library-surface: "light-dark(#ffffff, #18181b)"
  library-text-primary: "light-dark(#000000, #ffffff)"
  library-text-secondary: "light-dark(#474747, #9e9e9e)"
  library-control-border: "light-dark(#848484, #777777)"
  library-accent-muted: "light-dark(#d4d4d4, #474747)"
  library-neutral: "light-dark(#0000000F, #ffffff1A)"
  library-overlay-hover: "light-dark(#0000000D, #ffffff0D)"
  library-overlay-pressed: "light-dark(#0000001A, #ffffff1A)"
  library-error-muted: "light-dark(#ffc4be, #ff98903D)"
  library-error-ink: "light-dark(#76000c, #ffaea7)"
typography:
  headline:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.3913
    letterSpacing: "-0.025em"
  headline-connection:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "1.65rem"
    fontWeight: 600
    lineHeight: 1.3913
    letterSpacing: "-0.025em"
  title:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "1.1rem"
    fontWeight: 600
    lineHeight: 1.3913
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  body-small:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.82rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.6
  supporting:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5385
  answer-fallback:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.94rem"
    lineHeight: 1.75
  transcript-fallback:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "0.92rem"
    lineHeight: 1.7
  code:
    fontFamily: "Consolas, monospace"
    fontSize: "0.88em"
  brand:
    fontFamily: '"Segoe UI", system-ui, sans-serif'
    fontSize: "1.15rem"
    fontWeight: 750
    letterSpacing: "-0.04em"
rounded:
  inner: "6px"
  element: "12px"
  app: "0.7rem"
  connection: "1.1rem"
  keycap: "0.3rem"
  inline-code: "0.2rem"
spacing:
  "0": "0rem"
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
  "6": "1.5rem"
  "8": "2rem"
  "10": "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.app-accent}"
    textColor: "{colors.app-accent-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
    padding: "0.5rem 0.75rem"
    height: "max(28px, 1lh)"
  button-secondary:
    backgroundColor: "{colors.library-neutral}"
    textColor: "{colors.library-text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
    padding: "0.5rem 0.75rem"
    height: "max(28px, 1lh)"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.library-text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
    padding: "0.5rem 0.75rem"
    height: "max(28px, 1lh)"
  button-destructive:
    backgroundColor: "{colors.library-error-muted}"
    textColor: "{colors.library-error-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
    padding: "0.5rem 0.75rem"
    height: "max(28px, 1lh)"
  choice-selected:
    backgroundColor: "{colors.app-tint}"
    textColor: "{colors.app-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
    padding: "0.5rem 0.75rem"
    height: "max(28px, 1lh)"
  nav-current:
    backgroundColor: "{colors.app-raised}"
    textColor: "{colors.app-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.element}"
  input-default:
    backgroundColor: "{colors.library-surface}"
    textColor: "{colors.library-text-primary}"
    rounded: "{rounded.element}"
    padding: "0.25rem 0.5rem"
    height: "max(32px, calc(0.9375rem * 1.6 + 2px))"
  connection-panel:
    backgroundColor: "{colors.app-surface}"
    textColor: "{colors.app-ink}"
    rounded: "{rounded.connection}"
    padding: "{spacing.8}"
    width: "min(100%, 29rem)"
  answer-content:
    textColor: "{colors.app-ink}"
    typography: "{typography.answer-fallback}"
  overlay:
    backgroundColor: "{colors.app-ground}"
    textColor: "{colors.app-ink}"
---

# Design System: Crowkeet AI

## Overview

**Creative North Star: "Reference-derived neutral light shell and dark live overlay"**

Crowkeet AI preserves the supplied ParakeetAI desktop direction: compact rounded controls, understated borders, green active actions, and familiar Windows sans typography. This phrase comes from the pinned surface contract; it is a factual reference label, not a new metaphor. Gemini API-key connection replaces account access. The title bar and settings identify an independent Gemini edition. The user chose the Crowkeet AI name after the initial Parakeet Gemini build; the layout and theme retain their reference-derived structure.

The implemented system uses neutral light and dark surfaces, line-separated forms and session rows, and separate transcript and answer regions. The floating answer window uses dark mode regardless of the main window's theme. Interface icons are Lucide line SVGs. The user supplied the black and white raven-with-headphones logos now used in the title bars: black for light mode, white for dark mode, with Windows mode following the effective system preference. The dark overlay always uses white. Segoe UI and Consolas use system stacks.

**Key Characteristics:**

- Neutral paired light/dark surfaces with a green action accent.
- Compact rounded controls and thin section boundaries.
- Familiar system sans text with monospace code.
- Independently scrolling reading regions and persistent window actions, with automatic overlay opening when listening starts.
- API-key connection and visible independent-edition identification.

This is a source-led record, not a computed-style measurement. Authoritative inputs are [the theme source](src/themes/parakeet/parakeetTheme.ts), its generated [CSS](src/themes/parakeet/parakeet.css) and [JavaScript](src/themes/parakeet/parakeet.js), [theme registration](src/astryx-themes.ts), [app styles](src/styles.ts), [shared components](src/components.tsx), [App](src/App.tsx), and the five files in `src/screens/`. Inherited control declarations were checked in the current `dist/assets/` CSS/JavaScript output and Astryx 0.7.18 CLI documentation. Frontmatter values record source declarations and resolved token references, not measured screen pixels. Only reused roles and representative implemented components are included; unused inherited theme inventory is not a prescription.

[PRODUCT.md](PRODUCT.md) and [desktop.md](.impeccable/surfaces/desktop.md) pin the direction. Existing captures were inspected: `connect.png`, `desktop.png`, `live.png`, `settings.png` (each 1080×728), `narrow.png` (760×640), `overlay.png` and `overlay-long.png` (620×480), and `overlay-small.png` (420×260), all under `.impeccable/review/`. All conversation content is synthetic. [Initial review](.impeccable/review/finish-review.md) required M1/M2; [the subsequent verdict](.impeccable/review/finish-verdict.md) records `disposition: ship` for those fixes only. Existing verification reports a production build, 17 core tests, nine real-Electron UI checks, and zero provider calls. This documentation pass did not rerun them or launch a browser. Real Gemini/device behavior and exact authenticated ParakeetAI visual equivalence remain unverified. The earlier pending-review sentence in `VERIFICATION.md` is superseded for M1/M2 by the verdict; this pass does not update that file or certify packaging.

The sidecar uses schema version 2. Its eight-step OKLCH ramps are explicitly synthesized panel previews, not shipped colors or a new palette. Ramps derive hue/chroma from the light-mode sRGB member, omit alpha, use lightness steps of 15%, 26%, 38%, 50%, 62%, 74%, 86%, and 95%, and reduce chroma toward each end. These are mathematical preview derivations, not inferred brand commitments or browser measurements. Component snippets translate source appearance into standalone HTML/CSS; they do not reproduce React handlers, Astryx press tracking, Electron window behavior, or a new runtime verification.

## Colors

The palette combines neutral grounds and text with one green action accent; red and yellow-brown pairs communicate errors and warnings.

### Primary

- **Action green — `app-accent` / `app-accent-ink`:** primary actions, the bird mark, active audio indicators, and assistant metadata. The dark-mode action fill is yellow-green, with its own dark foreground.
- **Selected green tint — `app-tint`:** selected preparation choices and the active Answers/Notes control. Selected preparation choices also receive an inset accent edge.
- **Keyboard focus — `app-focus`:** the app's explicit focus-visible outline. Selection uses `app-selection` with `app-ink`.

### Neutral

- **Window ground — `app-ground`:** the main canvas and transcript area; also the forced-dark overlay ground.
- **Content surface — `app-surface`:** the title bar, answer pane, connection panel, and toast.
- **Raised neutral — `app-raised`:** question bubbles, code backgrounds, keycaps, and current navigation fill.
- **App text — `app-ink` / `app-muted`:** custom screen text and secondary context.
- **Divider — `app-line`:** section, pane, window, and content boundaries.
- **Shadow and clear — `app-shadow` / `app-clear`:** translucent shadow paint and transparent fills. These are not opaque surfaces.
- **Inherited library roles — `library-*`:** Astryx controls retain their own primary/secondary text, field surface, control border, neutral fill, and hover/pressed overlays. In dark mode, the library field surface differs from the custom content surface. Preserve that distinction instead of treating every control as `app-surface`.

### Status

- **Error — `app-danger` / `app-danger-tint`:** inline error notices, also carrying alert semantics.
- **Warning — `app-warning` / `app-warning-tint`:** warning notices such as unavailable shortcuts.
- **Destructive control — `library-error-muted` / `library-error-ink`:** the inherited neutral-theme destructive button override. This is a separate component treatment from the inline error notice.

**The Theme Pair Rule.** Preserve each source light/dark pair and its semantic role. Edit the theme source and regenerate its output when a palette change is authorized.

## Typography

UI headings, labels, body text, and the wordmark use the Segoe UI system stack. Code uses the Consolas stack. These installed-font choices follow the pinned Windows interface. No webfont or separate display family is loaded.

The theme declares a base scale of 15 with ratio 1.16; its built body token is `0.9375rem`. Screen CSS adds explicit compact heading and metadata sizes, so the visible interface is not one unmodified geometric scale. Frontmatter records the common roles. Headline, connection headline, session title, and section-title line heights come from generated heading tokens; their sizes and tracking include app overrides.

- **Headline:** preparation, history, and settings page headings.
- **Connection headline:** the centered API-key introduction.
- **Title:** the session toolbar title. Pane headings use a smaller local treatment (`0.87rem`, weight 600).
- **Section title:** preparation section headings. Settings headings use the local size (`1.05rem`); do not treat that exception as a replacement global scale.
- **Body / small / supporting:** ordinary text, explanatory text, and library secondary text respectively. Supporting text can also use the library's smaller `xsm` override; its default is not a mandated metadata size everywhere.
- **Label:** the inherited button/control text role. Main actions use sentence-case labels from the implemented screens.
- **Answer / transcript fallbacks:** source CSS defaults for reading content. Settings override answer size with `fontSize / 16` rem in both workspace and overlay, and transcript size with `max(fontSize - 1, 12) / 16` rem. The stored font-size default is 15; the user range is 12–22.
- **Code:** inline and fenced code use a relative size; fenced blocks scroll horizontally. Elapsed time and timestamps use tabular numerals.
- **Brand:** the existing compact wordmark treatment. The overlay overrides its size to `0.9rem`; this does not create a separate display face.

Generated Astryx CSS also contains a coarse-pointer adjustment below 1024px. It changes inherited type tokens, including body to `1rem` with line height 1.5. This is source evidence, not a claim that touch behavior was visually tested.

## Layout

The renderer fills the viewport (`100dvh`) with a non-scrolling title bar and flexible workspace. The desktop title bar is `3.4rem` tall. Main navigation and page content share a centered maximum width (`76rem`). Page content uses spacing step 8 vertically and step 6 horizontally. Spacing steps preserve the inherited quarter-rem progression; the frontmatter lists steps actually used by the app.

The connection panel centers in a vertically scrollable region. It has a maximum width of `29rem` and spacing step 8 inside. Preparation uses a flexible main column capped at `42rem`, a `16rem` aside, and spacing step 8 between them. Related fields form two equal columns. Settings caps content at `50rem`. History uses full-width rows with top/bottom dividers rather than a card per record.

Live mode allocates 34% to the transcript, with a minimum width of `15rem`; answers use the remaining width. Both reading regions have `min-height: 0` and their own vertical scrolling. Toolbars, the question composer, and the bottom audio bar remain separate from the reading scroll. User questions occupy at most 88% of the answer pane; long prose wraps, while code and tables can scroll horizontally.

At the app's 900px maximum-width breakpoint, preparation becomes one column, the aside moves below a top divider, page padding reduces, and the transcript basis becomes 37% with a `13rem` minimum. At 640px and below, paired fields become one column, transcript/answer regions stack, selected secondary labels hide, toolbars can wrap, and the connection panel uses smaller padding. The main Electron window has a configured minimum of 760×600, so the 640px main-workspace rules are not a claim of a shipped phone layout. The validated narrow capture is 760×640. Inherited Astryx coarse-pointer type adaptation below 1024px is separate from these app layout breakpoints.

The main Electron default is 1080×800; screenshot dimensions above describe capture fixtures, not a different window default. The overlay default is 620×480, with minimum size 420×260. Its title bar is `3rem` tall. The question region has `max-height: min(6.5rem, 25dvh)`, arbitrary-word wrapping, independent vertical scrolling, and no flex shrinking. The answer region fills the remainder and scrolls independently. The title bar and footer do not shrink.

The 0.2.1 window behavior follows the user's photographs: the workspace opens as a floating Windows tool window, with always-on-top and taskbar exclusion. Minimize switches the answer window into a 192×56 native floating bar and hides the workspace. The bar uses the existing surface, divider, radius and spacing tokens. Settings, the supplied Crowkeet logo and answer-window controls form one compact row; padding between controls is draggable. The logo restores the workspace. Expanding answers restores the previous answer-window size and clamps it to the current display. The minimized bar follows the app's light/dark theme and uses the corresponding supplied logo; the expanded answer window remains dark.

**The Contained Content Rule.** Preserve independent scrolling and visible overlay actions when prompts or answers grow. The resolved M1 checks require an answer region of at least 48px, a footer within the viewport, and no document horizontal overflow at the minimum overlay fixture.

## Elevation & Depth

Most workspace depth comes from surface tones and thin borders. Connection and notification surfaces add soft shadows. Selected preparation/navigation controls use an inset accent edge, not a floating shadow. The overlay is a real always-on-top Electron window; its opacity is a window setting, not CSS blur or translucent glass. The configured opacity default is 96%, adjustable from 35% to 100%.

Shadow declarations live in the sidecar because they do not fit frontmatter component properties:

- **Connection panel:** `0 8px 28px var(--color-app-shadow)`.
- **Toast:** `0 5px 22px var(--color-app-shadow)`.
- **Selected action:** `inset 0 0 0 var(--space-hairline) var(--color-app-accent)`.
- **Dialog:** the implemented confirmation uses Astryx Dialog and retains library elevation. The unused custom confirmation styles in `src/styles.ts` do not determine its appearance.

The unused custom confirmation selector's `0 10px 35px` shadow is not a normative dialog token. Unused inherited shadow levels likewise do not authorize adding elevation to every workspace region.

## Shapes

Thin borders use the local hairline token (`0.0625rem`). Astryx's generated radius axis has a base of 6 and multiplier 1; common inherited control corners use the element radius. App reading bubbles, code blocks, composer, notices, and toasts use the app radius. The connection panel has its own larger corner. Keycaps and inline code have smaller local corners.

These are source declarations; no rem-to-pixel browser measurement is implied. Pane boundaries stay straight. Lucide icons use no fill and rounded strokes; app SVG sizing defaults to `1.1rem` with stroke width 1.8. The supplied raster logo uses `--size-brand-logo` (`1.6rem`) in the main title bar and `--size-brand-logo-compact` (`1.25rem`) in the overlay. Both PNGs retain transparency and their original shapes; only cropping, padding and downsampling prepare them for the header. Use the existing SVG icon set for interface controls.

## Components

### Buttons and choices

The shared Action wrapper uses Astryx Button. Its default is secondary and small; primary, ghost, and destructive variants are implemented. Small, medium, and large heights resolve from inherited control sizes (28px, 32px, 36px), each with a one-line minimum. Padding uses spacing step 2 vertically and step 3 horizontally. Connection submission and session creation request medium size. Icon-only controls have an accessible label and tooltip.

Primary buttons use the action pair; secondary buttons use inherited neutral fill; ghost buttons start transparent. The neutral theme replaces destructive fill/text with its muted error pair. Hover and pressed paint belong to Astryx's overlays and press behavior. The app supplies an explicit focus-visible outline (2px, offset 3px); destructive controls may retain their library-specific focus treatment. Disabled controls stop activation; loading uses library busy/disabled semantics.

Preparation choices are buttons with synchronized selected tint, inset edge, and `aria-pressed`. Answers/Notes are toggle buttons, not a claimed ARIA tab implementation: `pressed={tab === item}` reaches `aria-pressed` through Action. Their active fill is the app tint. Preserve both the visible and programmatic selection established by M2.

### Inputs and selectors

Key/session/search fields, context text areas, and selectors use Astryx components. Field surfaces, borders, sizes, and labels retain inherited control tokens. Key entry begins masked, has a named visibility control, and clears its local input after connection. Invalid-key feedback is a separate alert notice. The search label is visually hidden but present for assistive technology.

The session composer is a separate native textarea within an app-ground container. It has no inner border, cannot be resized, and uses a visible outer focus treatment. Enter sends, Shift Enter inserts a newline, and IME composition avoids premature send. Notes use their own full-pane textarea. Do not apply a connection-field treatment to these reading/workspace controls.

### Navigation

Top navigation is a compact button row with `aria-current="page"`. Current navigation combines app-raised fill and app-ink text with the selected wrapper's inset accent edge. This follows the current selector specificity; the preparation-choice tint is not its final fill. Live mode replaces page navigation with session controls.

### Panels, rows, and notices

The connection panel is the representative bordered, softly elevated container. Preparation/settings use divided sections, history uses rows, and live mode uses pane boundaries. Inline errors/warnings use paired status colors and the app radius. Toasts sit at bottom center with an explicit dismiss control and status semantics. Destructive session/key actions use the existing confirmation Dialog.

### Answer content and audio status

Markdown answers support paragraphs, lists, headings, links, code, tables, and quotes. Keep code and tables scrollable inside their region. Answer copy feedback changes the icon and label. Empty panes explain the available action. No screenshot answer is evidence of real provider quality: review content is synthetic.

Audio meters use five line bars driven by current source levels, a `100ms ease-out` transform transition, and text naming each source/status. Button state transitions inherit the fast theme duration (`125ms`) and standard easing (`cubic-bezier(.24, 1, .4, 1)`). The app's reduced-motion media rule sets animation/transition duration to zero and disables smooth scrolling. No decorative page motion is established by this implementation.

### Floating answer window

The forced-dark overlay combines a draggable title bar, a compact auto-answer/source row, bounded question, independent answer scroller, and persistent action footer. The title bar exposes listening state, requested capture protection, and pause/resume. It supports answer/stop, screenshot, and workspace-return actions. New streamed answers scroll while the reader remains near the bottom. Keep the long-question containment described in Layout. The sidecar's historical overlay sticker predates the controls row and does not represent current Electron behavior.

Version 0.2.0 preserves the visual frame and fixes its task sequence. Preparation exposes auto-answer source and automatic overlay preferences before **Start session** begins listening. Default auto-answer source is microphone plus system audio; a call can use system audio only. Controls stay accessible at 620×480 and 420×260, including long questions. Current review captures and `test-results/smoke.json` cover these states. `capture-protected.png` and `capture-unprotected.png` are cropped synthetic Windows desktop-capture fixtures, not the user's screen content.

Version 0.2.1 adds the minimized floating logo bar shown in `floating-bar-light.png` and `floating-bar-dark.png` under `.impeccable/review/`. This is a functional adaptation using the user's Crowkeet artwork, not a claim of exact ParakeetAI pixels. The source review found ParakeetAI's frameless, always-on-top Windows toolbar and taskbar-hiding configuration in `../analysis/desktop-review/REPORT.md`; the user's photographs establish the requested minimized behavior. No new original-app execution was used for this change.

Version 0.3.1 keeps this visual world and adds the user's **Take SS** action using the shared Astryx Action wrapper and Lucide ScanLine icon. Preparation explains the no-audio path; the workspace retains the separate attachment control and typed draft. The overlay gives Take SS a visible secondary label and uses an accessible icon for Open workspace so its footer fits at 420×260. The 192×56 dock adds a labelled screenshot icon between the logo and answer-window action with existing spacing tokens. Loading and disabled states use Astryx Button semantics; errors use existing notices. Captures named `take-ss-*.png` show synthetic fixtures and contain no user screenshot. No theme, palette, font or branding assets changed.

## Do's and Don'ts

### Do:

- **Do** preserve the pinned ParakeetAI-derived desktop direction and visible independent Gemini-edition identification.
- **Do** keep paired theme values in the theme source and regenerate Astryx output after an authorized theme change.
- **Do** retain compact controls, thin separators, line icons, and the existing system font stacks.
- **Do** preserve visible focus, accessible action names, and synchronized `aria-pressed` or `aria-current` state.
- **Do** keep questions, answers, code, and tables contained within their intended scroll regions.
- **Do** use existing rows and divided sections for history, preparation, and settings.
- **Do** label synthetic fixtures and preserve the documented limits of provider and visual verification.

### Don't:

- **Don't** add account login, signup, or a new visual identity to the pinned Gemini API-key connection flow.
- **Don't** flatten the distinct app and inherited library surface/text/status roles into one replacement palette.
- **Don't** replace the dark floating window or remove its independent question scrolling and persistent footer.
- **Don't** treat panel-only synthesized ramps, static component stickers, unused CSS, or inherited unused tokens as shipped design decisions.
- **Don't** claim exact authenticated ParakeetAI pixel equivalence or real Gemini/device validation from the synthetic captures.
