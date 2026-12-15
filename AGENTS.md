# Learn Hyrax design rules

These rules apply to the Next.js app in `src/`. Design tokens live in `src/app/globals.css` (`@theme`) and primitives in `src/components/ui/`; use them instead of raw hex values.

## Typography

- Load fonts through `next/font/google` in `src/app/layout.tsx`: **Inter Tight** 600/700 for headings, **Inter** 400/500/600 for body copy and UI, and **Source Code Pro** 400/500 for code, file names and small mono labels. Set `display: "swap"`. Do not add other families, CSS imports or runtime Google Fonts requests. (The certificate PDF keeps its own embedded fonts.)
- `--font-display`, `--font-sans` and `--font-mono` in `src/app/globals.css` point at those variables. Type sizes for marketing pages are tokens (`text-display-lg`, `text-headline-lg`, `text-headline-md`, `text-mono-sm`, plus `-mobile` variants).
- Left-aligned, balanced headings; body copy 17–18 px with line-height near 1.6. Section eyebrows are small uppercase mono labels in royal blue (`.eyebrow`). Keep homepage copy short: one idea per section, one line per card.

## Visual style (Hyrax AI Academy design, Dec 2026)

- Background off-white `#F8F9FB` (`paper`) with white panels (`surface`); deep navy `#0B132B` (`primary`/`ink`) for text, primary buttons and the dark band; royal blue `#1D4ED8` (`secondary`) for links, hovers and focus rings. Yellow `#FBBC0E`, green `#15803D` and coral `#E63946` are small flat accents only (badges, week tags, icon discs, geometric shapes), never for body text on white.
- Crisp corners (2–6 px), hairline `outline-variant` borders, 2 px navy borders for emphasis. No shadows. Preserve the official Hyrax wordmark and mark paths.
- No gradients, glass or blur treatments, glowing effects, stock robot/brain/circuit imagery, emoji bullets, or sparkle icons. Photos are greyscale. Vary section layouts instead of repeating rows of three identical cards.
- Never present generated or stock images as real students, results or product screens; label UI illustrations as illustrations. Never add testimonials, student numbers or reviews that Hyrax has not supplied.
- Apply this design to new public, auth, dashboard, and certificate UI. Follow existing accessibility patterns, including focus states, readable contrast, and mobile layouts.

## Next.js

Read the relevant guide in `node_modules/next/dist/docs/` before changing Next.js APIs when that directory is available in the installed version. This repository currently uses Next.js 15; do not assume another Next.js version has the same API.

## Product rules

- One flagship course: Personal AI Agents Masterclass. No video lesson placeholders; live class recordings are shown separately from lessons.
- Show all times in West Africa Time with `src/lib/time.ts` and all money with `formatNaira` from `src/lib/money.ts` (amounts are stored in kobo).
- Every page and server action checks the user on the server (`src/lib/guards.ts`). Never rely on hidden buttons or middleware alone.
