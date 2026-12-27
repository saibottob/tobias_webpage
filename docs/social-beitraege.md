# LinkedIn- und X-Beiträge auf der Website

**Status:** entschieden (Dezember 2026)
**Entscheid:** Die Blogseite zeigt ausgewählte LinkedIn-Beiträge als eigene Karten mit Datum, Titel, Text und Link (`/blogs/#linkedin`). Es wird nichts von LinkedIn oder X eingebettet oder geladen. Seit dem Redesign vom Dezember 2026 ersetzt das die früheren LinkedIn-Embeds auf der Startseite.

## Ausgangslage

Die Idee war, die letzten Beiträge von LinkedIn und X direkt auf der Website zu zeigen. Geprüft wurden offizielle Einbettungen, Drittanbieter-Widgets, die X-Profil-Timeline und eigene Karten aus einer Datendatei.

## Geprüfte Varianten

### Offizielle Einbettung einzelner LinkedIn-Posts (bis Dezember 2026 im Einsatz)

- Für einzelne **öffentliche** Beiträge bietet LinkedIn einen Einbettungscode an. Der Embed lädt Inhalte von LinkedIn und kann Cookies bzw. vergleichbare Technologien des Anbieters auslösen.
- Für ein **persönliches Profil** gibt es keine offizielle, öffentlich nutzbare Timeline oder API, die die neuesten Beiträge automatisch liefert. Der Zugriff auf die LinkedIn-API ist auf Partnerprogramme beschränkt.
- Eine automatische, offizielle Feed-Lösung für ein persönliches Profil ist damit nicht verfügbar. Deshalb werden ausgewählte Beiträge manuell im Feld `posts` von `src/_data/social.json` gepflegt.

### Widget eines Drittanbieters (verworfen)

- Widgets wie EmbedSocial, Elfsight oder Curator.io können Social-Posts sammeln und darstellen.
- Nachteile: laufende Kosten, ein fremdes Skript auf jeder Seite, zusätzliche Datenschutzfragen und eine Abhängigkeit von einem weiteren Dienst. Die Anbindung an persönliche Profile ist zudem oft nicht offiziell abgesichert und kann bei Änderungen der Plattformen ausfallen. Diese Variante wird nicht verwendet.

### Profil-Timeline von publish.x.com (verworfen)

- X stellt weiterhin einen Timeline-Einbettungscode bereit. Die offizielle Timeline lädt ein Skript von X und kann Cookies setzen.
- Im Test blieb die Timeline auf der Seite leer: Ohne Anmeldung erscheint kein Inhalt, sondern höchstens ein Anmeldehinweis. Eine Anmeldung kann auf einer öffentlichen Website nicht hinterlegt werden.
- Deshalb wurde die X-Einbettung vollständig entfernt. Es gibt keinen X-Tab und kein Skript von X mehr. Der X-Link auf der Kontaktseite führt direkt zum Profil.

### Eigene Karten aus einer Datendatei (umgesetzt)

- Karten mit Datum, Titel, Text und Link laden keine fremden Inhalte, setzen keine Cookies und passen sich dem hellen und dunklen Design an.

## Umsetzung

- `src/blogs.html` enthält den Abschnitt «Zuletzt geteilt» mit den drei neuesten LinkedIn-Einträgen aus dem Feld `posts` von `src/_data/social.json`.
- Die Profil-Links (LinkedIn, X, Instagram, Facebook) liegen im Feld `profiles` derselben Datei und erscheinen auf der Kontaktseite; ein neues Netzwerk braucht nur einen Eintrag.
- Die Gestaltung liegt in `src/css/pages.css` (`.linkedin-card`).
- Die Datenschutzerklärung hält fest, dass keine Inhalte sozialer Netzwerke eingebettet werden.

## Beiträge pflegen

Neuen LinkedIn-Beitrag oben im Feld `posts` von `src/_data/social.json` ergänzen:

```json
{
  "platform": "LinkedIn",
  "date": "2026-12-01",
  "title": "Kurzer Titel",
  "text": "Ein bis zwei Sätze Zusammenfassung.",
  "url": "https://www.linkedin.com/posts/..."
}
```

Danach:

1. `date` im Format `YYYY-MM-DD` prüfen.
2. Nur öffentliche Beitrags-URLs verwenden.
3. Die drei neuesten Einträge erscheinen auf der Blogseite, ältere dürfen stehen bleiben.
4. `npm run build` ausführen und `/blogs/#linkedin` prüfen.

X-Beiträge werden nicht eingebunden. Das Profil ist auf der Kontaktseite verlinkt.

## Datenschutz

- Beim Besuch der Website entsteht keine Verbindung zu LinkedIn oder X, erst beim Klick auf einen Link.
- Die Datenschutzerklärung hält das fest und verlinkt die Datenschutzbestimmungen der Anbieter.
