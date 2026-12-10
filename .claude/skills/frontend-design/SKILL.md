---
name: frontend-design
description: Use when creating or restyling a page, component or diagram of this presentation site.
---

- Follow the application's look: the color tokens in `src/styles/global.css` are copied from `provision-fondos/apps/web/src/styles.css`. Use the token utilities (`bg-surface`, `text-muted`, `border-line`), never raw hex colors.
- Frame: top bar like the application's login screen, navy sidebar like its navigation. Add a page by adding it to the `groups` list in `src/layouts/Base.astro`.
- Style with Tailwind utilities. Put a rule in `global.css` only for content that repeats on every page (headings, tables).
- The site is projected: readable sizes, one idea per section, diagrams before text.
- Light and dark must both read well; focus must stay visible; respect reduced motion.
- Page changes use Astro's `<ClientRouter />`: scripts run once, so set up the DOM on `astro:page-load` and use delegated listeners. Consult the `astro-docs` MCP server before using an Astro API.
- UI text in Spanish; code and comments in English. Code excerpts come only from `bun run extract`.
