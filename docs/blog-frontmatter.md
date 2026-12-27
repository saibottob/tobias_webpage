# Frontmatter für Blogposts

Neue Beiträge liegen unter `src/blog/YYYY-MM-DD-slug.md`. Das Datum im Dateinamen entspricht dem Feld `date`. Die URL kommt ausschliesslich aus `permalink`; eine Umbenennung der Datei ändert die URL deshalb nicht.

```yaml
---
layout: layouts/blogpost.html
title: Titel des Beitrags
date: 2026-10-25
updated: 2026-11-02
description: "Ein eigener Text mit 120 bis 160 Zeichen für Suche, Social Cards und den Feed."
permalink: "/blog/slug/"
image: /assets/images/blogposts/bild.jpg
# graphic: lora-funk
# imageWidth: 2000
# imageHeight: 1333
tags: blog
kategorie: Technik
---
```

## Konventionen

- **Dateiname** — `YYYY-MM-DD-slug.md`. Das Datum entspricht `date`; der Slug darf vom Permalink abweichen.
- **description** — immer in doppelten Anführungszeichen. So bleiben Sätze mit Doppelpunkten, Kommas oder anderen YAML-Sonderzeichen eindeutig. Jede Seite braucht einen eigenen Text mit 120–160 Zeichen; der Build prüft Länge und Eindeutigkeit der erzeugten Meta-Descriptions.
- **kategorie** — immer genau eine dieser Schreibweisen verwenden: `Technik`, `Gesellschaft`, `Innovation`, `Nachhaltigkeit`, `Perspektiven`. Das ist die Anzeige-Schreibweise; der Build warnt bei unbekannten oder nicht normiert geschriebenen Kategorien (`warnUnknownBlogCategories` in `lib/warnings.js`). `Politik` wird nur noch aus älteren Beiträgen als `Gesellschaft` angezeigt, für neue Beiträge gilt `Gesellschaft`.
- **permalink** — fest setzen und beim Umbenennen von Dateien unverändert lassen. Die URL unter `/blog/…` darf sich nicht ändern.

## Felder

- **title**, **date**, **permalink**, **tags: blog** — nötig, damit der Beitrag im Blog und im Feed erscheint. `date` ist das Veröffentlichungsdatum (`article:published_time`, JSON-LD `datePublished`).
- **description** — Meta-Description, Open Graph, Twitter, JSON-LD und Feed-Zusammenfassung. Sie muss 120–160 Zeichen lang und seitenweit eindeutig sein; fehlt sie oder passt die Länge nicht, schlägt der Build-Check fehl.
- **image** — Pfad ab der Site-Wurzel, zum Beispiel `/assets/images/blogposts/bild.jpg`. Wird als Titelbild (entfällt, wenn der Text selbst mit einem Bild beginnt), `og:image`/`twitter:image` und JSON-LD-Bild verwendet. Fehlt das Feld, warnt der Build; ausgegeben wird dann `/assets/images/hero-image.jpg`.
- **graphic** — optional. Name einer animierten Grafik aus `src/_includes/graphics/blog/` ohne Endung, zum Beispiel `lora-funk`. Sie ersetzt im Beitrag das Titelbild; `image` bleibt das Bild für Listen und Social Media.
- **updated** — optional, letzte inhaltliche Änderung als `YYYY-MM-DD`. Setzt `article:modified_time`, JSON-LD `dateModified` und `lastmod` in der Sitemap. Ohne Feld gilt `date`.
- **imageWidth** und **imageHeight** — optional. Nur gemeinsam gesetzt überschreiben sie die Bildgrösse, die der Build sonst aus der Datei liest (`og:image:width` / `og:image:height`). Ist die Datei nicht lesbar und keine Masse angegeben, entfallen die beiden Tags; der Build bricht nicht ab.
- **kategorie** — optional. Der Wert wird normalisiert und als `article:section` ausgegeben. Gültige Werte und Anzeigenamen: siehe [Kategorien](#kategorien).

## Kategorien

Diese Werte sind für `kategorie` vorgesehen. Die Schreibweise ist egal, der Build normalisiert auf den Anzeigenamen (erster Buchstabe gross, übrige klein):

| Wert | Anzeige |
| --- | --- |
| `technik` | Technik |
| `gesellschaft` | Gesellschaft |
| `innovation` | Innovation |
| `nachhaltigkeit` | Nachhaltigkeit |
| `perspektiven` | Perspektiven |

`politik` (auch `Politik`) wird als `Gesellschaft` angezeigt. Massgebend ist `normalizeCategory` in `lib/categories.js`; der Filter `displayCategory` in `lib/filters.js`, die Blogkarten und die Kategorie-Pills verwenden dieselben Anzeigenamen. Diese Tabelle ist die einzige Referenz für gültige Kategorien und ihre Anzeigenamen.

Der Atom-Feed steht unter `/feed.xml`. Jede Seite verlinkt ihn im Head mit `<link rel="alternate" type="application/atom+xml">`.
