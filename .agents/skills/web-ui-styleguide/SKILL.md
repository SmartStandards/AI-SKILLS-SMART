---
name: web-ui-styleguide
description: Technology-neutral visual styleguide for web UIs of the landscape (UShell frontends, CommonComponents, WebView2 desktop tools, plain web apps). Defines appearance by description instead of concrete CSS classes - two orthogonal axes (light/dark via moon toggle, iconic/enterprise via factory toggle; defaults light + iconic) resulting in exactly four themes, the "iconic" app style (maximum convenience, touch on tablet and phone) and the "enterprise" style (screen-optimized, dense tables, visible footer instead of endless scroll, regions with own scrollbars, subtle separator lines, a single CI-customizable accent color, full keyboard operation). Load when designing, implementing, theming or reviewing any web UI, layout, component styling, color/typography tokens or theme switching.
---

# Web UI Styleguide

## Approach

- This styleguide describes **how a UI must look and behave**, not how it is implemented. It deliberately defines **no CSS classes, no framework and no pixel-perfect values**. Each technology (Tailwind configuration, CSS variables, component libraries) maps these descriptions to its own tokens.
- Everything visual is expressed through **semantic design tokens** (e.g. "surface", "region border", "accent", "text secondary") that change per theme. Components never hard-code colors, font sizes or spacing.
- The descriptions are binding for appearance; implementations prove compliance by looking and behaving as described in all four themes.
- Concrete values and detailed descriptions live in the reference files (design draft, to be validated in a sample project):
  - [references/design-tokens.md](references/design-tokens.md) - token catalog with values for all four themes, accent derivation, typography, spacing, radii, shadows, breakpoints, web mapping (`data-color-mode`, `data-ui-style`, `--ui-*` custom properties).
  - [references/components-and-interaction.md](references/components-and-interaction.md) - app frame per style, appearance switches, controls, grids and lists, dialogs and feedback, keyboard catalog, iconography.
  - [scripts/derive-accent.mjs](scripts/derive-accent.mjs) - derives all accent tokens from one CI color (`node derive-accent.mjs "#RRGGBB"`).
- Design intent: neither extreme. Iconic is friendly and fresh, not playful or "funky"; enterprise is calm and dense, but modern - not grey, old-fashioned or ugly.

## Two Axes, Four Themes

| Axis | Values | Toggle | Default |
| --- | --- | --- | --- |
| Color mode | light / dark | slide switch with a **moon icon** | light |
| Style | iconic / enterprise | slide switch with a **factory icon** | iconic |

- The axes are orthogonal. The combinations result in exactly four themes: light-iconic, dark-iconic, light-enterprise, dark-enterprise. No further variants are introduced.
- **The word "iconic" never appears in the UI** (labels, tooltips, settings texts). It is an internal name only, for the default style; the UI shows only the factory switch being off.
- Both switches are always reachable in the same place and take effect immediately, without reload or loss of input.
- Placement: together in the user menu under "Appearance"; labels "Dark mode" (moon) and "Enterprise layout" (factory). Choice persisted per user and application; without a stored choice light + iconic (the OS color scheme is not followed automatically). An application may lock the style axis (switch hidden), never the color mode.
- Every component must be designed and checked in all four themes. A component that only works in one style is incomplete.

## Rules for All Themes

- Light and dark are **equivalent designs**, not an inversion: both meet WCAG 2.x AA contrast (text >= 4.5:1, control boundaries and focus >= 3:1), images and logos get theme-suitable variants where needed.
- Both styles share one neutral palette per color mode; they differ in typography, density, radii, shadows and how lines and surfaces are used.
- The accent color is customizable for corporate identity (CI) without code changes, via one token (plus derived states such as hover, pressed, focus). Contrast of text on accent must be ensured for any configured accent.
- Status colors (error, warning, success, info) are semantic tokens, used only for status, never for decoration.
- Focus is always visible when operating via keyboard.
- Icons come from one consistent icon set; an icon never replaces a label where the meaning is not unambiguous (tooltip as minimum).

## Iconic Style (default)

Character: classic modern "app" style, comparable to board-oriented apps such as Trello.

- **Maximum convenience**: few clicks, direct manipulation (drag and drop, inline editing), generous, friendly visual language (cards, rounded shapes, icons with labels).
- **Touch first**: fully usable by touch on tablets in landscape and on phones; touch-sized targets, gestures as accelerators only (never the only way).
- **Responsive down to phone format**: layouts reflow into a single column; navigation collapses.
- **Still professional**: efficient work must remain possible - lists and forms stay usable with mouse and keyboard, data is not hidden behind decoration.
- Color may be used more freely (e.g. colored cards, labels), but stays within the token palette.

## Enterprise Style

Character: sober enterprise software, comparable to the Azure DevOps web UI; it may feel a little like classic WinForms applications. Goal: dense, calm, distraction-free working on large screens.

### Target Devices

- Clearly optimized for **desktop screens** (landscape, mouse and keyboard).
- Touch should work in principle (no hover-only functions), but compressing the layout down to phone format is an explicit **non-requirement**.

### Layout and Scrolling

- The page fills the viewport; **no endless scroll** of the whole page. A **visible footer bar** marks the end of the screen (e.g. status, record counts, paging, versions).
- The screen is divided into **clear regions** (e.g. header, navigation, toolbar, main area, side or detail panel, footer). Each region that can overflow has its **own scrollbar**; headers, toolbars and footer stay in place.
- Data sets are paged or virtualized inside their region, with the position visible (e.g. "1-50 of 1,234").
- Regions may be resizable by the user where it helps (splitters).

### Typography and Density

- **Smaller font size and compact spacing** than the iconic style, so that tables with many columns fit on screen.
- One sans-serif font family for the whole UI; numbers in tables aligned (right-aligned, tabular figures where available).
- Text hierarchy through size and weight in few levels, not through color.

### Lines and Separation

- Unobtrusive but **consistently used thin lines** show semantic separations: between regions, between groups in forms and toolbars, and in tables **including vertical column lines**.
- Separation is done primarily by lines and subtle background tones, not by shadows, large spacing or colored blocks.

### Color

- **Reduce distracting color play**: neutral surfaces (white / light greys in light mode, dark greys in dark mode).
- **Exactly one lightweight accent color**, CI-customizable, used sparingly for: primary action, selection, active navigation item, focus indicator, links.
- No decorative colors, gradients or colorful illustrations; status colors only for status.

### Controls

- Classic, compact controls with clear borders (input fields, dropdowns, checkboxes, buttons, tabs, toolbars); standard controls look like standard controls.
- Toolbars with icon plus text or icon with tooltip; commands that are unavailable are shown disabled rather than hidden, where this aids orientation.
- Tables (grids) are the central element: sticky header, sortable and resizable columns, clear row selection, optional zebra striping in a very subtle tone.

### Keyboard Operation

- **Every function is operable by keyboard**: logical tab order per region, arrow-key navigation inside grids, lists, trees and menus, Enter / Escape semantics in dialogs and inline editing.
- Shortcuts for frequent commands, discoverable (tooltip or menu hint); no conflicts with browser or operating system shortcuts.
- Jumping between regions by keyboard must be possible (e.g. a defined shortcut or skip links).

## Mandatory web-app MVP readiness

For app-like web UIs (including installable PWAs and WordPress-backed SPAs), the MVP is not complete until the following are implemented and checked on the actual target devices, not merely described in a specification.

1. **Touch viewport stability:** prevent unintended Safari/iOS double-tap and two-finger page zoom in app mode. Use appropriate viewport configuration, touch-action and WebKit gesture handling where needed; preserve ordinary scrolling, typing, keyboard interaction and application-defined gestures. Provide accessible text-size controls or equivalent accessible scaling where browser zoom is restricted. Do not apply a blanket zoom restriction to ordinary content websites.
2. **Installable app identity:** a coherent favicon, explicit Apple touch icon (180x180 PNG), manifest icons (192x192, 512x512 and maskable), correct title, theme and standalone metadata are part of the MVP. Verify the actual iOS Home Screen installation and launch; SVG alone is insufficient. Cache the assets locally.
3. **WordPress authentication:** if WordPress is the backend, initial authentication and re-authentication must work from within the standalone web-app workflow, including iOS's separate session/cookie context. Provide a usable sign-in entry point and return path; never merely instruct an installed app user to open WordPress. Respect WordPress authentication, MFA/SSO and authorization policies; never store passwords locally, bypass authentication or silently switch offline account profiles. Verify expired sessions, first launch and the installed app itself.
4. **Offline-first by default:** offline startup and meaningful offline operation are expected for web applications unless a documented, explicitly agreed exception is required by the use case. Cache the complete shell and local assets, persist business data durably, queue local changes, reconcile with the backend using conflict-safe synchronization, preserve existing data during upgrades, and report offline limitations honestly. Never infer fresh authorization from stale cached state; server-only actions may remain online-only. Test cold restart offline, reconnect, conflicting changes and upgrade without data loss.

These readiness checks complement the technology-neutral appearance rules; hosting and authentication contracts remain owned by their respective standards.

## Applying This Skill

1. When building or changing a UI, describe the intended appearance in terms of this styleguide (regions, density, accent usage) before writing styles.
2. Use or extend the semantic tokens of the target technology (names and values from `references/design-tokens.md`); never hard-code colors or sizes in components. Derive accent tokens with the script, never by hand.
3. Check the result in all four themes, the enterprise style with keyboard only, the iconic style on a phone-sized viewport.
4. If a requirement cannot be expressed with the existing descriptions, extend this skill (leading source) rather than introducing a local exception.

Related skills: `asp-engine-webview-coupling` (desktop tools with web UIs), `master-architect` (UI as one capability among others). UShell-specific implementation lives in the UShell repositories (see `smart-standards-library-ecosystem`).

## Open Points

Resolved in this draft (see reference files): token catalog, concrete values per style, accent derivation with contrast fallback, switch placement and persistence, axis locking, labels, keyboard catalog, breakpoints, accessibility level (WCAG 2.x AA binding for contrast).

Still open:

- **Validation in a sample project**: establish all four themes in one real application, then review and adjust the values (version bump of this skill).
- **CI customizing mechanism**: where the accent (and optionally logo / product name / font) is configured, and whether it may differ per tenant.
- **Mapping to existing implementations**: e.g. UShell frontends already have a light/dark switch and CSS variables; map them to the `--ui-*` tokens and add the style axis.
- **Component reference screenshots** for the four themes once the sample project exists.
- **Charts**: a categorical palette that harmonizes with the single accent (enterprise) - not yet defined.
- **Print and export**: whether a print style is required.
