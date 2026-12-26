# ScholarFlow Design System — "The Academic Curator"

> Extracted from Google Stitch project **MIGRATED COPY of School Management System** (`projects/9048917098682812538`) and its source theme specification (`projects/12674018908939106181`).

---

## 1. Overview & Creative North Star

The Creative North Star for ScholarFlow is **"The Academic Curator."**

Unlike generic management systems that feel cluttered and industrial, this system treats school data as high-end editorial content. It moves away from "grid-of-boxes" fatigue by utilizing **tonal surface layering**, **expansive whitespace**, and a **curated typographic hierarchy**. The aesthetic balances the deep, institutional trust of **Indigo (`#3800b0` / `#4f17e3`)** with the energetic warmth of **Amber-Orange (`#994700` / `#fd852d`)** accents on a soft warm alabaster canvas (`#fcf9f8`).

---

## 2. Color Palette & Semantic Tokens

All tokens below are mapped directly into `apps/web/src/app/globals.css` (as CSS custom properties) and `apps/web/tailwind.config.ts`.

### Brand & Accent Palette

| Token | CSS Variable | Hex | Role & Usage |
| :--- | :--- | :--- | :--- |
| `primary` | `--color-primary` | `#3800b0` | Institutional core: primary CTAs, active nav highlights, headings, brand badges |
| `on-primary` | `--color-on-primary` | `#ffffff` | High-contrast text/icons on primary fills |
| `primary-container` | `--color-primary-container` | `#4f17e3` | Vibrant indigo container, gradient stops, brand avatars |
| `on-primary-container` | `--color-on-primary-container` | `#c4b8ff` | Text/icons over `primary-container` |
| `primary-hover` | `--color-primary-hover` | `#5b1aff` | Hover state for primary interactive elements |
| `primary-fixed` | `--color-primary-fixed` | `#e6deff` | Soft indigo chips, selection highlight, avatar tints |
| `primary-fixed-dim` | `--color-primary-fixed-dim` | `#c9beff` | Subtle indigo accents & badge text on dark indigo |
| `on-primary-fixed` | `--color-on-primary-fixed` | `#1b0062` | Deep indigo text over `primary-fixed` |
| `on-primary-fixed-variant` | `--color-on-primary-fixed-variant` | `#4600d7` | Accent text over `primary-fixed` |
| `secondary` | `--color-secondary` | `#994700` | Warm burnt orange for secondary emphasis & data rings |
| `on-secondary` | `--color-on-secondary` | `#ffffff` | High-contrast text on `secondary` |
| `secondary-container` | `--color-secondary-container` | `#fd852d` | Energetic orange FABs, active mobile nav pills, alert badges |
| `on-secondary-container` | `--color-on-secondary-container` | `#632c00` | High-contrast foreground on `secondary-container` |
| `secondary-fixed` | `--color-secondary-fixed` | `#ffdbc8` | Soft peach icon wells & activity indicators |
| `secondary-fixed-dim` | `--color-secondary-fixed-dim` | `#ffb68a` | Dimmed warm accent |
| `on-secondary-fixed` | `--color-on-secondary-fixed` | `#321300` | Text over `secondary-fixed` |
| `on-secondary-fixed-variant` | `--color-on-secondary-fixed-variant` | `#743500` | Secondary muted warm text |
| `tertiary` | `--color-tertiary` | `#4c3400` | Deep gold/ochre institutional accent |
| `on-tertiary` | `--color-on-tertiary` | `#ffffff` | Text on `tertiary` |
| `tertiary-container` | `--color-tertiary-container` | `#694900` | Dark amber container |
| `on-tertiary-container` | `--color-on-tertiary-container` | `#f7b52d` | Gold text/icons on `tertiary-container` |
| `tertiary-fixed` | `--color-tertiary-fixed` | `#ffdea9` | Warm status chips (Active, Highlight banners) |
| `tertiary-fixed-dim` | `--color-tertiary-fixed-dim` | `#fdbb33` | Amber chart & highlight accent |
| `on-tertiary-fixed` | `--color-on-tertiary-fixed` | `#271900` | Text over `tertiary-fixed` |
| `on-tertiary-fixed-variant` | `--color-on-tertiary-fixed-variant` | `#5f4100` | Overline / caption over `tertiary-fixed` |

### Surface Hierarchy & Neutral Scale

Treat the UI as physical paper layers — **avoid heavy 1px solid borders** and rely on tonal surface shifts instead:

| Tier | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Level 0 (Canvas) | `surface` / `background` / `surface-bright` | `#fcf9f8` | Main viewport warm alabaster canvas |
| Level 1 (Card) | `surface-container-lowest` | `#ffffff` | Elevated cards, data panels, modals |
| Level 1.5 (Sidebar / Alt Row) | `surface-container-low` | `#f6f3f2` | Sidebar backdrop, alternating list rows, subtle hover wells |
| Level 2 (Nested Zone) | `surface-container` | `#f0eded` | Search inputs, nested table headers, recessed wells |
| Level 2.5 (Interactive Pill) | `surface-container-high` | `#eae7e7` | Secondary pill buttons, segmented control inactive tabs |
| Level 3 (Emphasis Well) | `surface-container-highest` / `surface-variant` | `#e5e2e1` | Track backgrounds, subtle dividers, chart baselines |
| Dimmed Canvas | `surface-dim` | `#dcd9d9` | Pressed neutral states |
| Inverse | `inverse-surface` / `inverse-on-surface` / `inverse-primary` | `#303030` / `#f3f0ef` / `#c9beff` | Tooltips, toast notifications |

### Typography & Semantic Status Colors

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `on-surface` / `on-background` | `#1b1b1b` | Primary headings & readable body text |
| `on-surface-variant` | `#484456` | Subtitles, secondary labels, table metadata |
| `text-muted` | `#94a3b8` | Placeholders, disabled labels |
| `outline` | `#797488` | Explicit accessibility borders & input icons |
| `outline-variant` | `#c9c3d9` | Ghost borders (used at 15%–30% opacity) |
| `border-subtle` | `#e2e8f0` | Optional hairline structural dividers |
| `error` / `on-error` | `#ba1a1a` / `#ffffff` | Destructive actions, critical alerts |
| `error-container` / `on-error-container` | `#ffdad6` / `#93000a` | Error banners & alert icon badges |
| `success` / `success-container` | `#10b981` / `#ecfdf5` | Positive attendance trends, paid invoices, active states |

---

## 3. Typography

- **Font Family:** `Plus Jakarta Sans` (loaded via `next/font/google` as `--font-plus-jakarta-sans` for `headline`, `body`, and `label`).
- **Base Size:** `16px` (`1rem`), **Scale Ratio:** `1.25` (Major Third).

| Level | Size | Weight | Line Height | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | `48px` (`3rem`) | `800` / `700` | `1.15` | `-0.025em` | Hero executive summaries |
| `display-md` | `36px` (`2.25rem`) | `800` | `1.2` | `-0.02em` | KPI figures & welcome headers |
| `headline-lg` | `30px` (`1.875rem`) | `800` | `1.25` | `-0.02em` | Page titles (`Welcome back, Admin!`) |
| `headline-md` | `24px` (`1.5rem`) | `700` | `1.3` | `-0.015em` | Section headers |
| `title-lg` | `20px` (`1.25rem`) | `700` | `1.3` | `-0.01em` | Card titles, chart headers |
| `title-md` | `16px` (`1rem`) | `600` | `1.4` | `0` | Sub-card titles, nav group titles |
| `body-md` | `16px` (`1rem`) | `400` | `1.5` | `0` | Standard prose & form copy |
| `body-sm` | `14px` (`0.875rem`) | `500` | `1.5` | `0` | Table cells, sidebar nav labels, inputs |
| `label-sm` | `12px` (`0.75rem`) | `600` | `1.4` | `0.02em` | Badges, status chips, metadata |
| `label-xs` | `10px` (`0.625rem`) | `700` | `1.4` | `0.08em` | Uppercase overlines & chart axes |

---

## 4. Spacing, Radii & Elevation

### Spacing Scale (8px Baseline Grid)

- `xs`: `4px` (`0.25rem`)
- `sm`: `8px` (`0.5rem`)
- `md`: `16px` (`1rem`)
- `lg`: `24px` (`1.5rem`) — standard card padding & grid gutter
- `xl`: `32px` (`2rem`) — page horizontal margin & major section gaps (`space-y-8`)

### Border Radii

- **Inputs & Chips:** `rounded-xl` (`12px`) to `rounded-full` (`9999px` for global search bars & segmented tabs)
- **Cards & Panels:** `rounded-card` (`1rem` / `16px`) or `rounded-card-lg` (`1.5rem` / `24px`)
- **Icon Containers:** `rounded-2xl` (`16px`) or `rounded-full`
- **Floating Bottom Nav (Mobile):** `rounded-t-[2rem]` (`32px`)

### Elevation & Depth

- **Tonal Layering First:** Place `surface-container-lowest` (`#ffffff`) cards on `surface` (`#fcf9f8`) canvas instead of dark borders.
- **Ghost Border Fallback:** When a boundary is needed for accessibility, use `outline-variant` at `15%–30%` opacity (`border-outline-variant/25`).
- **Ambient Shadow (`shadow-ambient`):** `0 12px 36px -4px rgba(56, 0, 176, 0.06), 0 4px 12px -2px rgba(27, 27, 27, 0.04)` — tinted with `primary`/`on-surface`, never pure black.
- **Floating Shadow (`shadow-floating`):** `0 20px 48px -8px rgba(56, 0, 176, 0.14), 0 8px 16px -4px rgba(27, 27, 27, 0.06)` — used for modals, drawers, and FABs.
- **Glassmorphism (`.glass-surface`):** `rgba(255, 255, 255, 0.82)` with `backdrop-filter: blur(16px)` for sticky headers, dropdowns, and mobile nav bars.

---

## 5. Component & Motion Guidelines

### Core Components

- **Primary Button:** Solid `bg-primary` (or gradient `from-primary to-primary-container`) with `text-on-primary`, `rounded-full` or `rounded-xl`, subtle hover lift and inner glow.
- **Secondary Action Button:** `bg-secondary-container text-on-secondary-container` (high-value CTAs like *Add Student*, *Export*, FABs) or `bg-surface-container-high text-on-surface` (neutral secondary actions).
- **Inputs & Search Bars:** Borderless recessed `bg-surface-container` (`rounded-full` for global search, `rounded-xl` for forms). On focus, shifts to `bg-surface-container-lowest` with a `2px` ghost focus ring (`ring-2 ring-primary/25`).
- **Cards & Lists:** Avoid heavy horizontal divider lines; separate items with vertical spacing (`gap-4`) or subtle tonal hover (`hover:bg-surface-container-low/60`).
- **Status Chips:** Pill-shaped (`rounded-full`) using semantic fixed containers (`tertiary-fixed`, `primary-fixed`, `secondary-fixed`, `success-container`, `error-container`).

### Motion Physics (Framer Motion)

- **Micro-interactions (`150ms ease-out`):** Hover states, button presses (`scale: 0.97`), focus rings, clear buttons.
- **Page & Section Transitions (`240ms`, cubic-bezier `[0.22, 1, 0.36, 1]`):** Subtle `8px–12px` vertical slide + opacity fade.
- **Drawers & Modals (Spring physics):** `stiffness: 380`, `damping: 32`, `mass: 0.8` for snappy, zero-jank overlays.
- **List Stagger:** `staggerChildren: 0.04` for directories, stat grids, and filtered results.
