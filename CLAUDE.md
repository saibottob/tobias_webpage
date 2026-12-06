# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Tobias Gatschet's Personal Website** - A modern, static website built with Eleventy (11ty), featuring a portfolio, blog, and professional information. The site uses a professional FDP-Switzerland color scheme (primary blue #003da5, accent gold #f4c300).

## Quick Start Commands

```bash
# Start development server with live reload (default port 8080)
npm start

# Build for production (outputs to dist/)
npx eleventy
```

## Project Architecture

### Directory Structure

```
src/
├── index.html                 # Homepage
├── aboutme.html              # About me/CV page with experience timeline
├── blogs.html                # Blog listing page
├── politics.html             # Politics/views page
├── contact.html              # Contact page
├── _includes/
│   ├── layouts/
│   │   ├── base.html         # Main layout wrapper (nav + footer)
│   │   └── blogpost.html     # Blog post template
│   ├── basenavigation.html   # Navigation component
│   └── footer.html           # Footer component
├── _data/                    # Global data (site, social, education, skills, build)
├── blog/                     # Blog posts (Markdown files with frontmatter)
├── experience/               # Experience entries (Markdown, tags: experience)
├── css/
│   ├── variables.css         # Design tokens (colors, spacing, etc.)
│   ├── global.css            # Global styles and navigation
│   ├── home.css              # Homepage hero and blog cards
│   ├── aboutme.css           # About page timeline styling
│   ├── blogs.css             # Blog listing page
│   ├── contact.css           # Contact page
│   ├── politics.css          # Politics page
│   └── footer.css            # Footer styling
├── js/                       # JavaScript files
└── assets/                   # Images and static files

.eleventy.js                  # Eleventy configuration
dist/                         # Built output (git-ignored)
```

### Key Technical Choices

**Eleventy with Nunjucks**: Uses Nunjucks templating engine for flexible template composition. All templates support Nunjucks syntax even HTML and Markdown files.

**Collections**:

- `blog` - Blog posts tagged with `tags: blog`, sorted by date (newest first)
- Data-driven collections can be added to `.eleventy.js`

**Data Sources**:

- `src/experience/*.md` - Werdegang-Einträge mit `tags: experience`, gelesen über `collections.experience` (sortiert nach `startDate`, neueste zuerst)
- `_data/social.json` - Social profile links (`profiles`, used by footer/contact via `_includes/social-links.html`) and manually curated LinkedIn posts (`posts`) for the homepage social embeds; see `docs/social-beitraege.md`
- `_data/site.json` - Site metadata (URL, author, language, Feed-Titel, GoatCounter-ID); Social-Profil-Links liegen in `_data/social.json` (`profiles`)
- `_data/build.js` - Build-Datum: `build.year` (Jahr im Footer-Copyright, wird bei jedem Build neu gesetzt) und `build.date` (ISO-Zeitstempel des Builds)
- Markdown frontmatter - Each markdown file's YAML front matter becomes `post.data.*`

**Template Hierarchy**:

1. Page templates (HTML/MD) use `layout: layouts/base.html`
2. Base layout includes navigation and footer
3. Blog posts use `layout: layouts/blogpost.html`

## Design System

### Colors (CSS Variables)

- Primary: `--color-primary: #003da5` (FDP Blue)
- Primary Dark: `--color-primary-dark: #002d7d`
- Accent: `--color-accent: #f4c300` (FDP Gold)
- Background: `--color-bg: #ffffff`
- Light Background: `--color-bg-light: #f8f9fa`
- Text: `--color-text: #1a1a1a`
- Text Secondary: `--color-text-secondary: #666`

### Spacing System

- `--spacing-xs: 0.5rem` through `--spacing-2xl: 4rem`

### Common Patterns

- Hero sections use gradient: `linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 100%)`
- Section titles have underline: pseudo-element with `--color-accent` background
- Cards have left border: `border-left: 4px solid var(--color-primary)`, change to accent on hover

## Common Development Tasks

### Adding a Blog Post

1. Create file: `src/blog/YYYY-mm-dd-slug.md`
2. Add frontmatter:

```yaml
---
layout: layouts/blogpost.html
title: Post Title
date: 2025-04-18
updated: 2025-04-20 # optional; sonst gilt date für modified_time, dateModified und Sitemap-lastmod
description: Short description
permalink: "/blog/slug/"
image: /assets/images/blogposts/image.png
tags: blog
kategorie: technik # gültige Werte und Anzeigenamen: docs/blog-frontmatter.md
---
```

3. Write content in Markdown below frontmatter

Felder, `updated` und die SEO-Ausgabe: `docs/blog-frontmatter.md`.

### Adding a Social Post

Edit `src/_data/social.json` and add a new entry at the top of the `posts` array:

```json
{
  "platform": "LinkedIn",
  "date": "2026-12-01",
  "title": "Short title",
  "text": "One or two sentences as fallback text.",
  "url": "https://www.linkedin.com/posts/..."
}
```

The homepage shows the three newest LinkedIn posts with an activity ID as official LinkedIn embeds (compact height, three columns). Use only public post URLs with an activity ID; entries without one are skipped. X is not embedded because its timeline stays empty without login. X is only linked in the footer and on the contact page. Social profile links live in `social.profiles` and are rendered by `_includes/social-links.html`; only that data entry and an icon are needed for a new network. Details: `docs/social-beitraege.md`.

### Adding Experience Entry

Create a Markdown file in `src/experience/` with frontmatter:

```yaml
---
layout: layouts/experience.html
title: Company Name
period: Start - End
startDate: YYYY-MM-DD
year: 2025
position: Your Role
description: What you did
permalink: /experience/company-name/
tags: experience
xpTechnologies:
  - Technology
xpSkills:
  - Skill
---
```

Entries are automatically sorted by `startDate` (newest first).

### Styling a New Page

1. Create `src/pages/newpage.html` with frontmatter and use `{% include "pagehead.html" %}` with a `pagehead` object (`eyebrow`, `title`, optional `lead`/`accent`/`tall`) for the page header
2. Create `src/css/newpage.css`
3. Import in layout or reference via frontmatter
4. Use CSS variables for consistency

### Adding Navigation Items

Edit `src/_includes/basenavigation.html` - add `<li>` to the `<ul>` in `.nav-links`

## Important Implementation Details

### About-Me Timeline

- Hero section is very large (380px portrait, 3.5em title)
- Timeline items use year markers (blue circles) for milestone years
- Experience data lives as Markdown files in `src/experience/`
- Timeline renders `collections.experience` newest-to-oldest (sorted by `startDate`)

### Responsive Design

- Mobile breakpoint: 768px
- Small mobile breakpoint: 480px
- Navigation transforms to burger menu on mobile with full-screen overlay
- Footer is compact (50px height) with 28px white social icons

### CSS Organization

- `variables.css` first (imported by global.css)
- `global.css` handles nav, footer, body styles
- Page-specific CSS files for hero, cards, layouts
- No CSS framework - vanilla CSS with modern features (Grid, Flexbox, CSS Variables)

## Git Workflow Notes

- Main branch: `main` (production); it is mirrored between Forgejo and GitHub in both directions (`sync-github.yml`)
- The AI factory and PR previews run on Forgejo, the deploy runs on GitHub Actions
- Deploy is automatic: a push on `main` touching website paths builds the site and uploads `dist` to Hostpoint
- Details: [CI und Deployment](#ci-und-deployment), `docs/ci-deployment.md`, `docs/deploy-hostpoint.md`

## CI und Deployment

Two CI systems run side by side. The full description (triggers, secrets, labels, sync direction) is in `docs/ci-deployment.md`; this is the summary:

| Workflow | System | Trigger | Effect |
| --- | --- | --- | --- |
| `deploy-website.yml` | GitHub | Push on `main` with changes under `src/`, `lib/`, `.eleventy.js`, `package*.json` or the workflow itself; manual run with optional dry-run | `npm ci` + `npm run build`, FTPS upload of `dist` to Hostpoint |
| `ai-issue.yml` | Forgejo | Label `ai-ready` on an issue, `/ai <text>` comment in a PR (owner only), merge of an `ai/issue-*` PR | AI implements on branch `ai/issue-<n>`, opens a PR, tests with `TEST_CMD` |
| `preview.yml` | Forgejo | PR opened, updated, reopened, closed | Builds and serves the PR at `http://<pi>:8080/_pr/<id>` |
| `sync-github.yml` | Forgejo | Push on `main`, daily 03:17 UTC, manual | Mirrors `main` between Forgejo and GitHub, both directions |

The four Forgejo files are thin wrappers around reusable workflows in `tobiasga/code-factory@main`; the logic (including label transitions) lives there, not in this repo.

**Labels** (set on the Forgejo issue): `ai-ready` starts the bot immediately (the whole issue text is the prompt, so only set it when the issue is complete), `ai-working` while running, `ai-done` after PR merge and issue close, `ai-failed` when the run gave up (e.g. tests not green after `AI_MAX_ROUNDS`).

**Variables/Secrets (names only)**

- Forgejo — Settings → Actions: variables `AI_MODEL`, `TEST_CMD`, `AI_MAX_ROUNDS`, `PREVIEW_CMD`, `PREVIEW_DIR`, `SYNC_GITHUB_REPO`; secret `GH_SYNC_TOKEN`
- GitHub — Settings → Secrets and variables → Actions: secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_SERVER_DIR` (see `docs/deploy-hostpoint.md`)
- In this repo `TEST_CMD` should be `npm ci && npm run build` and `PREVIEW_DIR` `dist`; `package.json` has no real `test` script, so the factory default `npm test` fails.

Locally run the same check as CI:

```bash
cd webseite_2024   # symlink to the repo root
npm ci && npm run build
```

## Notes for Next Sessions

- **Recent redesign (April 2025)**: Complete FDP Switzerland color scheme implementation, modern hero sections, and footer redesign. Future work should maintain this cohesive design language.
- **Experience data**: Markdown-based in `src/experience/`; add `tags: experience` and a `startDate` so the entry appears in the timeline.
- **Image references**: Portrait uses `/assets/images/Portrait.jpg` - should be user-swappable
- **Mobile menu**: Uses fixed positioning overlay on small screens - test carefully when modifying

## Redesign (Sept 2026)

Dark, technical redesign on the same FDP palette (tokens in `src/css/variables.css`, all styles in `src/css/site.css`; old per-page CSS removed).
- **Animation libs are self-hosted**: `.eleventy.js` copies three.js, Anime.js (v4) and Motion (vanilla; Framer Motion is React-only) from `node_modules` to `dist/vendor/`. `base.html` has an importmap for `three` and `animejs`.
- `src/js/site.js` (module): enthält nur Importe und den Start der Module. Pro Funktionsbereich ein Modul (`nav.js`, `scroll.js`, `theme.js`, `reveal.js`, `hero-text.js`, `timeline.js`, `glow.js`, `blog-filter.js`, `copy-link.js`, `hero-canvas.js`); `dom.js` bündelt DOM-Helfer und `prefers-reduced-motion`. Fehler in einem Modul werden zentral geloggt, ohne die übrigen Module zu blockieren. `src/js/hero.js`: Three.js energy-flow network, only loaded on the homepage (`#hero-canvas`), skipped with `prefers-reduced-motion`.
- Mobiles Menü: Escape schliesst es, Tab/Shift+Tab bleiben im Menü (Burger + Links), beim Schliessen geht der Fokus zum Burger zurück. Im geschlossenen Zustand sind die Links per `visibility: hidden` aus der Tab-Reihenfolge.
- Blog cards are one partial: `_includes/blogcard.html` (expects `post`, optional `featured`).
- No per-page CSS flags anymore; new pages only need `layout: layouts/base.html`.
