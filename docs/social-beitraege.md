# LinkedIn- und X-Beiträge auf der Website

**Status:** entschieden (Dezember 2026)
**Entscheid:** Die Startseite zeigt ausgewählte LinkedIn-Beiträge als offizielle LinkedIn-Embeds in kompakter Höhe und drei Spalten. X wird **nicht** eingebettet: Die offizielle Timeline bleibt ohne Anmeldung leer, und eine Anmeldung lässt sich für Besucherinnen und Besucher der Website nicht hinterlegen. X ist deshalb nur über die Profil-Links im Footer und auf der Kontaktseite erreichbar.

## Ausgangslage

Die Idee war, die letzten Beiträge von LinkedIn und X direkt auf der Website zu zeigen. Geprüft wurden offizielle Einbettungen, Drittanbieter-Widgets, die X-Profil-Timeline und eigene Karten aus einer Datendatei.

## Geprüfte Varianten

### Offizielle Einbettung einzelner LinkedIn-Posts

- Für einzelne **öffentliche** Beiträge bietet LinkedIn einen Einbettungscode an. Der Embed lädt Inhalte von LinkedIn und kann Cookies bzw. vergleichbare Technologien des Anbieters auslösen.
- Für ein **persönliches Profil** gibt es keine offizielle, öffentlich nutzbare Timeline oder API, die die neuesten Beiträge automatisch liefert. Der Zugriff auf die LinkedIn-API ist auf Partnerprogramme beschränkt.
- Eine automatische, offizielle Feed-Lösung für ein persönliches Profil ist damit nicht verfügbar. Deshalb werden ausgewählte Beiträge manuell im Feld `posts` von `src/_data/social.json` gepflegt und einzeln eingebettet.

### Widget eines Drittanbieters (verworfen)

- Widgets wie EmbedSocial, Elfsight oder Curator.io können Social-Posts sammeln und darstellen.
- Nachteile: laufende Kosten, ein fremdes Skript auf jeder Seite, zusätzliche Datenschutzfragen und eine Abhängigkeit von einem weiteren Dienst. Die Anbindung an persönliche Profile ist zudem oft nicht offiziell abgesichert und kann bei Änderungen der Plattformen ausfallen. Diese Variante wird nicht verwendet.

### Profil-Timeline von publish.x.com (verworfen)

- X stellt weiterhin einen Timeline-Einbettungscode bereit. Die offizielle Timeline lädt ein Skript von X und kann Cookies setzen.
- Im Test blieb die Timeline auf der Seite leer: Ohne Anmeldung erscheint kein Inhalt, sondern höchstens ein Anmeldehinweis. Eine Anmeldung kann auf einer öffentlichen Website nicht hinterlegt werden.
- Deshalb wurde die X-Einbettung vollständig entfernt. Es gibt keinen X-Tab und kein Skript von X mehr. Der X-Link im Footer und auf der Kontaktseite führt direkt zum Profil.

### Eigene Karten aus einer Datendatei (verworfen)

- Karten mit Text, Datum und Link waren als Fallback gedacht.
- Sie wurden wieder entfernt, weil sie neben den LinkedIn-Embeds eine andere Formation haben und der Abschnitt dadurch unruhig wirkte. Der Abschnitt zeigt nur noch einheitliche LinkedIn-Embeds.

## Umsetzung

- `src/index.html` enthält den Abschnitt «Zuletzt geteilt» ohne Tabs. Er zeigt ausschliesslich LinkedIn-Embeds.
- Die drei neuesten Einträge aus dem Feld `posts` von `src/_data/social.json` mit einer LinkedIn-Activity-ID werden als offizielle Embeds ausgegeben. Die Embed-URL wird mit dem Filter `linkedinEmbed` aus der öffentlichen Beitrags-URL erzeugt.
- Die Embeds sind bewusst kompakt (460 px hoch, mobil 400 px) und stehen in drei Spalten. Die Höhe wurde reduziert, die Breite der Embeds bleibt unverändert; der Embed scrollt bei langen Beiträgen intern.
- Einträge ohne öffentliche LinkedIn-URL mit Activity-ID werden nicht angezeigt. Für den Abschnitt nur öffentliche LinkedIn-Beitrags-URLs erfassen.
- Die Profil-Links (LinkedIn, X, Instagram, Facebook) liegen im Feld `profiles` von `src/_data/social.json`. Footer und Kontaktseite rendern sie über das gemeinsame Include `_includes/social-links.html`; ein neues Netzwerk braucht nur einen Eintrag in `profiles` und ein Icon unter `src/assets/images/`.
- Die Gestaltung liegt in `src/css/components.css` bei «LinkedIn embeds».
- Die Datenschutzerklärung weist auf die eingebetteten LinkedIn-Inhalte und die möglichen Cookies hin und hält fest, dass von X keine Inhalte eingebettet werden.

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
3. Prüfen, ob die URL eine Activity-ID enthält (`...activity-<id>-...`). Daraus erzeugt der Build die Embed-URL. Einträge ohne Activity-ID werden nicht angezeigt.
4. `title` dient als Titel des Embeds und für die Barrierefreiheit.
5. Die Liste auf drei aktuelle Einträge begrenzen. Auf der Startseite werden die drei neuesten angezeigt.
6. `npm run build` ausführen und die Startseite prüfen.

X-Beiträge werden nicht mehr eingebunden. Das Profil ist im Footer und auf der Kontaktseite verlinkt.

## Datenschutz

- Die LinkedIn-Embeds werden geladen, sobald der Abschnitt auf der Startseite sichtbar wird (`loading="lazy"`). Dabei stellt der Browser eine Verbindung zu LinkedIn her; LinkedIn kann Cookies setzen.
- Von X werden keine Inhalte eingebettet. Eine Verbindung zu X entsteht erst beim Klick auf einen Profil-Link.
- Die Datenschutzerklärung nennt beide Fälle und verlinkt die Datenschutzbestimmungen der Anbieter.
- Die Aussage zur cookiefreien Statistik von GoatCounter bleibt korrekt: GoatCounter selbst setzt keine Cookies. Die eingebetteten Social-Inhalte sind davon getrennt.
