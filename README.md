<div align="center">

<img src="icons/icon-192.png" width="96" alt="App-Symbol von KFZ-Interactiv">

# KFZ-Interactiv

**Die Lern-App für die Ausbildung zum Kfz-Mechatroniker – Theorie, Praxis und Berufsalltag.**

Schwerpunkt Pkw-Technik · Gesellenprüfung Teil 1 und Teil 2 · kostenlos · ohne Anmeldung · offline nutzbar

![Version](https://img.shields.io/badge/Version-0.15.0-0d3b66)
![PWA](https://img.shields.io/badge/PWA-installierbar-2e7d32)
![Offline](https://img.shields.io/badge/Offline-ja-2e7d32)
![Abhängigkeiten](https://img.shields.io/badge/Abh%C3%A4ngigkeiten-keine-546e7a)

### [▶ App öffnen](https://schichtbastler.github.io/KFZ-Interactiv/)

</div>

<table>
  <tr>
    <td><img src="docs/screenshots/start.png" alt="Startseite mit dem Lernpfad „Heute dran“"></td>
    <td><img src="docs/screenshots/lektion.png" alt="Lektionsseite mit Schaubild des Kurbeltriebs"></td>
    <td><img src="docs/screenshots/rechnen.png" alt="Rechentrainer mit drei Schwierigkeitsstufen"></td>
    <td><img src="docs/screenshots/pruefung.png" alt="Prüfungstraining mit Prüfungs- und Übungsmodus"></td>
  </tr>
  <tr>
    <td align="center">Start</td>
    <td align="center">Lernen</td>
    <td align="center">Rechnen</td>
    <td align="center">Prüfung</td>
  </tr>
</table>

## Was die App kann

| Bereich | Inhalt |
|---|---|
| 📘 **Lernen** | 49 Lektionen mit Schaubildern und 230 Verständnisfragen |
| 📝 **Prüfung** | 276 Aufgaben für Teil 1 und Teil 2, im Prüfungsmodus mit Zeitlimit oder als Übung |
| 🗣️ **Fachgespräch** | 24 Werkstattaufträge mit je 6 Prüferfragen, Musterantworten und Checkliste |
| 🔧 **Werkstatt** | 11 Kundenaufträge zum Durcharbeiten |
| 🧮 **Rechnen** | 20 Themen mit immer neuen Zahlen, Lösungsweg Schritt für Schritt und Formelsammlung |
| ⚙️ **Simulationen** | Animationen, Labore mit Schiebereglern, virtuelles Oszilloskop, Messschieber, Stromkreis |
| 📖 **Glossar** | 207 Fachbegriffe, direkt im Text antippbar |

## Für alle, denen der Stoff schwerfällt

- **Einfacher erklärt:** Inhaltsseiten gibt es zusätzlich in kurzen, leichten Sätzen.
- **Zeig mir, wie:** Anleitungen führen Schritt für Schritt durch Messungen und Handgriffe.
- **Tipp und zweiter Versuch:** Eine falsche Antwort ist nicht gleich verloren.
- **Formeln wie im Tabellenbuch:** mit echten Bruchstrichen, Einheiten und allen Umstellungen.
- **Heute dran:** Ein kurzer Lernpfad mit Wochenziel zeigt, was als Nächstes sinnvoll ist.

## Installieren

| Gerät | So geht's |
|---|---|
| **iPhone / iPad** | In Safari öffnen → Teilen-Symbol → „Zum Home-Bildschirm“ |
| **Android** | In Chrome öffnen → Menü ⋮ → „App installieren“ |
| **Computer** | In Chrome oder Edge öffnen → Installieren-Symbol in der Adresszeile |

Nach dem ersten vollständigen Laden funktioniert die App auch ohne Internet, zum Beispiel in der Werkstatt.

## Datenschutz

- Kein Konto, keine Werbung, kein Tracking in der App.
- Der Lernstand bleibt auf dem Gerät. Auf der Startseite lässt er sich als Datei sichern und wiederherstellen.
- Die Seite liegt bei GitHub Pages. GitHub kann beim Aufruf technische Daten wie die IP-Adresse verarbeiten.

## Technik

Reines HTML, CSS und JavaScript (ES-Module): kein Framework, kein Build-Schritt, keine externen Bibliotheken. Ein Service Worker speichert alle Dateien für den Offline-Betrieb.

<details>
<summary><b>Lokal starten</b></summary>

```bash
git clone https://github.com/schichtbastler/KFZ-Interactiv.git
cd KFZ-Interactiv
python3 -m http.server 8000
```

Danach <http://localhost:8000> öffnen. Direkt per Doppelklick auf `index.html` läuft die App nicht, weil Browser ES-Module nur über einen Webserver laden.

</details>

<details>
<summary><b>Aufbau des Projekts</b></summary>

```text
index.html            Einstieg
sw.js                 Service Worker (Offline-Speicher, Versionsnummer)
manifest.webmanifest  Angaben für die Installation
js/
  ansichten/          Start, Lernen, Werkstatt, Rechnen, Prüfung, Fachgespräch
  simulationen/       Animationen, Labore, Oszilloskop
  rechnen/            Aufgabengeneratoren und Lösungswege
inhalte/
  lektionen/          Lektionen als JSON, dazu index.json
  pruefung/           Prüfungsaufgaben
  fachgespraech/      Prüfergespräche
  werkstatt/          Kundenaufträge
  grafiken/           Schaubilder als SVG
```

</details>

<details>
<summary><b>Änderungen veröffentlichen</b></summary>

1. Inhalte oder Code ändern. Neue Lektionen und Grafiken in `inhalte/lektionen/index.json` eintragen.
2. In `sw.js` die `VERSION` erhöhen, sonst behalten installierte Apps den alten Stand.
3. Auf `main` hochladen. GitHub Pages veröffentlicht die neue Fassung, und die App zeigt einen Update-Hinweis.

</details>

## Neu in Version 0.15.0

- **9 neue Lektionen:** Schmierung und Kühlung · Hochvolt-Fahrzeuge · Einspritzung und Zündung · Lenkung und Fahrwerk · Elektronische Bauteile und E-Motoren · Komfortsysteme und Wegfahrsperre · Kurbel- und Ventiltrieb · Werkstoffe und Korrosionsschutz · Toleranzen und Passungen
- **45 neue Prüfungsaufgaben** und **14 neue Schaubilder**
- Bebilderte Messanleitung für den Lampenstecker
- Typische Azubi-Fehler sind jetzt deutlich gekennzeichnet

## Fehler gefunden?

Bitte ein [Issue anlegen](https://github.com/schichtbastler/KFZ-Interactiv/issues) und Lektion oder Aufgabe sowie die Stelle nennen.

## Hinweis: Mit KI erstellt

Diese Anwendung wurde mithilfe künstlicher Intelligenz erstellt und programmiert (Claude von Anthropic und Gemini von Google). Die Inhalte wurden sorgfältig geprüft, können aber trotzdem Fehler enthalten.

> [!IMPORTANT]
> Im Zweifel gelten die Herstellervorgaben, die Vorgaben des Ausbildungsbetriebs sowie Berufsschule und Handwerkskammer. Arbeiten an Hochvolt-, Airbag- und Bremsanlagen nur mit der nötigen Qualifikation und unter Aufsicht. Dies ist kein offizielles Angebot einer Kammer oder eines Herstellers.
