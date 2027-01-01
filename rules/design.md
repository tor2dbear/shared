# Design

How a tor2dbear project's interface is built, so that each has a system of its own and they all
speak the same language. The look is the project's – its fonts, colours, density and voice – and
the rules are about how that look is written down and what every interface must get right. Shared
behaviour that is hard to get right (a sheet, a toast) is not rebuilt: it comes from
[tor2dbear/ui](https://github.com/tor2dbear/ui), vendored.

## Tokens

- **Every value the interface repeats is a token** – a CSS custom property on `:root`: colours,
  fonts, the type scale, radii, shadows. A colour, a font or a text size written out in a rule is
  a token that has not been named yet.
- **Colours go by role, and these are the role names:**

  | Token | Role |
  | --- | --- |
  | `--bg` | the page |
  | `--surface` | what stands on the page: a card, a panel, a sheet |
  | `--ink` | text, at full strength |
  | `--ink-2` | secondary text |
  | `--ink-3` | the faintest text that still passes contrast: hints, meta |
  | `--line` | hairlines and borders |
  | `--accent` | the project's one colour: links, the primary action, focus |

  A project adds roles of its own (`--danger`, `--focus`, `--raised`) in the same style – a short
  word for what the colour does, never what it looks like (`--blue`, `--gray-200`).
- **Flat until there is a reason for layers.** One layer of role tokens is enough for a project with
  one look in light and dark. A project with palettes or themes to switch between adds a layer of
  raw values under the roles (primitives), and the themes change the roles only – the names above
  stay the ones the rest of the stylesheet reads.
- **A step exists only if two things genuinely need to differ.** Radii, shadows and type steps are
  few, and each says in a comment what it is for.

## Type

- **Text sizes come from a scale:** a handful of named steps, each token set in one place. The names
  are the project's – roles (`--t-body`, `--t-caption`), sizes (`--text-sm`) or anything that reads
  as a scale – and long-form reading may have a scale of its own, computed from a base size and a
  ratio.
- **No loose size.** A `font-size` is a step of the scale – `var(--step)`, with no fallback – or
  `inherit`. No number, no keyword like `small`, no sum of a token. The root sets no size at all:
  the browser's default already is the reader's own, which `rem` steps then follow. The `font` shorthand carries no size: size is always
  `font-size`, so the shorthand is kept to `font: inherit` (and the system-font keywords). The
  project has a test that reads its stylesheets and fails on anything else, because a habit is not
  a guard. Text sizes are not set in inline styles.
- **Fields have a step of their own of at least 16px** (or the scale's body step is): below that,
  iOS zooms the page when one is focused. The reason goes in a comment beside the step.
- **The UI font is the system's**, or a self-hosted file: no font loaded from a third party.

## Light and dark

- Both, from the start. Dark follows the system (`prefers-color-scheme`), and where the reader can
  choose, the choice is `data-theme="light"` / `"dark"` on `<html>`.
- Dark redefines the role tokens and nothing else; a rule that reads `--ink` needs no dark variant.
- `color-scheme: light dark` on `:root`, so form controls and scrollbars follow the system; a chosen
  theme sets `color-scheme: light` or `dark` with its tokens, or a light page keeps dark scrollbars.
- Every text colour passes WCAG AA (4.5:1) on every surface it can stand on, in both modes.

## What every interface gets right

Each of these was learnt on a real device in one project and is cheaper to write down than to find
again.

- **Hover is for pointers.** A `:hover` that paints a background or moves something goes inside
  `@media (hover: hover)`: on a touch screen it is a state you cannot leave.
- **Text fields are at least 16px**, or iOS zooms the page when one is focused (see Type).
- **Focus shows for the keyboard:** buttons and links ring on `:focus-visible`, not a bare `:focus`
  (a text field may show focus always), and never `outline: none` without a ring of its own.
- **Less motion means less motion.** Animation and transitions that move things are inside
  `@media (prefers-reduced-motion: no-preference)`, or turned off under `reduce`.
- **The edges of the phone:** a page that goes edge to edge (`viewport-fit=cover` in the viewport
  meta) pads its content and fixed bars with `env(safe-area-inset-*)`, to keep out of the notch
  and the home indicator. Without `viewport-fit=cover` the browser keeps clear of them itself.
- **Heights follow the screen that is there:** `100dvh`, not `100vh`, for anything as tall as the
  window.
- **Something to press is at least 44px** in both directions on a touch screen – a button, an icon,
  a row; a link inside running text is the exception.
- **An overlay is a `<dialog>` or a popover in the top layer** – from tor2dbear/ui's sheet-core
  where it is a sheet – not a `z-index` contest.
- **In a flex row, `min-width: 0`** on every level down to the part that may shrink, and `flex:
  none` on the parts that may not, or text clips and overlaps.

## In a project

New projects start on this rule: the starter's stylesheet has the role names and a scale, and its
suite the test against loose sizes. A project's `AGENTS.md` says where its tokens live and what its
scale is called.

A project older than the rule follows it in what it adds. Where its own system already does
otherwise – other names for the roles, another attribute for the theme – that stands until the
system is reworked, and needs no deviation entry. What every interface gets right is not a naming
question: a project that falls short of one of those fixes it, or names it under
`## Local deviations` with the reason.
