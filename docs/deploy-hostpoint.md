# Deploy auf Hostpoint

Ein Push auf `main`, der Website-Dateien (z. B. unter `src/` oder `lib/`) oder den Deploy-Workflow ändert, baut die Seite und lädt nur den Build-Output per FTPS hoch. Derselbe Ablauf lässt sich unter **Actions** manuell starten. Änderungen nur an dieser Anleitung lösen keinen Deploy aus.

Wie dieser Workflow mit den Forgejo-Workflows (KI-Issues, PR-Vorschau, GitHub-Sync) zusammenspielt, steht in [`docs/ci-deployment.md`](ci-deployment.md).

## Build

Im Repository-Root:

```bash
npm ci
npm run build
```

`npm run build` führt Eleventy aus und prüft danach den Output in `dist/` auf fehlende `alt`-Texte, doppelte IDs und tote interne Links. Bei echten Fehlern bricht der Build ab, bevor etwas hochgeladen wird. Externe Links erzeugen nur Warnungen. Der Output steht in `dist` (in `.eleventy.js` als `output: "dist"` festgelegt). Dieser Ordner steht in `.gitignore` und ist nicht im Repository. `npm start` ist nur der lokale Dev-Server; `npm run check` prüft ein bereits gebautes `dist/` ohne erneuten Build.

Node ist im Workflow auf Version 22 gesetzt. Eleventy 3.1.2 verlangt Node 18 oder neuer. Installiert wird exakt über `package-lock.json` (`npm ci`).

## Secrets eintragen

Repository **saibottob/tobias_webpage** → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.

Vier Secrets, genau diese Namen. Die Werte selbst stehen nur in GitHub, nicht in dieser Anleitung und nicht im Repo.

| Name | Was hineinkommt |
| --- | --- |
| `FTP_SERVER` | FTP-Hostname aus dem Hostpoint Control Panel |
| `FTP_USERNAME` | FTP-Benutzername |
| `FTP_PASSWORD` | FTP-Passwort dieses Benutzers |
| `FTP_SERVER_DIR` | Ordner der Website nach dem FTP-Login, nicht der übergeordnete Ordner `www/` |

`www/` enthält mehrere Domains. `FTP_SERVER_DIR` muss der Unterordner der einzelnen Website sein. Der Workflow lehnt `www` und `/www` ab. In FileZilla ist der richtige Ordner daran zu erkennen, dass darin `index.html` und die Blogposts liegen. Der Workflow wechselt in diesen Ordner. Gibt es ihn nicht, bricht der Lauf ab und legt nichts an.

## Dry-Run

**Actions** → **Website bauen und zu Hostpoint deployen** → **Run workflow** → **Dry-Run** anhaken.

Der Lauf baut die Seite, verbindet sich und listet die Dateien samt Zielpfad. Er schreibt nichts. Zugangsdaten erscheinen nicht im Log. Ein Push auf `main` ist immer ein echter Upload.

Sichere Reihenfolge beim ersten Mal:

1. Diesen Pull Request mergen, solange die vier Secrets noch fehlen. Der automatische Lauf stoppt dann vor dem Upload.
2. Die Secrets anlegen.
3. Den Workflow manuell mit Dry-Run starten und die Dateiliste prüfen.
4. Danach einmal manuell ohne Dry-Run starten, oder auf den nächsten Push warten.

Wenn die Secrets schon vor dem Merge existieren, lädt der Merge sofort wirklich hoch.

## Was der Upload tut und was nicht

- Protokoll: explizites FTPS auf Port 21 (`AUTH TLS`), Steuer- und Datenverbindung verschlüsselt. Das Zertifikat des Hostnamens wird geprüft. `FTP_SERVER` muss zum Zertifikat passen.
- Hochgeladen wird nur der Inhalt von `dist`, in den Zielordner hinein, nicht in einen Unterordner `dist`.
- Es werden vier Dateien gleichzeitig hochgeladen: zuerst `assets/`, `css/` und `js/`, danach die Seiten und alles Übrige. Bricht der Upload ab, verweist so keine neue Seite auf fehlende Dateien.
- Der ganze Lauf hat ein Zeitlimit von 45 Minuten. Scheitert er, lässt er sich unter **Actions** mit **Re-run jobs** wiederholen.
- Gleichnamige Dateien werden überschrieben. Dateien, die nur auf dem Server liegen (`.htaccess`, Statistiken, andere Domains, manuell hochgeladene Dateien), bleiben.
- Es gibt kein `--delete` und kein `dangerous-clean-slate`. Ein Blogpost, der aus dem Repo verschwindet, bleibt online, bis er in FileZilla gelöscht wird.
- Ein falscher, aber vorhandener Zielordner wird überschrieben. `www/` allein enthält die anderen Domains und wird vom Workflow abgelehnt. Vor dem ersten echten Lauf den Dry-Run machen und im Log prüfen, dass der Pfad der Website-Ordner ist und ein bekannter Blogpost vorkommt.
