# Newsletter und E-Mail-Abonnement

**Status:** entschieden (Dezember 2026)
**Entscheid:** Die Website betreibt **keinen E-Mail-Newsletter**. Der Blog bleibt über den Atom-Feed unter `/feed.xml` abonnierbar; es werden weiterhin keine E-Mail-Adressen für einen Versand gesammelt. Sollte sich die Ausgangslage ändern, ist **Buttondown** der gewählte Anbieter. Die bestehende Feed-Umsetzung bleibt unverändert.

## Ausgangslage

- Der Blog erscheint unregelmässig, etwa ein bis zwei Beiträge pro Monat. Ein separater Newsletter-Rhythmus wäre ein zusätzlicher redaktioneller Termin.
- Der Atom-Feed enthält bereits den vollständigen Inhalt jedes Beitrags. Wer ihn abonniert, verpasst nichts.
- Die Website ist bewusst datensparsam: keine Cookies für die Seite selbst, kein Kontaktformular, keine Newsletter-Anmeldung, keine fremden Skripte ausser den eingebetteten LinkedIn-Beiträgen.
- Die Seite «Blog abonnieren» und der Footer erklären den Feed und bieten eine Kopierfunktion für die Feed-Adresse an.
- Es gibt keinen Verteiler und kein Konto bei einem Newsletter-Anbieter. Für einen E-Mail-Versand müsste zuerst eine neue Abhängigkeit mit eigener Datenschutz- und Betriebsverantwortung aufgebaut werden.

## Anforderungen an eine mögliche Lösung

1. Anmeldung mit **Double-Opt-in** und einem **Abmeldelink** in jeder E-Mail.
2. Einbindung in die statische Website **ohne fremdes Skript** – ein normales HTML-Formular (POST) oder ein Link genügt.
3. **Kein Tracking** von Öffnungen und Klicks, mindestens aber abschaltbar.
4. Nachvollziehbarer **Datenstandort** und eine Auftragsbearbeitung, die mit dem Schweizer Datenschutzgesetz vereinbar ist.
5. Ergänzung der **Datenschutzerklärung** mit Zweck, Anbieter, Datenstandort, Aufbewahrung und Abmeldung.
6. **Kleiner Pflegeaufwand**: Der Versand soll automatisch aus dem Feed erfolgen oder in wenigen Minuten pro Beitrag erledigt sein.
7. Keine Änderung an der statischen Architektur (Eleventy, Hostpoint, kein Serverprozess).

## Geprüfte Anbieter

Preise und Funktionsumfang ändern sich; die Angaben sind eine Orientierung, kein Angebot. **Stand der Preis- und Funktionsangaben: Dezember 2026**, zusammengestellt aus den öffentlich zugänglichen Preis- und Funktionsseiten der Anbieter; Angaben ohne Gewähr. Vor einer Umsetzung sind die aktuellen Konditionen und die Datenschutzunterlagen des Anbieters erneut zu prüfen.

| Anbieter | Modell und Kosten | Datenstandort | Double-Opt-in / Abmeldung | Einbindung ohne fremde Skripte | Tracking | Bewertung |
| --- | --- | --- | --- | --- | --- | --- |
| **Buttondown** | US-Dienst; kostenlos bis 100 Abonnenten, danach ca. 9 USD/Monat | USA | Double-Opt-in standardmässig; Abmeldelink in jeder Mail | Ja: schlichtes HTML-Formular per POST; zusätzlich RSS-to-E-Mail | Öffnungs- und Klick-Tracking standardmässig aus | Technisch am besten passend; Datenübermittlung in die USA muss offengelegt und vertraglich abgesichert werden. |
| **MailerLite** | EU-Dienst (Litauen); kostenloser Tarif für kleine Listen, danach ca. 10–20 USD/Monat | EU | Double-Opt-in und Abmeldelink | Teilweise: Formular-Embed meist mit MailerLite-JavaScript; ein reines POST-Formular ist weniger gut dokumentiert | Abschaltbar | Datenschutzfreundlicher Datenstandort, aber mehr Widget- und Skriptabhängigkeit. |
| **Brevo** | EU-Dienst (Frankreich); kostenlos 300 E-Mails/Tag, danach gestaffelt | EU | Double-Opt-in und Abmeldelink | Teilweise: Formulare und Widgets, oft mit JavaScript | Abschaltbar | Grosszügiges Freivolumen, für einen kleinen Blog aber überdimensioniert und komplexer in der Einrichtung. |
| **Mailchimp** | US-Dienst; kostenlos bis 500 Kontakte und 1'000 Mails/Monat, danach ab ca. 13 USD/Monat | USA | Double-Opt-in und Abmeldelink | Nein: die üblichen Formulare laden ein Skript von Mailchimp | Standardmässig aktiv, nur eingeschränkt abschaltbar | Verbreitet, aber Tracking und Datenstandort passen nicht zur datensparsamen Ausrichtung. |
| **Substack** | US-Plattform; kostenlos, bei bezahlten Abos 10 % Provision | USA | Double-Opt-in und Abmeldelink | Nein: eigene Publikation statt Formular in der bestehenden Website | Aktiv | Der Blog würde auf eine fremde Plattform ausgelagert; das widerspricht der eigenständigen statischen Website. |
| **Feedrabbit / Follow.it** | Feed-to-E-Mail ohne eigenen Verteiler; kostenlos bzw. Freemium | Anbieterabhängig, ausserhalb der Schweiz | Durch den Anbieter, nicht durch uns kontrollierbar | Ja: nur ein Link nötig | Anbieterabhängig | Niederschwellig, aber kein eigener Verteiler und keine Kontrolle über Zustellung, Daten und Abmeldung. |
| **Listmonk** (selbst gehostet) | Open Source; Software kostenlos, aber Server, SMTP und Wartung kosten Zeit und Geld | Eigener Server | Double-Opt-in und Abmeldung selbst umzusetzen | Ja: eigenes Formular und eigene API | Selbst kontrollierbar | Maximale Kontrolle, aber für einen statisch gehosteten Blog unverhältnismässiger Betriebsaufwand. |

**Datenschutz im Vergleich:** MailerLite und Brevo bearbeiten die Daten in der EU und sind damit für Schweizer Nutzerinnen und Nutzer am einfachsten einzuordnen. Buttondown bietet die beste technische Passung, verlangt aber eine Offenlegung und vertragliche Absicherung für die Übermittlung in die USA. Mailchimp und Substack fallen wegen des standardmässig aktiven Trackings und des Datenstandorts aus. Bei Feedrabbit und Follow.it ist die Rolle als Verantwortlicher unklar, weil die Anmeldung ausserhalb der eigenen Website stattfindet. Listmonk wäre datenschutzrechtlich am saubersten, scheitert aber am Betriebsaufwand.

## Automatischer Versand aus dem Feed oder eigene Ausgaben

**Automatisch aus `/feed.xml`:** Der Anbieter prüft den Feed und verschickt neue Einträge. Das passt zum bestehenden Workflow, weil der Feed bereits den vollständigen Beitrag enthält. Der Aufwand pro Beitrag bleibt klein; dafür gibt es keinen eigenen Begrüssungstext und keine Kontrolle über Betreff und Zeitpunkt. Doppelte oder verspätete Zustellungen sind möglich, wenn ein Beitrag nachträglich geändert wird.

**Von Hand geschriebene Ausgaben:** Jeder Beitrag bekommt eine separate E-Mail mit Einleitung, Betreff und Versandzeitpunkt. Das ist persönlicher, kostet aber bei jedem Beitrag zusätzliche Zeit und wird bei unregelmässigem Publikationsrhythmus schnell zur Pflichtübung.

Für den Fall einer späteren Umsetzung ist der automatische Versand aus dem Feed die erste Wahl: Er erhält den bestehenden Rhythmus und den geringen Pflegeaufwand. Ein manueller Versand wäre nur für ausgewählte Beiträge sinnvoll.

## Entscheid und Begründung

Die Website bleibt **ohne E-Mail-Newsletter**. Ausschlaggebend sind:

- **Verhältnismässigkeit:** Bei einem bis zwei Beiträgen pro Monat und einem bereits vollständigen Feed ist der zusätzliche Nutzen eines Newsletters klein.
- **Datenschutz:** Kein Verteiler bedeutet keine E-Mail-Adressen, keine Anmeldelogs, keine Abmeldeprozesse und keine zusätzliche Auftragsbearbeitung. Die Datenschutzerklärung bleibt einfach und die Aussage «ohne Newsletter» auf der Website bleibt korrekt.
- **Keine fremden Skripte:** Die Seite bleibt eine reine statische Website. Ein Formular eines Anbieters wäre eine zusätzliche Abhängigkeit, die bei einem Ausfall oder einer Preiserhöhung betroffen wäre.
- **Pflegeaufwand:** Ein Newsletter braucht nicht nur den Versand, sondern auch Anmeldungen, Bestätigungen, Abmeldungen, Löschbegehren und die laufende Kontrolle des Anbieters. Das steht in keinem Verhältnis zum erwarteten Zusatznutzen.

**Falls später doch umgesetzt:** Buttondown, weil es Double-Opt-in und Abmeldung standardmässig mitbringt, Tracking standardmässig ausgeschaltet lässt und sich per einfachem HTML-Formular ohne fremdes Skript in die statische Seite einbinden lässt. Die Datenübermittlung in die USA ist vor der Anmeldung in der Datenschutzerklärung offenzulegen und vertraglich abzusichern. Der Versand würde automatisch aus `/feed.xml` erfolgen.

## Datenschutzerklärung

Die Datenschutzerklärung hält im Abschnitt «Newsletter und E-Mail-Abonnement» ausdrücklich fest, dass kein Newsletter betrieben wird und dass keine E-Mail-Adressen für einen Versand gesammelt werden.

Bei einer späteren Einführung eines Newsletters wären mindestens zu ergänzen:

- Zweck der Bearbeitung (Versand neuer Blogbeiträge)
- Name und Adresse des Anbieters sowie der Datenstandort
- Rechtsgrundlage und freiwillige Anmeldung
- Double-Opt-in und der Abmeldelink in jeder E-Mail
- Aufbewahrungsdauer und Löschung nach der Abmeldung
- Hinweis auf die Rechte nach dem Datenschutzgesetz und der Kontakt für Löschbegehren

## Pflegeaufwand und Rhythmus

- **Heute:** Kein laufender Aufwand. Der Feed wird beim Build automatisch erzeugt.
- **Bei einer späteren Umsetzung:** Einmalige Einrichtung (Konto, Formular, Datenschutzerklärung, Testanmeldung) und danach pro Beitrag höchstens eine Kontrolle des automatischen Versands. Der Rhythmus bleibt der Blog-Rhythmus; eine separate Newsletter-Ausgabe ist nicht vorgesehen.
- **Überprüfung:** Wenn der Blog regelmässig erscheint, die Feed-Abonnentenzahl stagniert und mehrere Leserinnen und Leser ausdrücklich einen E-Mail-Versand wünschen, wird der Entscheid erneut geprüft.

## Nicht Teil dieses Entscheids

- Eine Anmeldung direkt auf der Website oder ein Formular bei einem Anbieter wird nicht umgesetzt.
- Es werden keine E-Mail-Adressen erhoben, gespeichert oder an Dritte übermittelt.
- Die bestehenden Feed-Funktionen (Kopieren der Feed-Adresse, XML-Ansicht, Footer-Link) bleiben unverändert.
