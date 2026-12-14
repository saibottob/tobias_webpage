---
layout: layouts/blogpost.html
title: "LoRa einfach erklärt: Weit funken mit wenig Energie"
date: 2026-12-14
description: "LoRa schickt kleine Datenmengen mit wenig Strom über weite Strecken. Einfach erklärt: Was LoRa und LoRaWAN sind und wie Daten vom Sensor zur Anwendung kommen."
permalink: "/blog/lora-einfach-erklaert/"
image: /assets/images/blogposts/lora-einfach-erklaert.png
tags: blog
kategorie: Technik
---

Ein Wasserzähler im Keller, ein Sensor auf einem Feld oder ein Wärmezähler im Heizraum: Viele Geräte sollen nur ab und zu ein paar Zahlen schicken. Dafür braucht es kein schnelles Internet. Es braucht eine Funkverbindung, die weit reicht und sehr wenig Strom braucht.

Genau dafür ist LoRa gemacht. Der Name steht für «Long Range», also grosse Reichweite. In diesem Beitrag erkläre ich einfach, was LoRa ist, was LoRaWAN ist, wie die Daten vom Sensor zur Anwendung kommen und wofür sich die Technik eignet.

## Was ist LoRa

LoRa ist eine Funktechnik. Sie schickt kleine Datenmengen mit wenig Strom über weite Strecken. Das Funksignal ist so gebaut, dass es auch dann noch ankommen kann, wenn es schwach ist oder von anderen Signalen überlagert wird. Deshalb reicht es weit und kommt auch durch Wände ([Semtech, What is LoRa](https://www.semtech.com/technology/what-is-lora)).

Die Geräte senden meist nur kurze Nachrichten und schlafen dazwischen. So kommen sie mit wenig Strom aus und können lange mit einer Batterie laufen.

In meiner Masterarbeit von 2020 habe ich mich mit LoRa befasst ([Masterarbeit, Tobias Gatschet](https://doi.org/10.3929/ethz-b-000513703)).

Mit der Funktechnik allein ist aber noch kein Netz gebaut. Dafür braucht es LoRaWAN.

## Was ist LoRaWAN

LoRaWAN sind die Regeln und das Netz über der Funktechnik. Die LoRa Alliance fasst den Unterschied so zusammen: LoRa ist die Funktechnik, LoRaWAN die Regeln, nach denen diese Funktechnik in einem Netz arbeitet ([LoRa Alliance, LoRa and LoRaWAN](https://resources.lora-alliance.org/home/lora-and-lorawan)).

LoRaWAN legt fest, wie Sensoren, Empfangsstationen und Server zusammenarbeiten und wie die Daten gesichert werden. Das Netz ist für Geräte mit Batterie gedacht ([LoRa Alliance, LoRa and LoRaWAN](https://resources.lora-alliance.org/home/lora-and-lorawan)).

![Zwei Ebenen: Unten LoRa als Funktechnik für grosse Reichweite mit wenig Energie, darüber LoRaWAN als Netzprotokoll mit Gateways, Netzwerkserver, Adressierung und Verschlüsselung](/assets/images/blogposts/lora-einfach-erklaert-ebenen.png)

Wie die Teile dieses Netzes zusammenspielen, zeigt der nächste Abschnitt.

## Wie das zusammenhängt

Der Weg einer Nachricht ist einfach. Ein Sensor oder Zähler funkt seine Daten. Ein Gateway, also eine Empfangsstation, nimmt das Funksignal auf. Das Gateway leitet die Daten übers Internet an den Netzwerkserver weiter. Der Netzwerkserver prüft die Daten und gibt sie an die Anwendung weiter. Die Anwendung kann zum Beispiel ein Dashboard sein, auf dem du die Messwerte siehst ([The Things Network, Architecture](https://www.thethingsnetwork.org/docs/lorawan/architecture/)).

![Aufbau eines LoRaWAN-Netzes: Zähler und Sensoren funken per LoRa an mehrere Gateways, ein Sensor wird von zwei Gateways empfangen. Die Gateways leiten über Internet oder Mobilfunk an den Netzwerkserver weiter, dieser an die Anwendung. Die Daten fliessen vom Sensor zur Anwendung, Antworten gehen den umgekehrten Weg](/assets/images/blogposts/lora-einfach-erklaert-architektur.png)

Ein Sensor ist nicht fest mit einem bestimmten Gateway verbunden. Seine Nachricht kann deshalb von mehreren Gateways gleichzeitig empfangen werden. Im Bild siehst du das beim Wasserzähler: Seine Nachricht erreicht zwei Gateways. Der Netzwerkserver sortiert die doppelten Nachrichten aus und gibt die Daten nur einmal an die Anwendung weiter ([The Things Network, Architecture](https://www.thethingsnetwork.org/docs/lorawan/architecture/)).

Für dich heisst das: Das einzelne Gerät braucht kein WLAN im Keller und kein eigenes Mobilfunkabo. Es braucht ein Gateway in Reichweite und ein Netz, das die Daten an die richtige Stelle bringt. Solche Netze gibt es als öffentliche, private oder Community-Netze ([LoRa Alliance, What is LoRaWAN](https://blog.lora-alliance.org/what-is-lorawan)).

Wenn der Weg der Daten klar ist, stellt sich die nächste Frage: Wofür kann man das brauchen?

## Wofür man LoRa brauchen kann

LoRa und LoRaWAN sind für viele kleine Geräte gedacht, die über eine grosse Fläche verteilt sind und nur wenig Daten schicken. Typische Beispiele sind das Ablesen von Strom-, Wasser-, Gas- und Wärmezählern. Dazu kommen Sensoren für Temperatur, Feuchte oder Leckagen ([LoRa Alliance, Smart Utilities](https://lora-alliance.org/utilities-vertical-market/)).

Ein Wasserzähler im Keller kann seinen Stand selbst funken. Ein Lecksensor kann melden, wenn irgendwo Wasser austritt. Ein Sensor kann Temperatur oder Feuchte melden, auch aus einem Schacht oder von einem Feld. So lassen sich Zählerstände, Alarme oder einfache Zustände aus Kellern, Schächten oder weit entfernten Standorten holen, ohne jedes Gerät an ein lokales Netz anzuschliessen.

Für die feine Steuerung im Haus, etwa zwischen Wechselrichter, Wärmepumpe, Ladestation und Energiemanagement, sind andere Verbindungen typisch. Dazu habe ich bereits geschrieben: [Gerätekommunikation im Energiemanagement](/blog/geraetekommunikation-energiemanagement/).

Alle diese Beispiele haben etwas gemeinsam: Es geht um kleine Nachrichten, die ab und zu verschickt werden. Genau daraus ergeben sich auch die Grenzen.

## Wofür LoRa nicht gedacht ist

LoRa ist für kleine Nachrichten gemacht, die ab und zu verschickt werden. Für Video, für grosse Datenmengen und für eine Steuerung in Echtzeit ist die Technik deshalb nicht gedacht.

Ein Video besteht aus sehr vielen Daten. Für LoRa sind dagegen kurze Nachrichten gedacht, die nur ab und zu verschickt werden. Grosse Datenmengen passen deshalb nicht dazu.

Auch eine schnelle Steuerung braucht etwas anderes. Wenn ein Gerät im Haus laufend geregelt werden soll, muss eine Antwort sofort ankommen. Die LoRa Alliance schreibt, dass LoRaWAN weder für grosse Datenmengen noch für Kommunikation in Millisekunden gedacht ist ([LoRa Alliance, What is LoRaWAN](https://blog.lora-alliance.org/what-is-lorawan)). Für Video, grosse Datenmengen oder eine schnelle Steuerung im Haus sind WLAN, Kabel oder Mobilfunk die besseren Wege.

## Fazit

LoRa ist die Funktechnik für kleine Datenmengen, weite Strecken und wenig Strom. LoRaWAN ist das Netz darüber. Ein Sensor funkt, ein Gateway empfängt und über den Netzwerkserver kommen die Daten zur Anwendung. Für Zähler und Sensoren passt das oft gut. Für Video, grosse Datenmengen oder eine schnelle Steuerung braucht es andere Wege.

Hast du Fragen zu LoRa? Dann melde dich gerne bei mir per Mail an [info@tobias-gatschet.ch](mailto:info@tobias-gatschet.ch).

---

## Quellen

- [LoRa Alliance – LoRa and LoRaWAN (13.12.2023, abgerufen 6.12.2026)](https://resources.lora-alliance.org/home/lora-and-lorawan)
- [LoRa Alliance – What is LoRaWAN? (Alper Yegin, 10.09.2025, abgerufen 6.12.2026)](https://blog.lora-alliance.org/what-is-lorawan)
- [The Things Network – LoRaWAN Architecture (ohne Datum, abgerufen 6.12.2026)](https://www.thethingsnetwork.org/docs/lorawan/architecture/)
- [LoRa Alliance – LoRaWAN for Smart Utilities (ohne Datum, abgerufen 6.12.2026)](https://lora-alliance.org/utilities-vertical-market/)
- [Semtech – What is LoRa (ohne Datum, abgerufen 6.12.2026)](https://www.semtech.com/technology/what-is-lora)
- [tobias-gatschet.ch – Gerätekommunikation im Energiemanagement](/blog/geraetekommunikation-energiemanagement/)
- [Masterarbeit (Tobias Gatschet) – Event-triggered multi-hop communication for wireless sensor networks (28.05.2020)](https://doi.org/10.3929/ethz-b-000513703), [PDF](https://www.research-collection.ethz.ch/server/api/core/bitstreams/761d347e-65f8-49bf-b685-f18b8bacb71c/content)
