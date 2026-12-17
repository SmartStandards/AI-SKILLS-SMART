# Design Tokens

Leading definition of the semantic tokens and their values for the four themes. Values are a **design draft** (version see `SKILL.md`), to be validated in a sample project. Token names are technology-neutral (`group.name`); see "Web Mapping" for CSS.

All text/background pairs below were checked against WCAG 2.x contrast (text >= 4.5:1, UI component boundaries >= 3:1) when the values were set.

## 1. Neutral Colors (shared by both styles)

Both styles use the same neutral palette per color mode: a slightly cool grey that looks fresh in light mode and avoids pure black in dark mode. The styles differ in **how** they use it (see section 4).

| Token | Meaning | Light | Dark |
| --- | --- | --- | --- |
| `surface.canvas` | App background behind regions / cards | `#F4F5F7` | `#16181C` |
| `surface.base` | Regions, cards, tables, forms | `#FFFFFF` | `#1E2126` |
| `surface.raised` | Menus, popovers, dialogs | `#FFFFFF` | `#262A30` |
| `surface.sunken` | Read-only fields, wells, code | `#F8F9FA` | `#1A1D21` |
| `surface.header` | Table headers, region title bars, footer bar | `#F6F7F9` | `#23272C` |
| `surface.hover` | Hover on rows, items, subtle buttons | `#EEF0F3` | `#2B3036` |
| `border.subtle` | Row lines, inner separators, vertical table lines | `#E4E6EA` | `#2E3238` |
| `border.default` | Region borders, card borders, dividers between groups | `#D0D4DA` | `#3C424A` |
| `border.control` | Boundaries of inputs, checkboxes, secondary buttons (>= 3:1) | `#868E99` | `#737B86` |
| `text.primary` | Body text, values | `#1E2329` | `#E6E8EB` |
| `text.secondary` | Labels, captions, footer text, column headers | `#59616C` | `#A3AAB4` |
| `text.disabled` | Disabled text (exempt from contrast rules) | `#9AA1AB` | `#6B737E` |
| `scrim` | Backdrop behind modal dialogs | `rgba(15,20,25,0.45)` | `rgba(0,0,0,0.60)` |

## 2. Accent

Exactly one configured CI color (`accent.configured`). Default for the open-source landscape: `#2563EB` (clear, modern blue). All other accent tokens are **derived**, never configured individually.

| Token | Use | Light (default accent) | Dark (default accent) |
| --- | --- | --- | --- |
| `accent.base` | Primary button, checked switch/checkbox, active nav marker, progress | `#2563EB` | `#73A2FF` |
| `accent.hover` | Hover of `accent.base` | `#1652DA` | `#8EB4FC` |
| `accent.pressed` | Pressed of `accent.base` | `#0442C8` | `#5F91F7` |
| `accent.subtle` | Selected row / item background | `#E9EFFD` | `#2F3B51` |
| `accent.subtle-hover` | Hover on a selected row / item | `#DCE6FC` | `#364563` |
| `accent.text` | Links, accent-colored text and icons on surfaces | `#2563EB` | `#93B7FC` |
| `accent.on` | Text and icons on `accent.base` | `#FFFFFF` | `#111418` |
| `focus.ring` | Keyboard focus indicator | `#2563EB` | `#93B7FC` |

### Accent Derivation

Deterministic, implemented in [../scripts/derive-accent.mjs](../scripts/derive-accent.mjs) (`node derive-accent.mjs "#RRGGBB"`). Computation in OKLCH, gamut-mapped by reducing chroma:

- **Light**: lightness capped at 0.60; darkened in 0.01 steps until white text reaches 4.5:1. Hover = L - 0.05, pressed = L - 0.10. Subtle = 10 % accent over `surface.base`, subtle-hover = 16 %. `accent.on` is white.
- **Dark**: lightness raised to at least 0.72, chroma limited to 0.16 (no neon). Hover = L + 0.05, pressed = L - 0.05. Subtle = 20 % over dark `surface.base`, subtle-hover = 28 %. `accent.text` and `focus.ring` use L >= 0.78. `accent.on` is white or `#111418`, whichever contrasts better.
- Unsuitable CI colors (e.g. bright yellow) are thereby corrected automatically; the configured value is never used unchecked.

## 3. Status Colors

Only for status (validation, messages, state badges), never decorative. Each status has a foreground (text/icon), a subtle background and a border.

| Status | Light fg / bg / border | Dark fg / bg / border |
| --- | --- | --- |
| error | `#B3261E` / `#FDECEA` / `#F1B5AE` | `#FF8A80` / `#3A1E1E` / `#6B2C2A` |
| warning | `#8A5300` / `#FFF4E0` / `#F2CF8F` | `#F2C25B` / `#3A2E14` / `#6B5320` |
| success | `#1E7B34` / `#E8F5EC` / `#A9D8B6` | `#7FD49A` / `#183223` / `#2D5A3C` |
| info | `#2C5C8A` / `#EAF2FA` / `#B5CEE6` | `#8CB8E8` / `#1A2A3B` / `#2E4A6A` |

Status is never conveyed by color alone: always an icon and/or text as well.

## 4. Style-Dependent Tokens

| Token | Iconic | Enterprise |
| --- | --- | --- |
| `font.family` | System UI stack (below) | same |
| `font.size.body` | 15px (16px for inputs on touch devices) | 13px |
| `font.size.small` | 13px | 12px |
| `font.size.h1` / `h2` / `h3` | 24 / 20 / 17px | 20 / 16 / 14px |
| `line.height.body` | 1.5 | 20px for 13px text (~1.54) |
| `font.weight` | 400 regular, 600 semibold (headings, emphasis) | same |
| `space.unit` | 4px; scale 4, 8, 12, 16, 24, 32, 48 | 4px; scale 2, 4, 8, 12, 16, 24 |
| `space.region-padding` | 16px (phone), 24px (tablet / desktop) | 8px horizontal, 8px vertical |
| `control.height` | 40px; 44px on coarse pointers | 28px; toolbar buttons 28px, compact 24px |
| `row.height` | list rows 48px (56px with two lines) | grid rows 28px, compact option 24px |
| `radius.control` | 8px | 3px |
| `radius.container` | 12px cards / panels, 16px dialogs and sheets | 4px panels, 6px dialogs |
| `radius.pill` | 999px (chips, switches, badges) | 999px only for switches and count badges |
| `border.width` | 1px | 1px |
| `shadow.raised` | `0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.10)` | none (regions are separated by borders) |
| `shadow.overlay` | `0 12px 32px rgba(16,24,40,.18)` | `0 4px 12px rgba(0,0,0,.14)` plus `border.default` |
| `icon.size` | 20px (24px in navigation) | 16px (20px in the navigation rail) |
| `motion.state` | 150ms ease-out | 100ms ease-out |
| `motion.panel` | 250ms ease-out | 150ms ease-out |
| `scrollbar` | overlay scrollbars (system default) | always visible, 10px wide, `border.default` thumb on `surface.header` track |

Dark mode: shadows use 2x the alpha values; elevation is mainly expressed by the lighter `surface.raised`.

Font stacks:

- UI: `"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif` (CI may override with one sans-serif family).
- Monospace (IDs, code, technical values): `"Cascadia Mono", Consolas, "SF Mono", Menlo, monospace`.
- Numbers in tables use tabular figures (`font-variant-numeric: tabular-nums`) and are right-aligned.

## 5. Breakpoints and Target Sizes

| | Iconic | Enterprise |
| --- | --- | --- |
| Phone | < 600px: single column, bottom navigation, full-screen dialogs as sheets | not supported |
| Tablet | 600 - 1023px: collapsible side navigation, two columns where useful | >= 1024px usable: navigation collapses to the icon rail |
| Desktop | >= 1024px: side navigation, multi-column content with max width 1440px | designed for >= 1280px (reference 1920 x 1080 at 100 %), full width, no max width |
| Minimum touch target | 44 x 44px | 28px visible, hit area may not be smaller than 24px |

Below 1024px the enterprise style does not reflow; the main region scrolls horizontally.

## 6. Web Mapping (recommended for CSS-based implementations)

- Theme selection on the root element: `data-color-mode="light|dark"` and `data-ui-style="iconic|enterprise"`. All four combinations are resolved by these two attributes; no per-component theme classes.
- Each token becomes a CSS custom property with the prefix `--ui-` and dots replaced by hyphens, e.g. `surface.base` -> `--ui-surface-base`, `accent.subtle-hover` -> `--ui-accent-subtle-hover`.
- Utility frameworks (e.g. Tailwind) reference these custom properties in their theme configuration instead of hard-coded palette colors.
- The configured accent is injected once (e.g. `--ui-accent-configured`); the derived values are computed at build time or startup by the derivation algorithm, not hand-tuned.
- Set `color-scheme: light|dark` on the root, so native controls and scrollbars follow the color mode.
