# CI und Deployment

Zwei CI-Systeme laufen parallel:

- **GitHub Actions** (`.github/workflows/`) — baut die Seite und lädt `dist` per FTPS zu Hostpoint hoch. Das ist der einzige Weg, auf dem die Website produktiv wird.
- **Forgejo** (`.forgejo/workflows/`) — die «Code Factory»: KI bearbeitet Issues, Pull Requests bekommen eine Vorschau, der Standard-Branch wird mit GitHub abgeglichen.

Die Dateien in `.forgejo/workflows/` sind nur schlanke Einstiegspunkte. Die eigentliche Logik liegt in den wiederverwendbaren Workflows von `tobiasga/code-factory@main`. Wer das Verhalten ändern will (Label-Übergänge, Anzahl Runden, Abbruchbedingungen), ändert es dort — nicht in diesem Repository.

## Überblick

| Workflow | Datei | Läuft auf | Auslöser | Ergebnis |
| --- | --- | --- | --- | --- |
| Website bauen und deployen | `.github/workflows/deploy-website.yml` | GitHub | Push auf `main` (nur bei Website-Pfaden), manuell | Build + FTPS-Upload nach Hostpoint |
| AI Issue | `.forgejo/workflows/ai-issue.yml` | Forgejo | Label `ai-ready` auf einem Issue, `/ai`-Kommentar in einem PR, Merge eines `ai/issue-*`-PRs | Branch, PR und Issue-Abschluss durch den Bot |
| PR-Vorschau | `.forgejo/workflows/preview.yml` | Forgejo | PR geöffnet / aktualisiert / wieder geöffnet / geschlossen | Gebaute Vorschau unter `http://<pi>:8080/_pr/<id>` |
| GitHub-Sync | `.forgejo/workflows/sync-github.yml` | Forgejo | Push auf `main`, täglich 03:17 UTC, manuell | `main` wird mit GitHub abgeglichen |

## GitHub: Build und Deploy auf Hostpoint

Der Deploy läuft **nur** bei einem Push auf `main` und **nur**, wenn einer dieser Pfade betroffen ist:

`src/**`, `lib/**`, `.eleventy.js`, `package.json`, `package-lock.json`, `.github/workflows/deploy-website.yml`, `.github/scripts/deploy-ftps.sh`.

Reine Doku-Änderungen (`docs/`, `test/`, `AGENTS.md`, `.forgejo/`) lösen deshalb keinen Deploy aus. Derselbe Ablauf lässt sich jederzeit manuell starten: **Actions** → *Website bauen und zu Hostpoint deployen* → **Run workflow**, optional mit **Dry-Run** (baut und verbindet, lädt aber nichts hoch).

Ablauf im Job: Repository auschecken → Node.js 22 → `npm ci` → `npm run build` → `lftp` installieren → `.github/scripts/deploy-ftps.sh` (FTPS auf Port 21, `AUTH TLS`). `npm run build` führt Eleventy aus und prüft danach den Output in `dist/` (tote interne Links, fehlende `alt`-Texte, doppelte IDs). Bei echten Fehlern bricht der Build vor dem Upload ab; externe Links erzeugen nur Warnungen. Die Concurrency-Gruppe `deploy-hostpoint` verhindert parallele Uploads; ein laufender Deploy wird nicht abgebrochen.

Die vier Secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_SERVER_DIR` müssen in GitHub unter **Settings → Secrets and variables → Actions** gesetzt sein. Werte stehen bewusst nirgends im Repository. Auf dem Server wird nichts gelöscht (kein `--delete`, kein `clean-slate`); gleichnamige Dateien werden überschrieben.

**Vollständige Anleitung inklusive Dry-Run-Reihenfolge: [`docs/deploy-hostpoint.md`](deploy-hostpoint.md).**

## Forgejo: Code Factory

### `ai-issue.yml` — KI bearbeitet Issues

Startet bei drei Ereignissen:

1. **Label `ai-ready`** wird einem Issue gegeben (Forgejo meldet das intern als `label_updated`, der Workflow fängt beides ab).
2. **Kommentar `/ai <Änderungswunsch>`** in einem Pull Request — nur vom Repository-Owner. Inline-Review-Kommentare werden mitgelesen. So lassen sich Nachbesserungen anfordern, ohne ein neues Issue zu öffnen.
3. **Merge eines PRs**, dessen Branch mit `ai/issue-` beginnt — dann schliesst die Factory das zugehörige Issue ab.

Der Bot arbeitet auf einem Branch `ai/issue-<nummer>`, öffnet einen PR, lässt `TEST_CMD` laufen und korrigiert Fehler bis zu `AI_MAX_ROUNDS` Runden lang selbst.

> **Wichtig:** Der gesamte Issue-Text ist der Prompt. Aufgabe, Kontext, «Fertig, wenn»-Kriterien und Testbefehl gehören ins Issue, bevor `ai-ready` gesetzt wird. Ein halb ausgefülltes Issue führt zu einem unbrauchbaren PR.

### `preview.yml` — Vorschau pro Pull Request

Jeder PR wird mit `PREVIEW_CMD` gebaut und das Ergebnis aus `PREVIEW_DIR` unter `http://<pi>:8080/_pr/<id>` ausgeliefert; der Link kommt als PR-Kommentar. Beim Schliessen oder Mergen wird die Vorschau wieder gelöscht. Das ist der schnellste Weg, eine Änderung anzusehen, ohne zu deployen. Der Preview-Runner muss Node.js 22 bereitstellen, da `@11ty/eleventy-img` 7 Node.js 22 voraussetzt; der GitHub-Deploy-Workflow nutzt bereits Node.js 22.

### `sync-github.yml` — Abgleich mit GitHub

Gleicht den Standard-Branch **in beide Richtungen** zwischen Forgejo und GitHub ab. Läuft nach jedem Push/Merge auf `main`, zusätzlich täglich um 03:17 UTC und auf Knopfdruck. Vor jedem Factory-Lauf wird zusätzlich synchronisiert, damit der Bot nicht auf einem veralteten Stand arbeitet.

Braucht die Variable `SYNC_GITHUB_REPO` (`owner/name`) und das Secret `GH_SYNC_TOKEN` (GitHub-Token mit `Contents: read/write`).

## Labels

Diese vier Labels sind die Steuerungsschnittstelle zur Code Factory. Sie werden auf dem Issue in Forgejo gesetzt.

| Label | Bedeutung |
| --- | --- |
| `ai-ready` | **Startschuss.** Wird es gesetzt, beginnt die KI sofort mit der Bearbeitung. Nur setzen, wenn das Issue vollständig beschrieben ist — jede Änderung am Text danach ist ein neuer Lauf. |
| `ai-working` | Der Bot bearbeitet das Issue gerade. Verhindert, dass derselbe Auftrag doppelt startet. |
| `ai-done` | Der Lauf war erfolgreich: PR gemergt, Issue geschlossen. |
| `ai-failed` | Der Lauf ist gescheitert (z. B. Tests nach `AI_MAX_ROUNDS` Runden nicht grün). Das Issue braucht einen Menschen. |

Die Übergänge zwischen den Labels implementiert `tobiasga/code-factory`; die Namen hier sind der Vertrag. Wer den Ablauf Debuggen will, schaut zuerst in den Workflow-Lauf im Forgejo-UI, dann in die Logs des zentralen Workflows.

## Variablen und Secrets (nur Namen)

**Forgejo** — Repository → **Settings → Actions → Variables / Secrets**:

| Name | Art | Zweck |
| --- | --- | --- |
| `AI_MODEL` | Variable (oder Secret) | Modell für die Code Factory |
| `TEST_CMD` | Variable | Testbefehl, den der Bot nach jeder Änderung ausführt (Standard im zentralen Workflow: `npm test`) |
| `AI_MAX_ROUNDS` | Variable | Maximale Korrekturrunden (Standard: 3) |
| `PREVIEW_CMD` | Variable | Build-Befehl für die PR-Vorschau |
| `PREVIEW_DIR` | Variable | Ausgabeverzeichnis der Vorschau |
| `SYNC_GITHUB_REPO` | Variable | GitHub-Repository als `owner/name` für Sync und Factory |
| `GH_SYNC_TOKEN` | Secret | GitHub-Token mit `Contents: read/write` für den Sync |

**GitHub** — Repository → **Settings → Secrets and variables → Actions**:

| Name | Art | Zweck |
| --- | --- | --- |
| `FTP_SERVER` | Secret | FTP-Hostname (Hostpoint) |
| `FTP_USERNAME` | Secret | FTP-Benutzername |
| `FTP_PASSWORD` | Secret | FTP-Passwort |
| `FTP_SERVER_DIR` | Secret | Zielordner der Website nach dem FTP-Login |

Für dieses Repository gehören in `TEST_CMD` `npm ci && npm test` und in `PREVIEW_CMD` `npm run build`. `npm run build` enthält die Link-/HTML-Prüfung; `npm test` führt zuerst die Unit-Tests (`test/`) und dann denselben Build aus. `PREVIEW_DIR` ist `dist`.

## Abläufe

### Nach einem Push auf `main`

1. Im Forgejo-Repo landet der Commit auf `main` (direkt oder über einen gemergten PR).
2. `sync-github.yml` spiegelt `main` nach GitHub.
3. Auf GitHub startet `deploy-website.yml` — **nur** wenn ein Website-Pfad betroffen ist. Dann: `npm ci`, `npm run build`, FTPS-Upload von `dist`.
4. Änderungen an `docs/`, `test/`, `AGENTS.md` oder `.forgejo/` werden gespiegelt, aber nicht deployt. Sie sind sofort im Repository sichtbar, die Website bleibt unverändert.

### Nach dem Setzen von `ai-ready`

1. `ai-issue.yml` startet, synchronisiert vorher den Stand mit GitHub.
2. Der Bot legt `ai/issue-<nummer>` an und setzt `ai-working`.
3. Er implementiert, baut und testet (`TEST_CMD`), korrigiert bis zu `AI_MAX_ROUNDS` Runden.
4. Er öffnet einen PR. `preview.yml` baut eine Vorschau und kommentiert den Link.
5. Review durch einen Menschen. Für Nachbesserungen einen Kommentar `/ai <was geändert werden soll>` schreiben — nur der Owner, damit niemand fremde Läufe startet.
6. Nach dem Merge schliesst die Factory das Issue und setzt `ai-done` (bzw. `ai-failed`, wenn der Lauf aufgegeben hat).
7. Der Merge auf `main` löst Sync und — bei Website-Pfaden — den Deploy aus.

### Manuell

- **Deploy inkl. Dry-Run:** GitHub → Actions → *Website bauen und zu Hostpoint deployen* → Run workflow.
- **Sync erzwingen:** Forgejo → Actions → *GitHub-Sync* → Run workflow.

## Quelle der Wahrheit

- **Code:** `main` ist auf beiden Seiten derselbe Stand; `sync-github.yml` gleicht in beide Richtungen ab. Praktisch entstehen Änderungen im Forgejo (dort laufen AI und Vorschauen) und werden nach GitHub gespiegelt.
- **Deployment:** GitHub ist massgeblich. Nur die GitHub-Actions haben die Hostpoint-Secrets und deployen.
- **Issues:** Die Nummern und Links in den Issue-Texten verweisen auf GitHub (`GitHub #56`). Die AI-Labels werden auf dem Forgejo-Issue gesetzt und von dort zurückgespiegelt.

Konfliktfall: Wenn beide Seiten auf `main` divergieren, gewinnt der Sync-Lauf — im Zweifel den Lauf im Forgejo-Log prüfen und den Stand manuell angleichen, statt beide Branches weiter zu befüllen.

## Lokal prüfen, was die CI prüft

```bash
cd webseite_2024   # Symlink auf das Repository-Root
npm ci
npm run build
```

Das ist derselbe Befehl wie im Deploy-Workflow. `TEST_CMD` verwendet `npm test`, das davor noch die Unit-Tests ausführt. Der Output landet in `dist/` (git-ignoriert). `npm start` ist nur der Dev-Server auf Port 8080.

Die Prüfung lässt sich einzeln ausführen:

```bash
npm run check           # interner Link-/HTML-Check gegen das vorhandene dist/
npm run check:external  # zusätzlich externe Links prüfen (nur Warnungen)
```

Externe Links laufen im Build-Workflow automatisch mit, weil dort `CI` gesetzt ist. Sie können den Build nie rot machen; nicht erreichbare Seiten erscheinen als Warnung. Mit `--no-external` oder `CHECK_EXTERNAL_LINKS=0` werden sie übersprungen.

## Fehlersuche

- **Website unverändert nach dem Push:** Wurde nur Doku geändert? Greift der Pfadfilter? Sonst den GitHub-Actions-Lauf ansehen.
- **Deploy bricht vor dem Upload ab:** Meist fehlt eines der vier `FTP_*`-Secrets, oder `FTP_SERVER_DIR` zeigt auf `www/` statt auf den Website-Unterordner. Siehe [`docs/deploy-hostpoint.md`](deploy-hostpoint.md).
- **`ai-ready` gesetzt, aber nichts passiert:** Label exakt geschrieben? Workflow-Lauf im Forgejo unter Actions prüfen; das zentrale Repository `tobiasga/code-factory` muss erreichbar sein.
- **Build bricht vor dem Upload ab:** Die Ausgabe von `npm run check` lesen. Sie nennt Datei, Zeile und Ursache (fehlendes `alt`, doppelte ID, toter interner Link oder fehlendes Sprungziel). Externe Link-Warnungen sind kein Abbruchgrund.
- **Bot scheitert an den Tests:** `TEST_CMD` prüfen. `npm test` führt die Unit-Tests aus und baut die Seite inklusive Link-/HTML-Prüfung.
- **Vorschau fehlt:** `PREVIEW_CMD`/`PREVIEW_DIR` prüfen; die Vorschau wird beim Schliessen des PRs gelöscht und muss neu gebaut werden.
- **Zwei Systeme, ein Branch:** Nach einem Merge kurz prüfen, ob der GitHub-Sync gelaufen ist, bevor du auf GitHub weiterarbeitest.
