# AGENTS.md

This file provides guidance to all coding agents (AI factory, Claude Code and others) working with code in this repository.

## Project Overview

**Tobias Gatschet's Personal Website** – a static website built with Eleventy (11ty) 3, Nunjucks and vanilla CSS/JavaScript. It contains the homepage, a portfolio/CV page with a timeline, a blog, political perspectives, legal pages and contact information. Since the September 2026 redesign the site uses a dark, technical look on the FDP-Switzerland palette (blue `#003da5`, gold `#f4c300`) with a light theme toggle.

The Eleventy project is the repository root (`.eleventy.js`, `package.json`, `src/`, `lib/`). The directory name `webseite_2024/` in this repository is a symlink to the repository root, so both `npm …` in the root and `cd webseite_2024 && npm …` work.

## Testing Rules

These rules apply to every change, by every agent.

1. Run `npm test` before you finish. It runs the unit tests (`test/*.test.js`) and then the full build with the link/HTML checks. The work is not done while it fails.
2. New or changed logic in `lib/` or `src/js/` comes with a unit test in `test/<module>.test.js`. Use only `node:test` and `node:assert/strict`; do not add a test framework.
3. A bug fix first gets a test that fails without the fix.
4. A rule about the generated HTML (required attributes, links, metadata) belongs in `lib/check-site.js`, so that every build enforces it.
5. Never delete, skip or weaken an existing test or check to make the build pass. If a test is wrong because the intended behaviour changed, change it and say why in the PR.
6. Tests are deterministic: no network, no dependence on the current date, files only in a temporary directory that is removed afterwards.
7. Pure content or styling changes (blog posts, texts, CSS) need no new unit test.

## Quick Start Commands

```bash
# Install dependencies exactly as locked
npm ci

# Build for production (Eleventy + link/HTML checks, outputs to dist/)
npm run build

# Unit tests + full build (run this before finishing any change)
npm test

# Only the unit tests
npm run test:unit

# Only run the link/HTML checks against an existing dist/
npm run check

# Also check external links (warnings only, never fails the build)
npm run check:external

# Start the development server with live reload (default port 8080)
npm start

# Same check as CI, using the compatibility symlink
cd webseite_2024 && npm ci && npm run build
```

The GitHub workflow uses Node.js 22. Eleventy 3 itself requires Node.js 18 or newer, but `@11ty/eleventy-img` 7 requires Node.js 22+, so the project now targets Node.js 22. `npm run build` runs Eleventy and then `lib/check-site.js`; `npm test` runs the unit tests and then the full build. The AI factory uses `npm ci && npm test` as `TEST_CMD`; the deploy workflow runs `npm run build`.

## Project Architecture

### Directory Structure

```text
.
├── .eleventy.js               # Eleventy config: input src/, output dist/, collections, filters, vendor copies
├── .github/
│   ├── scripts/deploy-ftps.sh # FTPS upload of dist/ to Hostpoint
│   └── workflows/deploy-website.yml
├── .forgejo/workflows/        # Thin wrappers around tobiasga/code-factory workflows
│   ├── ai-issue.yml
│   ├── preview.yml
│   └── sync-github.yml
├── test/                      # Unit tests (node:test) for lib/ and browser modules
├── lib/                       # Build-time helpers used by .eleventy.js
│   ├── categories.js          # Blog category normalisation and slugs
│   ├── check-site.js          # Link/HTML checks for dist/ (alt, duplicate IDs, dead links)
│   ├── filters.js             # limit, readingTime, date, category filters
│   ├── images.js              # Reads og:image dimensions from src/assets
│   ├── minify-vendor.js       # Minifies the Three.js builds into dist/vendor
│   ├── seo.js                 # Dates, feed updated, sitemap filter, JSON-LD
│   ├── social.js              # LinkedIn embed URL, profile and platform filters
│   ├── structured-data.js     # JSON-LD parsing and Person-schema checks for check-site
│   └── warnings.js            # Build warnings for missing metadata / unknown categories
├── src/
│   ├── index.html             # Homepage: hero, pillars, latest posts, LinkedIn embeds, CTA
│   ├── aboutme.html           # About me, experience timeline, education, skills
│   ├── blogs.html             # Blog listing with category filter and search
│   ├── politics.html          # Political perspectives
│   ├── contact.html           # Contact page with e-mail copy and social links
│   ├── datenschutz.html       # Privacy policy
│   ├── impressum.html         # Imprint
│   ├── 404.html               # Not-found page
│   ├── feed.njk               # Atom feed at /feed.xml
│   ├── sitemap.xml.njk        # Sitemap at /sitemap.xml
│   ├── robots.txt
│   ├── _data/
│   │   ├── build.js           # build.year and build.date, evaluated on every build
│   │   ├── education.json     # Certificates and events for the about page
│   │   ├── site.json          # URL, author, language, feed metadata, GoatCounter ID
│   │   ├── skills.json        # Skill chips on the about page
│   │   └── social.json        # Social profiles and curated LinkedIn posts
│   ├── _includes/
│   │   ├── layouts/
│   │   │   ├── base.html      # Main layout: SEO head, nav, footer, vendor scripts
│   │   │   ├── blogpost.html  # Blog post template with sharing and related posts
│   │   │   └── experience.html# Experience detail template
│   │   ├── basenavigation.html
│   │   ├── blogcard.html      # Single blog card (expects `post`, optional `featured`)
│   │   ├── footer.html
│   │   ├── jsonld-blogpost.html
│   │   ├── pagehead.html      # Reusable subpage header (expects `pagehead`)
│   │   ├── social-links.html  # Profile links shared by footer and contact page
│   │   └── icons/rss.html
│   ├── blog/                  # Blog posts (Markdown, `tags: blog`)
│   ├── experience/            # Experience entries (Markdown, `tags: experience`)
│   ├── css/
│   │   ├── variables.css      # Design tokens, dark default and light theme
│   │   ├── base.css           # Reset, Typografie, Accessibility, Reveal
│   │   ├── components.css     # Nav, Buttons, Karten, Embeds, Social-Links, Footer
│   │   ├── pages.css          # Hero, Timeline, Blog, Kontakt-Seiten
│   │   └── fonts.css          # Self-hosted @font-face declarations
│   ├── js/                    # Small ES modules started by site.js
│   └── assets/
│       ├── fonts/             # Self-hosted WOFF2 fonts and OFL licences
│       └── images/            # Portrait, blog images, social icons, favicon
├── docs/                      # Detailed docs for frontmatter, CI, deploy, social posts and the newsletter decision
├── dist/                      # Build output (git-ignored)
└── webseite_2024 -> .         # Compatibility symlink to the repository root
```

### Key Technical Choices

**Eleventy with Nunjucks**: `.eleventy.js` sets `input: "src"`, `includes: "_includes"`, `output: "dist"` and uses Nunjucks for `njk`, `html`, `md` and data files. Templates can therefore use Nunjucks syntax even inside HTML and Markdown.

**Collections**:

- `blog` – all posts tagged `blog`, sorted by date (newest first). The build warns about missing `description`/`image` and non-normalised categories.
- `blogCategories` – categories derived from the actual posts, using the names and slugs from `lib/categories.js`, with a count per category.
- `experience` – all entries tagged `experience`, sorted by `startDate` (newest first).

**Data sources**:

- `src/experience/*.md` – Werdegang entries with `tags: experience`; read through `collections.experience` and sorted by `startDate`.
- `src/_data/social.json` – `profiles` holds the profile links for footer/contact (rendered by `src/_includes/social-links.html`), `posts` holds manually curated LinkedIn posts for the homepage embeds; see `docs/social-beitraege.md`.
- `src/_data/site.json` – site metadata: URL, author, language, feed title/subtitle and GoatCounter ID. Social links are **not** here; they live in `src/_data/social.json`.
- `src/_data/build.js` – `build.year` for the footer copyright and `build.date` as ISO timestamp, recalculated on every build.
- `src/_data/education.json` – certificates and events on the about page.
- `src/_data/skills.json` – skill names rendered as chips on the about page.
- Markdown frontmatter – every Markdown file's YAML front matter becomes `post.data.*` / `page.data.*`.

**Build helpers in `lib/`**: category normalisation, reading time and date filters, image dimensions for Open Graph, SEO/feed/sitemap helpers, LinkedIn embed URL generation and build warnings. `.eleventy.js` registers them as Nunjucks filters; prefer extending these files over duplicating logic in templates. `lib/check-site.js` is the post-build link/HTML checker described under [Build Checks](#build-checks).

**Bildoptimierung**: `@11ty/eleventy-img` läuft als Eleventy-Transform über alle HTML-Ausgaben (bewusst kein Shortcode wie im ursprünglichen Issue vorgeschlagen). Dadurch werden auch bestehende `<img>`-Tags in Karten, Hero und Autorenbox automatisch erfasst. Bilder werden in AVIF, WebP und JPEG (AVIF nur beim Deploy auf GitHub, siehe `lib/image-formats.js`; `IMAGE_FORMATS=full` erzwingt es lokal), in mehreren Breiten und mit `srcset`/`sizes` sowie `width`/`height` ausgegeben; die Varianten landen unter `/assets/images/optimized/` in `dist/` (nicht eingecheckt). Pro Bild lassen sich die Breiten mit `eleventy:widths` steuern, sehr kleine oder bereits optimierte Bilder mit `eleventy:ignore` ausnehmen. Markdown-Bilder erhalten `loading="lazy"` und eine `sizes`-Angabe über die Markdown-It-Konfiguration in `.eleventy.js`. Bei mehreren Breiten sollte ein `sizes`-Attribut gesetzt werden, damit der Browser die passende Variante wählt.

**Layouts and includes**:

1. Top-level pages use `layout: layouts/base.html`, which contains the SEO head, navigation, footer and script setup.
2. Blog posts use `layout: layouts/blogpost.html`, which wraps the base layout.
3. Experience detail pages use `layout: layouts/experience.html`, which also wraps the base layout.
4. `src/_includes/pagehead.html` renders the standard subpage header from a `pagehead` object (`eyebrow`, `title`, optional `lead`, `accent`, `tall`) plus optional pre-rendered `pageheadExtra` HTML.
5. Blog cards are rendered by the single partial `src/_includes/blogcard.html`.

## Design System

All styles live in `src/css/`. `base.html` links `variables.css`, `base.css`, `components.css` and `pages.css` in that order (plus `fonts.css`); the cascade depends on it, so append new rules at the end of the fitting file instead of reordering the links. There are no per-page CSS files and no CSS frontmatter flags anymore.

| File | Contents |
| --- | --- |
| `variables.css` | Design tokens, `:root` defaults and the `[data-theme="light"]` overrides |
| `base.css` | Reset/box model, typography (`.h-display`, `.eyebrow`, `.lead`, …), accessibility helpers (`.skip-link`, `.sr-only`), reveal states and the global responsive basics (`body` font size, `--section-y`, reduced motion) |
| `components.css` | Reusable pieces: buttons, icons, scroll progress, navigation, section header row, blog cards, LinkedIn embeds, social profile links, footer, plus their media queries |
| `pages.css` | Page-specific styles: homepage (hero, pillars), blog index and subscribe block, blog posts, about (timeline, `.cred` cards), experience detail pages, politics, contact, 404, plus their media queries and mobile touch targets |

Each file ends with its own responsive block; the media queries stay next to the rules they belong to. `lib/cache-bust.js` versions every linked stylesheet individually, so a change in `pages.css` does not invalidate `base.css` in the browser cache.

### Colors (CSS Variables)

Dark is the default theme; `:root[data-theme="light"]` overrides the same tokens.

- Primary blue: `--blue: #003da5`
- Dark blue: `--blue-dark: #002d7d`
- Bright blue: `--blue-bright: #2f6bff`
- Accent gold: `--amber: #f4c300`, light gold `--amber-light: #f8d960`
- Accent alias: `--accent` (gold in dark, blue in light)
- Background: `--bg: #040a1c`, raised surface `--bg-raised: #081230`
- Text: `--text: #eef2ff`, mid `--text-mid: #bcc6e0`, muted `--text-muted: #94a1c4`
- Borders and surfaces: `--border`, `--border-strong`, `--surface`, `--surface-hover`

The light theme uses a near-white background (`#f6f8fd`), white raised surfaces and dark blue text. `src/_includes/layouts/base.html` applies the stored theme from `localStorage` before paint; `src/js/theme.js` toggles it and emits `themechange`.

### Typography

- Display: `--font-d: "Barlow Condensed"` (weights 400/600/700/800)
- Body: `--font-b: "DM Sans"` (300–600 plus italic)
- Mono: `--font-m: "JetBrains Mono"`
- Fonts are self-hosted via `src/css/fonts.css` from `src/assets/fonts/`; no Google Fonts or other external font requests.

### Spacing and Layout

- `--spacing-xs` (0.5rem) through `--spacing-2xl` (4rem)
- `--section-y`, `--gutter` and `--maxw` control section rhythm and container width
- Radius tokens: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-pill`

### Common Patterns

- Hero sections use a dark gradient/glow over `--bg`, with gold and outline text accents (`.accent`, `.outline`).
- Section headings use the display font and an `.eyebrow` label above them.
- Cards use `--surface`, `--border` and hover states with `--accent`.
- Buttons are `.btn` plus `.btn--primary`; `.link-arrow` and `.arrow` mark inline calls to action.
- Interactive targets are at least 44 × 44 px on mobile; animations respect `prefers-reduced-motion`.

## Common Development Tasks

### Adding a Blog Post

1. Create `src/blog/YYYY-MM-DD-slug.md`.
2. Add frontmatter:

```yaml
---
layout: layouts/blogpost.html
title: Post Title
date: 2026-10-25
updated: 2026-11-02 # optional; otherwise date is used for modified_time, dateModified and sitemap lastmod
description: "Unique 120–160 character text for search, social cards and the feed."
permalink: "/blog/slug/"
image: /assets/images/blogposts/image.jpg
tags: blog
kategorie: Technik # valid values and display names: docs/blog-frontmatter.md
---
```

3. Write the content in Markdown below the frontmatter.

The filename date should match `date`; the URL comes from `permalink`. `kategorie` is normalised by `lib/categories.js` (`Technik`, `Gesellschaft`, `Innovation`, `Nachhaltigkeit`, `Perspektiven`; older `Politik` is displayed as `Gesellschaft`). Full field reference: `docs/blog-frontmatter.md`.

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

The homepage shows the three newest LinkedIn posts that contain an activity ID as official LinkedIn embeds (compact height, three columns). Use only public post URLs with an activity ID; entries without one are skipped. X is not embedded because its timeline stays empty without login; X is only linked in the footer and on the contact page. Social profile links live in `social.profiles` and are rendered by `src/_includes/social-links.html`; a new network only needs a data entry and an icon under `src/assets/images/`. Details: `docs/social-beitraege.md`.

### Adding an Experience Entry

Create a Markdown file in `src/experience/` with frontmatter:

```yaml
---
layout: layouts/experience.html
title: Company Name
period: Start - End
startDate: YYYY-MM-DD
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

`startDate` is required for sorting; entries are shown newest first. Some older entries also carry `year`, but the templates do not depend on it. The entry appears automatically in the timeline on `/aboutme#werdegang` and gets its own detail page at `permalink`.

### Styling a New Page

1. Create a page in `src/` (for example `src/newpage.html`) with `layout: layouts/base.html` and the usual `title`/`description` frontmatter.
2. For a standard subpage header, set a `pagehead` object and include `pagehead.html`:

```njk
{% set pagehead = {
  eyebrow: "Eyebrow",
  title: "Page title",
  lead: "Optional introduction",
  accent: "optional accent words"
} %}
{% include "pagehead.html" %}
```

3. Add new component styles to `src/css/components.css` and page styles to `src/css/pages.css`; use the tokens from `src/css/variables.css`. Do not create per-page CSS files.
4. If the page should be reachable from the main navigation, add it to `src/_includes/basenavigation.html`.

### Adding Navigation Items

Edit `src/_includes/basenavigation.html` – add an `<li>` to the `<ul class="nav-links">`. Include the `aria-current="page"` condition used by the existing links. The footer navigation is in `src/_includes/footer.html`.

## Important Implementation Details

### About-Me Timeline

- The about hero is a two-column grid with the display headline and `src/assets/images/Portrait.jpg`.
- The timeline renders `collections.experience` newest-to-oldest (sorted by `startDate`).
- The vertical line is animated with Motion via `src/js/timeline.js`; the cards link to the generated experience detail pages.
- Education certificates/events and skill chips come from `src/_data/education.json` and `src/_data/skills.json`.

### JavaScript Modules

`src/js/site.js` is the module entry point and only imports and starts the feature modules. Each feature lives in its own module:

- `nav.js` – mobile menu, focus handling and Escape/Tab behaviour
- `scroll.js` – scroll progress bar and scrolled navigation state
- `theme.js` – dark/light toggle with `localStorage`
- `reveal.js` – Motion-based scroll reveals
- `hero-text.js` – Anime.js hero text animation
- `timeline.js` – timeline line animation
- `glow.js` – pillar cursor glow
- `blog-filter.js` – category filter, search and result count
- `copy-link.js` – copy feed link, e-mail address and article link
- `hero-canvas.js` – loads the Three.js homepage scene when `#hero-canvas` is visible and `saveData` is not set
- `hero.js` – composition entry point for the homepage hero; creates scene, simulation and HUD and starts the animation
- `hero/scene.js` – Three.js scene (renderer, camera, objects, light/dark theme colours, scene updates); covered by `test/hero-scene.test.js`
- `hero/simulation.js` – pure energy-flow simulation (time of day, PV yield, battery, grid import/export, flow levels) without Three.js or DOM access; used by `hero.js` and `hero/scene.js`, covered by `test/hero-simulation.test.js`
- `hero/hud.js` – HUD output and pause button; receives the DOM elements and simulation state as parameters, no global selectors; covered by `test/hero-hud.test.js`
- `hero/text-lines.js` – DOM helper for the hero title line reveal (`hero-text.js`): wraps each `.line` – including the `.line--role` role line added in issue #82 – in an `inline-block` span so wrapped text stays readable; covered by `test/hero-text-lines.test.js`
- `dom.js` – shared DOM helpers and the `prefers-reduced-motion` check

Each module starts independently; an error is logged centrally without blocking the other modules. If a module fails, the central handler removes the `js` class so reveal content stays visible. With `prefers-reduced-motion: reduce`, animations and the Three.js canvas are skipped.

### Vendored Animation Libraries

`.eleventy.js` copies Anime.js v4 and Motion (vanilla) from `node_modules` into `dist/vendor/` and minifies the Three.js builds with esbuild via `lib/minify-vendor.js` (`three.module.min.js` / `three.core.min.js`). `src/_includes/layouts/base.html` contains an import map for `three` and `animejs`; Motion is loaded from the generated `/vendor/motion.js`. Because the files are self-hosted, the site makes no requests to a CDN for them.

### Blog Filter and Cards

The category pills on `/blogs/` are built from `collections.blogCategories`. `src/js/blog-filter.js` filters cards by `data-category` and searches title/description via `data-search`; it also updates the result count, the empty state and the `?kategorie=` URL parameter. The first card is rendered in the featured variant; filtering can promote the first visible card. Cards are rendered only by `src/_includes/blogcard.html` (expects `post`, optional `featured`).

### SEO, Feed and Sitemap

- `base.html` emits canonical URL, Open Graph, Twitter cards, article metadata and blog JSON-LD.
- `src/feed.njk` generates the Atom feed at `/feed.xml`; every page links it in the head.
- `src/sitemap.xml.njk` generates `/sitemap.xml`; pages with `sitemap: false` and `404.html` are excluded.
- `updated` is optional; without it, `date` is used for `dateModified`, `modified_time` and sitemap `lastmod`.
- Missing `description`/`image` or non-normalised categories produce build warnings, not hard failures.
- Images in `src/assets/` are read for Open Graph dimensions by `lib/images.js`.

### Accessibility and Mobile Menu

- A skip link, visible focus styles, ARIA live status messages and reduced-motion support are built in.
- On mobile the navigation becomes a full-screen overlay. Escape closes it, Tab/Shift+Tab stay inside the menu (burger + links), and focus returns to the burger when closing.
- When closed, the links are removed from the tab order with `visibility: hidden`.
- The mobile breakpoint is 768px; additional layout breakpoints around 900/960px handle grids and the about layout.

### Build Checks

`lib/check-site.js` runs after Eleventy as part of `npm run build`. It scans the generated HTML in `dist/` and fails the build on real errors:

- `<img>`, `<input type="image">` and `<area>` without an `alt` attribute
- local `<img>` elements without `width`/`height` (CLS protection); external image URLs are exempt because the Eleventy image transform cannot resolve them
- duplicate `id` values within the same page
- missing or multiple `<h1>` headings; the homepage `h1` must contain the role from `src/_data/site.json` (`jobTitle`)
- missing, non-unique or too short/long (not 120–160 characters) meta descriptions
- invalid JSON-LD and an incomplete or missing `Person` schema on the start and about page (`name`, `jobTitle`, `url` are hard errors; a missing LinkedIn URL in `sameAs` is only a warning, because the profile URL comes from `src/_data/social.json` and is never invented)
- internal links and local resources (`href`, `src`, `srcset`, `poster`, …) that do not resolve to a file in `dist/`
- missing fragment targets such as `/aboutme#werdegang`

External `http(s)` links are checked with `HEAD` requests. They only produce warnings, never a non-zero exit code, so a temporarily unreachable site cannot block a deploy. Because the check needs network access, it runs automatically when `CI` is set; locally use `npm run check:external`. `--no-external` or `CHECK_EXTERNAL_LINKS=0` disables it explicitly. Same-origin absolute URLs (`https://tobias-gatschet.ch/...`) are treated as internal links and checked against `dist/`.

## Git Workflow Notes

- Main branch: `main` (production); it is mirrored between Forgejo and GitHub in both directions by `sync-github.yml`.
- The AI factory and PR previews run on Forgejo; the deploy runs on GitHub Actions.
- Deploy is automatic: a push on `main` touching website paths builds the site and uploads `dist` to Hostpoint.
- Details: [CI und Deployment](#ci-und-deployment), `docs/ci-deployment.md`, `docs/deploy-hostpoint.md`.

## CI und Deployment

Two CI systems run side by side. The full description (triggers, secrets, labels, sync direction) is in `docs/ci-deployment.md`; this is the summary:

| Workflow | System | Trigger | Effect |
| --- | --- | --- | --- |
| `deploy-website.yml` | GitHub | Push on `main` with changes under `src/`, `lib/`, `.eleventy.js`, `package*.json`, the workflow itself or `.github/scripts/deploy-ftps.sh`; manual run with optional dry-run | `npm ci` + `npm run build`, FTPS upload of `dist` to Hostpoint |
| `ai-issue.yml` | Forgejo | Label `ai-ready` on an issue, `/ai <text>` comment in a PR (owner only), merge of an `ai/issue-*` PR | AI implements on branch `ai/issue-<n>`, opens a PR, tests with `TEST_CMD` |
| `preview.yml` | Forgejo | PR opened, updated, reopened, closed | Builds and serves the PR at `http://<pi>:8080/_pr/<id>` |
| `sync-github.yml` | Forgejo | Push on `main`, daily 03:17 UTC, manual | Mirrors `main` between Forgejo and GitHub, both directions |

The three Forgejo files are thin wrappers around reusable workflows in `tobiasga/code-factory@main`; the logic (including label transitions) lives there, not in this repo.

**Labels** (set on the Forgejo issue): `ai-ready` starts the bot immediately (the whole issue text is the prompt, so only set it when the issue is complete), `ai-working` while running, `ai-done` after PR merge and issue close, `ai-failed` when the run gave up (e.g. tests not green after `AI_MAX_ROUNDS`).

**Variables/Secrets (names only)**

- Forgejo — Settings → Actions: variables `AI_MODEL`, `TEST_CMD`, `AI_MAX_ROUNDS`, `PREVIEW_CMD`, `PREVIEW_DIR`, `SYNC_GITHUB_REPO`; secret `GH_SYNC_TOKEN`
- GitHub — Settings → Secrets and variables → Actions: secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_SERVER_DIR` (see `docs/deploy-hostpoint.md`)
- In this repo `TEST_CMD` should be `npm ci && npm test` (unit tests, then build with link/HTML checks) and `PREVIEW_DIR` `dist`.

### Hostpoint Deploy Details

- The upload uses explicit FTPS on port 21 (`AUTH TLS`), with certificate and hostname verification.
- Only the contents of `dist/` are uploaded into the target directory, not a nested `dist` folder.
- `FTP_SERVER_DIR` must be the website subfolder, not the parent `www/` (the script rejects `www` and `/www`).
- Nothing is deleted on the server: no `--delete` and no clean-slate. Files that only exist remotely (e.g. `.htaccess` or manual uploads) stay in place; same-named files are overwritten.
- Documentation-only changes (`docs/`, `test/`, `AGENTS.md`, `CLAUDE.md`, `.forgejo/`) are mirrored but do **not** trigger a deploy.

Locally run the same check as CI:

```bash
cd webseite_2024   # symlink to the repository root
npm ci && npm run build
```

The build output lands in `dist/` (git-ignored). `npm start` is only the local dev server on port 8080. `npm run check` validates an existing `dist/` without rebuilding; add `--external` via `npm run check:external` to include external link warnings.

## Notes for Next Sessions

- **Redesign (September 2026)**: Dark, technical look with the FDP palette, self-hosted fonts/animations, a light theme and JS feature modules. Keep changes consistent with `src/css/variables.css` and the split stylesheets `base.css`, `components.css` and `pages.css`.
- **CSS split (December 2026)**: `site.css` was split into `base.css`, `components.css` and `pages.css` (see [Design System](#design-system)). The split preserves the original rule order per selector; when moving rules between files, move the matching media queries with them.
- **Experience data**: Markdown-based in `src/experience/`; add `tags: experience` and a `startDate` so the entry appears in the timeline.
- **Image references**: The portrait is `/assets/images/Portrait.jpg`; blog images live under `/assets/images/blogposts/`.
- **Mobile menu**: Uses a fixed-position overlay on small screens; test keyboard and Escape behaviour when modifying it.
- **Build checks**: `lib/check-site.js` validates the generated HTML; keep internal links and fragment targets working, and add an `alt` attribute to every content image.
- **Newsletter**: Es gibt bewusst keinen E-Mail-Newsletter; der Blog ist nur per Atom-Feed abonnierbar. Begründung, geprüfte Anbieter und der allfällige Anbieter für eine spätere Umsetzung stehen in `docs/newsletter.md`.
- **More docs**: `docs/blog-frontmatter.md`, `docs/social-beitraege.md`, `docs/newsletter.md`, `docs/ci-deployment.md`, `docs/deploy-hostpoint.md`.
