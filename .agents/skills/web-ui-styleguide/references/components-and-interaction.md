# Layout, Components and Interaction

Appearance and behavior descriptions per style. Values refer to the tokens in [design-tokens.md](design-tokens.md). Design draft, to be validated in a sample project.

## 1. App Frame

### Iconic

- **Top bar** 56px on `surface.base` with `shadow.raised` only when content scrolls below it: product logo / name left, global search center or as icon, user menu right.
- **Navigation**: side navigation 256px on desktop (items 40px, icon + label, active item `accent.subtle` background with `accent.text` icon and label, `radius.control`), collapsible to a drawer on tablet; bottom navigation (max. 5 entries, icon + short label) on phone.
- **Content** on `surface.canvas`; content blocks as cards (`surface.base`, `radius.container`, `shadow.raised`, no border in light mode, `border.subtle` in dark mode). Max content width 1440px, centered.
- **Primary action** of a page in the page header right; on phone in a sticky bottom action bar. No floating action buttons.
- The page may scroll as a whole; long lists load incrementally.

### Enterprise

- **Header** 40px on `surface.base` with a `border.default` bottom line: logo / product name left (logo max. 24px high), breadcrumb of the current location, global search field (240px), notifications and user menu right.
- **Navigation rail** left, 220px, collapsible to a 48px icon rail (state persisted); items 32px, icon 16px + label; active item: 3px `accent.base` bar at the left edge plus `accent.subtle` background. Separated from content by `border.default`.
- **Work area** fills the remaining viewport and is divided into regions separated by 1px `border.default` lines (no gaps, no shadows). Typical: list region + detail region side by side, splitter (4px hit area, line only visible on hover) between them.
- **Region anatomy**: title bar (32px, `surface.header`, title 13px semibold left, region actions right) -> optional toolbar (36px) -> content (own scrollbar) -> optional region footer (paging).
- **Footer bar** 24px, `surface.header`, `border.default` top line, `font.size.small` in `text.secondary`: left status / last message, right record count, selection count, environment and version. Always visible; it marks the end of the screen.
- The page itself never scrolls; only regions do.

## 2. Appearance Switches

- Both switches sit together in the user menu under the heading "Appearance" (enterprise additionally reachable via the command palette). Iconic on phone: same menu, full-width rows.
- Color mode: slide switch with a moon icon, accessible name and label "Dark mode"; on = dark.
- Style: slide switch with a factory icon, accessible name and label "Enterprise layout"; on = enterprise. The word "iconic" is never shown; off simply means the default style.
- Changes apply immediately with a 150ms cross-fade of colors (no layout animation), keep scroll positions, selection and unsaved input.
- Persistence per user and application in local storage (keys `ui.color-mode`, `ui.style`); if the application has a server-side user profile, it is synchronized there. Without a stored choice: light + iconic. The operating system's color scheme is not followed automatically.
- An application may lock the style axis by configuration (e.g. enterprise only); the factory switch is then hidden. The color mode is never locked.

## 3. Controls

| Control | Iconic | Enterprise |
| --- | --- | --- |
| Primary button | `accent.base` fill, `accent.on` text, semibold, `radius.control`, min. width 88px | same colors, regular weight, `radius.control`, min. width 72px |
| Secondary button | `surface.base` with `border.control`, `text.primary` | same |
| Subtle button (toolbar) | transparent, `surface.hover` on hover | transparent, icon 16px + label, `surface.hover` on hover, pressed toggle state `accent.subtle` |
| Danger button | error fg as fill, white text; only for the confirming action in a destructive dialog | same |
| Text input / select | `surface.base`, `border.control`, `radius.control`, label above the field, helper/error text below | `surface.base`, `border.control`, `radius.control`; in forms the label sits left in a fixed, left-aligned label column (120-180px); helper text as tooltip icon, error text below |
| Focus | 2px `focus.ring` outline, 2px offset, only on keyboard focus (`:focus-visible`) | 2px `focus.ring` outline, 1px offset; input fields additionally switch the border to `accent.base` |
| Checkbox / radio | 20px, `radius` 4px (checkbox) | 14px, `radius` 2px |
| Switch | 44 x 24px pill | 32 x 16px pill |
| Tabs | text tabs with a 3px `accent.base` underline (rounded), 44px high; on phone scrollable | text tabs 32px high, 2px `accent.base` underline, `border.default` line under the tab row |
| Chips / tags | pill, `surface.hover` background, may use a small colored dot for categories | 3px radius, `border.default` outline, no fill colors |
| Tooltips | after 500ms, inverted colors (`text.primary` as background, `surface.base` as text), `radius.control` | after 400ms, same colors, 3px radius; shortcut shown right-aligned in the tooltip |

Only **one primary button per region / dialog**. Disabled controls keep their shape and use `text.disabled`; enterprise toolbars show unavailable commands disabled instead of hiding them.

## 4. Data Display

### Iconic

- Lists and cards first; tables only where comparison across columns is the purpose. Rows 48-56px with avatar/icon, title, secondary line and trailing meta/action.
- Inline editing and drag and drop (with a visible handle) where it saves steps; every drag action has a menu alternative.
- Empty state: 48px outline icon, one sentence, one primary action.

### Enterprise (grid)

- Header row 28px on `surface.header`, `text.secondary` 12px semibold, sticky; sort indicator icon; resize handles on the vertical header lines.
- **Lines**: `border.subtle` between rows and between columns (vertical lines in body and header), `border.default` under the header and around the grid region.
- Rows 28px (compact 24px); no zebra striping by default (lines carry the structure); hover `surface.hover`; selected `accent.subtle` with a 2px `accent.base` marker at the left edge of the row; focused cell with a 1px `focus.ring` inset outline.
- Text left-aligned, numbers and amounts right-aligned with tabular figures, dates in one fixed format, booleans as check icons, status as icon + text.
- Truncation with ellipsis and full value in a tooltip; no row wrapping by default.
- Row count and paging in the region footer or the global footer bar; large data sets virtualized.
- Empty state: one line of `text.secondary` in the grid area plus an optional link-styled action; no illustrations.

## 5. Dialogs, Panels and Feedback

| Element | Iconic | Enterprise |
| --- | --- | --- |
| Modal dialog | `radius.container` 16px, 24px padding, on phone as bottom sheet | 6px radius, title bar 40px with `border.subtle` line, footer with `border.subtle` line, content 16px padding |
| Dialog buttons | right-aligned: primary first, then secondary | right-aligned: primary first, then secondary (Windows convention) |
| Side panel / detail | slide-in sheet over the content | docked region with splitter (preferred) or slide-in panel with `border.default` |
| Confirmation | only for destructive or irreversible actions; prefer undo | same; destructive confirmation names the object |
| Toast | bottom center (phone) / bottom left (desktop), 4s, with undo where applicable | bottom right above the footer bar, 4s; errors stay until dismissed |
| Message bar | colored status bar on top of the card / page | status bar at the top of the affected region, full width, status bg + border |
| Validation | inline at the field on blur and on submit | same; additionally a summary in the dialog footer for long forms |
| Loading | skeleton placeholders | 2px indeterminate progress line at the top of the region; spinner only in buttons; never blocking the whole UI |

## 6. Keyboard Operation

Binding for enterprise, recommended for iconic (where a keyboard is present).

| Keys | Function |
| --- | --- |
| `Tab` / `Shift+Tab` | Next / previous control within the current region |
| `F6` / `Shift+F6` | Next / previous region (header, navigation, regions, footer) |
| `Ctrl+K` | Command palette (search commands, navigation targets, appearance switches) |
| Arrow keys, `Home` / `End`, `PageUp` / `PageDown`, `Ctrl+Home` / `Ctrl+End` | Navigation in grids, lists, trees, menus, tabs |
| `Enter` | Open / activate the focused item; in a single-line field of a dialog: confirm |
| `F2` | Edit the focused cell or rename |
| `Escape` | Cancel editing, close menu / dialog / panel (innermost first) |
| `Space` | Toggle selection / checkbox / switch |
| `Shift+Arrow`, `Ctrl+Space`, `Ctrl+A` | Extend selection, toggle row selection, select all (in grids) |
| `Ctrl+S` | Save (only where an explicit save exists) |
| `Ctrl+Enter` | Submit the current form / dialog |
| `Delete` | Delete the selection (with confirmation) |
| `Shift+F10` / context-menu key | Context menu |
| `Alt+Left` / `Alt+Right` | Back / forward in the application history |
| `?` (outside text inputs) | Shortcut overview |

Rules: browser and system shortcuts (`Ctrl+T`, `Ctrl+W`, `Ctrl+N`, `Ctrl+L`, `Ctrl+R`, `Ctrl+P`, `Ctrl+Tab`, `Ctrl+F`) are never overridden. Every shortcut is discoverable in the tooltip and the command palette. Focus is moved deliberately: into a dialog when it opens, back to the trigger when it closes; never lost to `body`.

## 7. Iconography and Imagery

- One outline icon set for the whole application, 1.5px stroke at 20/24px, 1.5-2px at 16px. Recommended: Lucide (open source, contains `moon` and `factory`) unless the product already uses a consistent set.
- Icons in `text.secondary` by default, `accent.text` only when active / selected.
- Iconic may use light illustrations in empty states and onboarding (monochrome or accent-tinted line art). Enterprise uses no illustrations.
- Logos and images get a dark-mode variant where they contain dark parts on transparent background.
