---
layout: layouts/blogpost.html
title: "Gerätekommunikation: Viele Standards, keiner kommt durch"
date: 2026-11-30
description: "Solaranlage, Batterie, Wärmepumpe und Auto sollen zusammenarbeiten. Es gibt viele Kommunikationsstandards, durchgesetzt hat sich im Haus keiner."
permalink: "/blog/geraetekommunikation-energiemanagement/"
image: /assets/images/blogposts/geraetekommunikation-energiemanagement.png
graphic: geraetekommunikation
tags: blog
kategorie: Technik
---

Bei meiner Arbeit binde ich regelmässig Geräte in ein Energiemanagement ein: Wechselrichter, Batteriespeicher, Wärmepumpen und Ladestationen. Fast jedes Mal beginnt es mit derselben Frage: Wie spricht dieses Gerät eigentlich mit der Aussenwelt?

Eigentlich sollte das längst geregelt sein. Standards gibt es tatsächlich viele: Modbus, SunSpec, EEBus, SG-Ready, OCPP, Matter und einige mehr. Durchgesetzt hat sich im Haus aber keiner davon. Viele Hersteller kochen ihr eigenes Süppchen. Für dich heisst das: Dass Solaranlage, Batterie, Wärmepumpe und Auto sauber zusammenarbeiten, ist weniger selbstverständlich, als man denkt.

## Was die Geräte im Haus voneinander wissen müssen

In einem Einfamilienhaus mit PV-Anlage kommen heute schnell fünf Geräte zusammen: Wechselrichter, Batteriespeicher, Wärmepumpe, Wallbox und Stromzähler. Jedes hat seine eigene Steuerung. Damit sie als System funktionieren, braucht es ein Energiemanagement (EMS). Es misst Energie und Leistung der Geräte und am Netzanschluss und steuert sie aktiv, zum Beispiel auf möglichst viel Eigenverbrauch oder tiefe Energiekosten ([SmartGridready](https://smartgridready.ch/ems)).

Dafür muss das EMS zwei Dinge können:

- **Lesen:** Wie viel Strom produziert die PV-Anlage gerade? Wie voll ist die Batterie? Wie viel fliesst am Hausanschluss ins Netz oder aus dem Netz?
- **Steuern:** die Wärmepumpe hochfahren oder drosseln, die Ladeleistung der Wallbox anpassen, die Batterie laden oder entladen.

Wofür das Ganze?

- **Eigenverbrauch:** Solarstrom lohnt sich vor allem dann, wenn du ihn selbst nutzt ([PV-Vergütung im Sinkflug](/blog/pv-verguetung-eigenverbrauch/)). Das klappt nur, wenn Wärmepumpe, Boiler und Auto dann Strom beziehen, wenn die Sonne scheint.
- **Dynamische Tarife:** Ändert sich der Strompreis im Lauf des Tages, muss das EMS die Preise einlesen und die Geräte danach ausrichten. Mehr dazu im nächsten Abschnitt.
- **Lastmanagement:** Laufen Wallbox, Wärmepumpe und Kochherd gleichzeitig, wird der Hausanschluss knapp. Ein EMS kann die Leistung am Netzanschlusspunkt auf einem vorgegebenen Wert halten ([SmartGridready](https://smartgridready.ch/ems), [Recht auf Laden](/blog/recht-auf-laden/)).

**Je mehr Geräte im Haus, desto wichtiger wird eine Kommunikation, auf die man sich verlassen kann.**

## Dynamische Tarife: Was sie dir als Haushalt bringen

Bei dynamischen Tarifen passt sich der Netz- und teilweise auch der Energiepreis der Situation im Netz an, je nach Modell alle 15 Minuten oder jede Stunde. In der Regel sind die Preise am Vortag bekannt ([SmartGridready](https://smartgridready.ch/loesungen/dynamischetarife)). Wer Strom dann bezieht, wenn er günstig ist, zahlt weniger.

Erste Erfahrungen aus der Schweiz gibt es inzwischen. Am ElCom-Forum vom 20. November 2026 haben CKW und EKZ Zahlen vorgestellt ([Netzbetreiberinfo.ch, 23.11.2026](https://netzbetreiberinfo.ch/markt-preise/tarife/elcom-forum-dynamische-tarife-zeigen-erste-wirkung)):

- **CKW** bietet seit Januar 2026 einen dynamischen Netznutzungstarif an. Die Zahl der Kunden ist von 34 im Januar auf 173 im November gestiegen. Rund 70 Prozent der Tarifwechsler zahlen weniger als im Standardtarif, die übrigen rund 30 Prozent mehr. Am meisten sparen lässt sich im Winter, wenn Wärmepumpen gezielt gesteuert werden ([CKW-Präsentation](https://www.elcom.admin.ch/dam/de/sd-web/88hdix69qjCw/Pr%C3%A4sentation%20Thomas%20Reithofer%2C%20CKW.pdf)).
- **EKZ** haben 110 Anlagen von Januar bis September 2026 untersucht. 69 davon kamen günstiger weg als im Standardtarif, 41 bezahlten mehr ([EKZ-Präsentation](https://www.elcom.admin.ch/dam/de/sd-web/-gXirOZrsvcG/Pr%C3%A4sentation%20Daniel%20Bucher%2C%20EKZ.pdf)).

Noch ist das eine Nische. Das Angebot wächst aber: Auch die BKW hat ein dynamisches Modell publiziert. Für 2027 sind weitere Angebote angekündigt oder Tarifdaten veröffentlicht, etwa von Energie Thun, AEW, EW Höfe, AIL und Primeo Netz ([Netzbetreiberinfo.ch](https://netzbetreiberinfo.ch/markt-preise/tarife/elcom-forum-dynamische-tarife-zeigen-erste-wirkung)).

Ob sich ein Wechsel für dich lohnt, hängt davon ab, was in deinem Haus steuerbar ist. Laut EKZ und CKW ist die automatische Steuerung über ein EMS entscheidend, vor allem bei Wärmepumpe, Elektroauto, Boiler oder Batterie. Bei einer PV-Anlage ohne Batterie ist der Nutzen oft begrenzt, weil die günstigen Zeiten im Sommer mit der eigenen Produktion zusammenfallen ([Netzbetreiberinfo.ch](https://netzbetreiberinfo.ch/markt-preise/tarife/elcom-forum-dynamische-tarife-zeigen-erste-wirkung)). Das EMS liest den Tarifplan des nächsten Tages ein und plant den Betrieb der Geräte danach ([SmartGridready](https://smartgridready.ch/loesungen/dynamischetarife)).

**Ein dynamischer Tarif bringt dir nur etwas, wenn deine Geräte das Preissignal verstehen und sich steuern lassen.** Genau da hapert es oft an der Kommunikation.

## Die gängigen Schnittstellen im Überblick

| Schnittstelle | Typisch bei | Stärke | Grenze |
|---|---|---|---|
| **Modbus** (RTU / TCP) | Wechselrichter, Batterie, Zähler, Wärmepumpe | einfach, offen, seit Jahrzehnten verbreitet | regelt nur den Transport; die Registerbelegung legt jeder Hersteller selbst fest |
| **SunSpec Modbus** | PV-Wechselrichter, Speicher | einheitliche Registerbelegung auf Basis von Modbus, lizenzfrei | vor allem in der PV-Welt; Herstellererweiterungen möglich |
| **EEBus** | Wärmepumpe, Wallbox, Speicher, EMS | offen, geräteübergreifend, mit Zertifizierung | Gerät und EMS müssen dieselben Use Cases unterstützen |
| **SG-Ready** | Wärmepumpe | zwei Schaltkontakte, robust und leicht verständlich | nur wenige feste Betriebszustände, keine Messwerte |
| **SmartGridready** | Geräte, EMS, Gebäude, Tarife (Schweiz) | beschreibt bestehende Schnittstellen einheitlich, auch für bereits verbaute Geräte | junger Ansatz, Fokus Schweiz |
| **KNX** | Gebäudeautomation: Licht, Storen, Heizung | offen, über 500 Hersteller | Planung und Inbetriebnahme mit eigener Software (ETS) |
| **Hersteller-Cloud-APIs** | fast alle Gerätetypen | oft schnell verfügbar, viele Daten | abhängig von Internet und Hersteller |
| **OCPP** | Wallbox ↔ Lademanagement | offen, weit verbreitet | Versionen 1.6 und 2.0.1 sind nicht kompatibel |
| **ISO 15118** | Auto ↔ Ladestation | Grundlage für bidirektionales Laden | Auto und Ladestation müssen es beide können |
| **Matter** | Smart Home | seit Version 1.4 auch Solar, Batterien, Wärmepumpen und Boiler | im Energiebereich noch jung |

**Modbus** ist der Klassiker. Die Modbus Organization beschreibt das 1979 von Modicon entwickelte Protokoll als De-facto-Standard ([Modbus Organization](https://www.modbus.org/faq)). Es läuft über eine serielle Leitung (meist RS485, «RTU») oder über das Netzwerk («TCP») ([Modbus Organization](https://www.modbus.org/modbus-specifications)). Modbus legt fest, wie Register gelesen und geschrieben werden. Welche Zahl in welchem Register steht, also etwa Batteriestand oder Ladeleistung, bestimmt der Hersteller. Darum heisst «Gerät spricht Modbus» noch lange nicht, dass ein EMS es versteht.

**SunSpec** setzt genau hier an. Die SunSpec Alliance hat 2009 eine einheitliche Registerbelegung für Wechselrichter auf Basis von Modbus geschaffen und sie seither auf weitere dezentrale Anlagen wie Speicher erweitert. Die Spezifikationen sind lizenzfrei ([SunSpec Alliance](https://sunspec.org/modbus/)). Gleichzeitig sind herstellerspezifische Erweiterungen vorgesehen ([SunSpec Alliance](https://sunspec.org/modbus/)).

**EEBus** will eine gemeinsame Sprache für Wärmepumpen, Wallboxen, Speicher, PV, Haushaltsgeräte und EMS sein. Technisch besteht es aus dem Protokoll SHIP, dem Datenmodell SPINE und darauf aufbauenden Use Cases, etwa für die Begrenzung der Leistung. Die Spezifikationen sind kostenlos, Geräte lassen sich zertifizieren ([EEBus Initiative](https://www.eebus.org/eebus-overview/)). Nicht jedes Gerät muss jeden Use Case unterstützen. Welche es umsetzt, entscheidet der Hersteller ([EEBus Initiative](https://www.eebus.org/wp-content/uploads/2023/04/20220506-EEBUS-Communication-Interface-White-Paper_May-2022_FINAL.pdf)). Eine Funktion klappt darum nur dort, wo Gerät und EMS denselben Use Case umsetzen.

**SG-Ready** ist ein Label des deutschen Bundesverbands Wärmepumpe (BWP). Die Wärmepumpe bekommt über zwei Schaltkontakte (SG1 und SG2) einen von drei oder vier festen Betriebszuständen (je nach Variante) vorgegeben: zum Beispiel Leistung begrenzen, Normalbetrieb oder verstärkter Betrieb, um Solarstrom als Wärme im Speicher zu puffern ([BWP](https://www.waermepumpe.de/normen-technik/sg-ready/)). Das ist einfach und robust. SG-Ready ist eine reine Schaltschnittstelle: Messwerte wie Leistung oder Temperatur liefert sie nicht zurück. Mit den aktuellen Regularien 3.1 gibt es zwei Varianten der Schnittstelle (1.0 und 1.1) mit unterschiedlicher Belegung der Zustände ([BWP](https://www.waermepumpe.de/normen-technik/sg-ready/)).

**SmartGridready** ist ein Schweizer Verein. Er deklariert Produkte mit standardisierten Schnittstellenbeschreibungen, damit sie sich in ein EMS einbinden lassen, auch wenn sie bereits verbaut sind ([SmartGridready](https://smartgridready.ch/nutzen/hersteller-anbieter)). Dazu kommen eine Übersicht der dynamischen Tarife der Schweiz mit einer OpenAPI-Spezifikation nach VSE-Handbuch ([SmartGridready](https://smartgridready.ch/loesungen/dynamischetarife)), ein Gebäudelabel für Gebäude mit zentralem Energie- und Lastmanagement ([SmartGridready](https://smartgridready.ch/gebaeudelabel)) und ein EMS-Label. Das EMS-Label wurde im Oktober 2026 lanciert, die Liste der Anbieter ist voraussichtlich Anfang 2027 vollständig ([SmartGridready](https://smartgridready.ch/ems)).

**KNX** kommt aus der Gebäudeautomation. Der offene Standard verbindet Licht, Heizung, Storen, Sicherheit und Energiemanagement. Laut KNX Association gibt es über 8'000 zertifizierte Produkte von über 500 Herstellern. Geplant und in Betrieb genommen wird mit der Software ETS ([KNX Association](https://www.knx.org/explore-knx/what-is-knx)).

**Hersteller-Cloud-APIs** sind die Schnittstellen, die viele Hersteller für ihre eigene App bereitstellen. Ein EMS kann sich dort oft anbinden. Dann laufen die Daten über das Internet und die Server des Herstellers. Fällt die Verbindung aus oder ändert der Hersteller seine Schnittstelle, steht die Steuerung still. Die Open Home Foundation zeigt an Beispielen aus dem Smart Home, dass Geräte nicht mehr richtig funktionieren, wenn ein Hersteller seine Server abschaltet oder Konkurs geht ([Open Home Foundation](https://newsletter.openhomefoundation.org/all-cloud-based-products-will-come-to-an-end/)).

**OCPP** ist das offene Protokoll der Open Charge Alliance zwischen Ladestation und Lademanagement-System. OCPP 1.6 ist weiterhin weit verbreitet, OCPP 2.0.1 kam 2020 und 2.1 (2025) bringt bidirektionales Laden. Die Versionen 1.6 und 2.0.1 sind nicht kompatibel ([Open Charge Alliance](https://openchargealliance.org/protocols/open-charge-point-protocol/)).

**ISO 15118** regelt die Kommunikation zwischen Auto und Ladestation. Teil 20 von 2022 beschreibt auch den Stromfluss in beide Richtungen ([ISO](https://www.iso.org/standard/77845.html)). Für ein EMS ist das spannend, weil das Auto damit zum Speicher fürs Haus werden kann.

**Matter** ist der Smart-Home-Standard der Connectivity Standards Alliance. Seit Version 1.4 vom November 2024 kennt er auch Gerätetypen für Solaranlagen, Batterien, Wärmepumpen und Boiler ([CSA](https://csa-iot.org/newsroom/matter-1-4-enables-more-capable-smart-homes/)). Für das Energiemanagement ist das noch neu.

## Warum sich keiner durchsetzt

Standards gibt es also genug. Nur spricht jedes Gerät einen anderen oder eine andere Version davon.

Das hat mehrere Gründe:

- **Jeder Standard kommt aus einer anderen Ecke.** Modbus aus der Industrieautomation, KNX aus der Gebäudetechnik, OCPP aus dem Betrieb von Ladestationen, SG-Ready aus der Wärmepumpenbranche, Matter aus dem Smart Home. Jeder löst sein ursprüngliches Problem gut. Fürs Zusammenspiel im ganzen Haus war keiner gebaut.
- **Viele Standards lassen Spielraum.** Bei Modbus legt der Hersteller die Register fest, SunSpec erlaubt Herstellererweiterungen und SG-Ready lässt eigene Bezeichnungen für die Kontakte zu ([BWP](https://www.waermepumpe.de/normen-technik/sg-ready/)). Zwei Geräte mit «demselben» Standard verhalten sich darum nicht automatisch gleich.
- **Standards entwickeln sich weiter.** OCPP 1.6 und 2.0.1 sind nicht kompatibel, bei SG-Ready gibt es zwei Schnittstellenvarianten und Matter kennt Solaranlagen, Batterien und Wärmepumpen erst seit Version 1.4. Ein Gerät von heute und ein EMS von vor drei Jahren sprechen nicht zwingend dieselbe Version.
- **Hersteller haben eigene Interessen.** Viele setzen auf ihre eigene App und Cloud. Das ist für sie bequem und bindet die Kundschaft ans eigene System. Offene lokale Schnittstellen sind dann zweitrangig.

**Viele Standards, wenig gemeinsame Sprache: Das ist der Kern des Problems.**

Was heisst das, wenn ein neues Gerät ins Energiemanagement soll?

- **Vor dem Kauf genau hinschauen.** Welche Schnittstelle hat das Gerät wirklich? Kann das EMS darüber nur lesen oder auch steuern?
- **Updates im Auge behalten.** Eine neue Firmware oder eine geänderte Cloud-Schnittstelle kann eine funktionierende Anbindung wieder brechen. Ein Beispiel: Seit der Envoy-Firmware 8.2.4225 von Enphase steuert man die Batteriemodi über die Enphase-App. Über die lokale Schnittstelle geht das nicht mehr ([Home Assistant](https://www.home-assistant.io/integrations/enphase_envoy/)).

## Aus meinem Arbeitsalltag

Wie sieht das konkret aus? Bei meiner Arbeit soll immer wieder ein neues Gerät ins Energiemanagement. Das ist jedes Mal viel Arbeit.

Zuerst muss ich herausfinden, welche Kommunikation das Gerät überhaupt anbietet. Modbus über das Netzwerk oder über RS485, eine Cloud-Schnittstelle, EEBus oder bloss Schaltkontakte? Danach geht es an die Registertabellen. Ich studiere, welcher Wert in welchem Register steht und was davon sich nur lesen oder auch schreiben lässt. Erst dann verstehe ich, wie das Gerät genau angebunden werden muss.

Weil es keine einheitlichen Regeln gibt, weiss ich nie im Voraus, was ein Gerät alles unterstützt. Lässt sich die Leistung vorgeben oder nur ablesen? Kann ich die Batterie aktiv laden oder bloss den Ladestand abfragen? Das finde ich meist erst nach mühseliger Arbeit heraus.

Dazu kommt: Je nach Softwarestand eines Geräts ändern sich zum Teil auch die Register. Was bei einem Gerät läuft, muss ich bei einem anderen Softwarestand darum wieder prüfen.

**Jedes neue Gerät ist so ein kleines Projekt für sich.**

## Fazit

Standards gibt es viele: Modbus, SunSpec, EEBus, SG-Ready, SmartGridready, KNX, OCPP, ISO 15118 und Matter. Jeder deckt seinen Bereich ab. Durchgesetzt hat sich fürs ganze Haus keiner. Solange viele Hersteller auf eigene Lösungen setzen, bleibt jede Anbindung Handarbeit. Diesen Aufwand bezahlt am Ende die Kundschaft mit: über die Installation, über das EMS oder über Geräte, die nicht so zusammenspielen wie erhofft.

Mit den dynamischen Tarifen wird das dringender. Sie zeigen erste Wirkung, bringen aber nur etwas, wenn Wärmepumpe, Ladestation, Batterie und Boiler auf Preissignale reagieren können.

**Meine Haltung: Wer Geräte für das Energiesystem im Haus baut, sollte eine offene lokale Schnittstelle anbieten, einen verbreiteten Standard vollständig umsetzen und Änderungen bei Updates sauber dokumentieren.** Und wer ein Gerät kauft, sollte vorher fragen, ob es sich mit dem eigenen EMS lesen und steuern lässt. Je mehr Kundinnen und Kunden das fragen, desto eher bewegen sich die Hersteller.

Wie ist es bei dir: Reden deine Geräte zu Hause miteinander oder hast du auch schon erlebt, dass eine Anbindung nicht so einfach war wie gedacht?

---

## Quellen

- [Netzbetreiberinfo.ch – ElCom-Forum: Dynamische Tarife zeigen erste Wirkung (23.11.2026)](https://netzbetreiberinfo.ch/markt-preise/tarife/elcom-forum-dynamische-tarife-zeigen-erste-wirkung)
- [ElCom – Präsentation Thomas Reithofer, CKW, ElCom-Forum (20.11.2026)](https://www.elcom.admin.ch/dam/de/sd-web/88hdix69qjCw/Pr%C3%A4sentation%20Thomas%20Reithofer%2C%20CKW.pdf)
- [ElCom – Präsentation Daniel Bucher, EKZ, ElCom-Forum (20.11.2026)](https://www.elcom.admin.ch/dam/de/sd-web/-gXirOZrsvcG/Pr%C3%A4sentation%20Daniel%20Bucher%2C%20EKZ.pdf)
- [SmartGridready – Dynamische Schweiz? Alle dynamischen Tarife im Überblick (ohne Datum, abgerufen 29.11.2026)](https://smartgridready.ch/loesungen/dynamischetarife)
- [SmartGridready – Das EMS-Label von SmartGridready (ohne Datum, abgerufen 16.11.2026)](https://smartgridready.ch/ems)
- [SmartGridready – Gebäudelabel (ohne Datum, abgerufen 16.11.2026)](https://smartgridready.ch/gebaeudelabel)
- [SmartGridready – Nutzen für Hersteller und Anbieter (ohne Datum, abgerufen 16.11.2026)](https://smartgridready.ch/nutzen/hersteller-anbieter)
- [Modbus Organization – FAQ (ohne Datum, abgerufen 16.11.2026)](https://www.modbus.org/faq)
- [Modbus Organization – Modbus Specifications (ohne Datum, abgerufen 16.11.2026)](https://www.modbus.org/modbus-specifications)
- [SunSpec Alliance – SunSpec Modbus (ohne Datum, abgerufen 16.11.2026)](https://sunspec.org/modbus/)
- [EEBus Initiative – EEBUS Overview (ohne Datum, abgerufen 16.11.2026)](https://www.eebus.org/eebus-overview/)
- [EEBus Initiative – EEBUS Communication Interface White Paper (Mai 2022)](https://www.eebus.org/wp-content/uploads/2023/04/20220506-EEBUS-Communication-Interface-White-Paper_May-2022_FINAL.pdf)
- [Bundesverband Wärmepumpe (BWP) – SG Ready-Label (ohne Datum, abgerufen 29.11.2026)](https://www.waermepumpe.de/normen-technik/sg-ready/)
- [KNX Association – What is KNX (ohne Datum, abgerufen 16.11.2026)](https://www.knx.org/explore-knx/what-is-knx)
- [Open Charge Alliance – Open Charge Point Protocol (ohne Datum, abgerufen 16.11.2026)](https://openchargealliance.org/protocols/open-charge-point-protocol/)
- [Open Home Foundation – All cloud-based products will come to an end (30.05.2024)](https://newsletter.openhomefoundation.org/all-cloud-based-products-will-come-to-an-end/)
- [Home Assistant – Enphase Envoy, Abschnitt «No battery controls» (ohne Datum, abgerufen 16.11.2026)](https://www.home-assistant.io/integrations/enphase_envoy/)
- [ISO – ISO 15118-20:2022 Vehicle to grid communication interface (04.2022)](https://www.iso.org/standard/77845.html)
- [Connectivity Standards Alliance – Matter 1.4 Enables More Capable Smart Homes (07.11.2024)](https://csa-iot.org/newsroom/matter-1-4-enables-more-capable-smart-homes/)
- [tobias-gatschet.ch – PV-Vergütung im Sinkflug (08.10.2026)](/blog/pv-verguetung-eigenverbrauch/)
- [tobias-gatschet.ch – Recht auf Laden (17.10.2026)](/blog/recht-auf-laden/)
