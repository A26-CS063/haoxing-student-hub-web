# DESIGN.md — Haoxing Mandarin Center

This document is the design reference for every Haoxing page (landing page, portal login, and any other public page). Every new UI request MUST follow the rules below.

## 1. Design direction

- Primary reference: **neon.com** (landing page and login page). Character: modern, precise, elegant, clean.
- Signature traits to use: a framed column with thin vertical lines on the left and right, grid cells that share borders, small mono labels with a red dot, terminal-style window cards, a thin grid or halftone pattern with a red glow, and large headlines with tight tracking.
- Styles NOT to use: Duolingo-style chunky buttons, floating cards with heavy shadows, generic purple/blue gradients, all-uppercase text.
- Mood: calm, clean, professional. The red accent is used sparingly, not everywhere.

## 2. Color rules (MANDATORY)

All colors must use the **shadcn theme tokens** so light/dark mode (`ModeToggle`) works automatically. Hardcoded colors for surfaces and text are forbidden.

| Need                    | Use                                            | Do not use                                 |
| ----------------------- | ---------------------------------------------- | ------------------------------------------ |
| Page/section background | `bg-background`                                | `bg-white`, `bg-black`, `bg-zinc-950`      |
| Primary text            | `text-foreground`                              | `text-white`, `text-black`, `text-zinc-50` |
| Secondary text          | `text-muted-foreground`                        | `text-zinc-400`, `text-gray-500`           |
| Lines/borders           | `border` (default), `border-border`            | `border-white/10`, `border-zinc-800`       |
| Card surface            | `bg-card` (the `Card` component)               | `bg-zinc-900`                              |
| Subtle surface          | `bg-muted`, `bg-muted/50`                      | `bg-white/5`                               |
| Brand/accent red        | `bg-primary`, `text-primary`, `border-primary` | manual red hex values                      |
| Text on top of red      | `text-primary-foreground`                      | `text-white`                               |

Additional rules:

- Use **one background color** for all sections. Sections are separated only by a `border-b` line, never by switching colors.
- Decorative glow: `bg-primary/15` to `bg-primary/20` with `blur-[120px]`.
- Status colors (green/red) must have a `dark:` variant. Example: `border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300`.
- Logo: `dark:brightness-0 dark:invert` (remove it if `BrandLogo` ships its own dark variant).
- Before handing over code, search the file for `white`, `black`, `zinc`, `gray`, and `slate`. If any appear on a surface or text, replace them with tokens.

## 3. Typography

- Heading font: `font-heading`, **medium** weight (not bold/extrabold), `tracking-tighter` for large headings, `tracking-tight` for small ones.
- Section titles: `text-3xl md:text-5xl`. Hero title: `text-4xl sm:text-6xl lg:text-7xl`, `leading-[1.02]`, `text-balance`.
- No uppercase for titles or labels. Use sentence case.
- Small labels/metadata: `font-mono text-xs text-muted-foreground`, prefixed with a red dot `size-1.5 rounded-[2px] bg-primary` (the `SectionTag` component).
- Stats and prices: `font-heading font-medium tracking-tighter`, large size.
- Paragraphs: `leading-relaxed`, max width `max-w-xl` or `max-w-prose`.

## 4. Layout

- Container: `mx-auto max-w-6xl`. Section content padding: `px-6 py-16 md:px-10 md:py-24`.
- **Band**: every section is wrapped in the `Band` component = `<section class="relative scroll-mt-14 overflow-hidden border-b bg-background">` plus an inner column `mx-auto max-w-6xl border-x`. The result is a continuous thin-lined vertical frame running down the whole page.
- Section headings are left-aligned (`SectionHeading`: mono tag, title, description, optional action slot on the right).
- **Shared-border cell grid** for benefits, programs, tutors (Laoshi), and testimonials:
  - wrapper: `overflow-hidden border-t`, containing a grid with the classes `-mb-px -mr-px grid md:grid-cols-3`.
  - cell (Card): `rounded-none border-0 border-b border-r shadow-none transition-colors hover:bg-muted/40`.
  - This pattern is safe for any number of items.
- Hero: two columns (text on the left, 7/12; window card on the right, 5/12), with a 3-cell stats strip using `divide-x` underneath.
- Window card: a `Card` with a title bar containing 3 dots (`bg-muted-foreground/30`) and a mono file name.
- Login page: **full screen**, 50/50 split (`fixed inset-0 grid md:grid-cols-2`). Branding with halftone on the left, form centered on the right (`max-w-md`). The left panel is hidden on mobile.

## 5. Components (prefer shadcn)

Use shadcn components before building custom elements: `Accordion`, `Alert`, `Avatar`, `Badge`, `Button`, `Card`, `Field`, `Input`, `Label`, `Separator`, `Sheet`, `Skeleton`, `Table`, `Textarea`. Install missing ones with `npx shadcn@latest add <name>`.

- Base button: `h-11 rounded-lg px-6 font-medium`. Variants: default (red) for the primary action, `outline` for secondary actions. On the login page, buttons and inputs use `rounded-sm` (square corners, following Neon).
- Badge: `variant="outline"` with `font-mono text-xs font-normal`.
- Table: wrapped in a `Card`, header `bg-muted/50` with mono text, loading state uses `Skeleton`, empty state uses a message row.
- Forms: `Field` + `FieldLabel` + `FieldError`, validated with zod + react-hook-form.
- Mobile menu: `Sheet` with a `SheetClose` on every item.
- Floating WhatsApp: a red pill button at the bottom right (the only pill-shaped element).

## 6. Effects and motion

- Hero decorative background: thin grid lines using `var(--color-border)` with a radial `mask-image`, plus a single red glow.
- Halftone (login): `radial-gradient` dots at 7px, colored with `var(--color-foreground)` and `var(--color-primary)`, with a `mask-image`.
- Keep motion minimal: the `animate-ping` live indicator on the schedule and `transition-colors` on cell hover. No entrance animation on every section.

## 7. Copywriting

- UI copy is in Indonesian, using the informal "kamu" form, short and specific.
- Buttons use clear verbs: "Chat admin via WhatsApp", "Cek jadwal & daftar", "Kirim pertanyaan".
- Error messages explain what went wrong and how to fix it, without excessive apology.

## 8. Code rules

- React + TypeScript + Tailwind v4 + shadcn/ui. Router: `react-router-dom`.
- **No `any`**. Use `unknown` + a type guard (example: `isBenefitIconKey`) and `catch (err: unknown)`.
- Add explanatory comments line by line or per important block (casual Indonesian).
- Business logic (API fetching, auth, CMS, forms) must not change during a UI redesign unless explicitly requested.
- All CMS content must keep going through `useCms()` with safe fallbacks.
- Accessibility: `aria-label` on icon buttons, `aria-hidden` on decorations, visible focus on inputs and buttons.

## 9. Reference files

- `LandingPageThemed.tsx` — the latest landing page implementation (theme tokens).
- `LoginFormThemed.tsx` — the full-screen login implementation (theme tokens).

For any new design, match the patterns, components, and constants (`BTN`, `CELL`, `CELL_GRID`, `Band`, `SectionHeading`, `SectionTag`) from the two files above.

## 10. Pre-delivery checklist

- [ ] No hardcoded colors on surfaces or text (`white`, `black`, `zinc`, `gray`).
- [ ] Looks good in both light and dark mode.
- [ ] Responsive: mobile, tablet, desktop.
- [ ] No `any`; no unused imports.
- [ ] Existing logic and component props are unchanged.
- [ ] shadcn components used before custom elements.
