// app/js/ansichten/start.js
import { waehleVorschlaege, erstelleLernpfadKarte } from "../lernpfad.js";
import { THEMEN } from "../rechnen/themen.js";
import { istInstalliert, kannInstallieren, installieren } from "../pwa.js";
import {
  laden,
  speichern,
  exportierenAlsDatei,
  importierenAusDatei
} from "../speicher.js";
import { ladeJSON, zeigeLadefehler } from "../daten.js";

const INSTALL_HINWEIS_SCHLUESSEL = "kfz-interactiv-install-hinweis-bis";
const SIEBEN_TAGE_MS = 7 * 24 * 60 * 60 * 1000;
const VIERZEHN_TAGE_MS = 14 * 24 * 60 * 60 * 1000;
const ALLE_FUENF_SCHWERPUNKTE = ["P", "N", "M", "S", "K"];

/**
 * Prüft, ob die App im Safari-Browser läuft (nicht Chrome/Firefox/Edge auf iOS).
 * @returns {boolean}
 */
function istSafariBrowser() {
  const ua = window.navigator.userAgent || "";
  // Nur iPhone/iPad (iPadOS meldet sich als "Macintosh" mit Touch) – der Hinweis
  // "Teilen > Zum Home-Bildschirm" passt nur dort.
  const istIosGeraet =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const hatSafari = /Safari/i.test(ua);
  const istAndererBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Android/i.test(
    ua
  );
  return istIosGeraet && hatSafari && !istAndererBrowser;
}

/**
 * Prüft, ob der Installationshinweis vorübergehend ausgeblendet ist.
 * @returns {boolean}
 */
function istInstallHinweisAusgeblendet() {
  try {
    const bisWert = window.localStorage.getItem(INSTALL_HINWEIS_SCHLUESSEL);
    if (!bisWert) {
      return false;
    }
    const bisZeit = Number(bisWert);
    return Number.isFinite(bisZeit) && Date.now() < bisZeit;
  } catch {
    return false;
  }
}

/**
 * Blendet den Installationshinweis für 7 Tage aus.
 */
function blendeInstallHinweisAus() {
  try {
    window.localStorage.setItem(
      INSTALL_HINWEIS_SCHLUESSEL,
      String(Date.now() + SIEBEN_TAGE_MS)
    );
  } catch {
    // Fehler ignorieren
  }
}

/**
 * Erstellt die Installationshinweis-Karte für Safari, falls nicht installiert.
 * @returns {HTMLElement|null}
 */
function erstelleInstallationsHinweis() {
  if (istInstalliert() || istInstallHinweisAusgeblendet()) {
    return null;
  }
  // Android/Chrome/Edge: echter Installieren-Knopf (Claude, v0.10.1)
  if (!istSafariBrowser() && kannInstallieren()) {
    const karte = document.createElement("section");
    karte.className = "karte hinweis-installation";
    karte.setAttribute("aria-label", "Installationshinweis");
    const text = document.createElement("p");
    text.textContent = "Installiere die App auf deinem Gerät – dann startet sie wie eine normale App und funktioniert auch ohne Internet.";
    const gruppe = document.createElement("div");
    gruppe.className = "knopf-gruppe";
    const installKnopf = document.createElement("button");
    installKnopf.type = "button";
    installKnopf.className = "knopf knopf-primaer";
    installKnopf.textContent = "App installieren";
    installKnopf.addEventListener("click", async () => {
      await installieren();
      karte.remove();
    });
    const spaeterKnopf = document.createElement("button");
    spaeterKnopf.type = "button";
    spaeterKnopf.className = "knopf";
    spaeterKnopf.textContent = "Später";
    spaeterKnopf.addEventListener("click", () => {
      blendeInstallHinweisAus();
      karte.remove();
    });
    gruppe.append(installKnopf, spaeterKnopf);
    karte.append(text, gruppe);
    return karte;
  }
  if (!istSafariBrowser()) {
    return null;
  }

  const karte = document.createElement("section");
  karte.className = "karte hinweis-installation";
  karte.setAttribute("aria-label", "Installationshinweis");

  const text = document.createElement("p");
  text.textContent =
    "Installiere die App: Tippe unten auf das Teilen-Symbol und dann auf 'Zum Home-Bildschirm'.";

  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "knopf";
  knopf.textContent = "Später";
  knopf.addEventListener("click", () => {
    blendeInstallHinweisAus();
    karte.remove();
  });

  karte.append(text, knopf);
  return karte;
}

/**
 * Prüft, ob ein Sicherungshinweis gezeigt werden soll (älter als 14 Tage oder nie gesichert).
 * @param {string|null} zuletztGesichert
 * @returns {boolean}
 */
function brauchtSicherungshinweis(zuletztGesichert, grenzeMs = VIERZEHN_TAGE_MS) {
  if (!zuletztGesichert) {
    return true;
  }
  const zeitstempel = Date.parse(zuletztGesichert);
  if (Number.isNaN(zeitstempel)) {
    return true;
  }
  return Date.now() - zeitstempel > grenzeMs;
}

// Im normalen Safari-Tab (nicht installiert) kann iOS Daten nach 7 Tagen ohne Nutzung
// löschen – dort früher an die Sicherung erinnern (Claude, v0.10.1)
const SIEBEN_TAGE_SICHERUNG_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Formatiert ein ISO-Datum verständlich auf Deutsch.
 * @param {string} isoDatum
 * @returns {string}
 */
function formatiereDatum(isoDatum) {
  const datum = new Date(isoDatum);
  if (Number.isNaN(datum.getTime())) {
    return "";
  }
  return datum.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

/**
 * Erstellt die Einrichtungs- bzw. Bearbeitungs-Karte für das Profil.
 */
function erstelleProfilFormular(schwerpunkte, aktuellesProfil, onGespeichert, onAbbrechen) {
  const karte = document.createElement("section");
  karte.className = "karte";

  const ueberschrift = document.createElement("h2");
  ueberschrift.textContent = aktuellesProfil
    ? "Ausbildungsprofil ändern"
    : "Willkommen bei KFZ-Interactiv";

  const einleitung = document.createElement("p");
  einleitung.className = "text-gedaempft";
  einleitung.textContent = aktuellesProfil
    ? "Passe dein Ausbildungsjahr oder deinen Schwerpunkt jederzeit an."
    : "Wähle dein Ausbildungsjahr und deinen Schwerpunkt, damit dir die passenden Lernfelder angezeigt werden.";

  const formular = document.createElement("form");

  // Auswahl Ausbildungsjahr
  const jahrGruppe = document.createElement("div");
  jahrGruppe.className = "formular-gruppe";

  const jahrLabel = document.createElement("label");
  jahrLabel.className = "formular-label";
  jahrLabel.htmlFor = "profil-jahr";
  jahrLabel.textContent = "Ausbildungsjahr";

  const jahrAuswahl = document.createElement("select");
  jahrAuswahl.id = "profil-jahr";
  jahrAuswahl.className = "formular-auswahl";

  for (let jahr = 1; jahr <= 4; jahr += 1) {
    const option = document.createElement("option");
    option.value = String(jahr);
    option.textContent = `${jahr}. Ausbildungsjahr`;
    if (aktuellesProfil && aktuellesProfil.jahr === jahr) {
      option.selected = true;
    }
    jahrAuswahl.append(option);
  }

  jahrGruppe.append(jahrLabel, jahrAuswahl);

  // Auswahl Schwerpunkt
  const schwerpunktGruppe = document.createElement("div");
  schwerpunktGruppe.className = "formular-gruppe";

  const schwerpunktLabel = document.createElement("label");
  schwerpunktLabel.className = "formular-label";
  schwerpunktLabel.htmlFor = "profil-schwerpunkt";
  schwerpunktLabel.textContent = "Schwerpunkt";

  const schwerpunktAuswahl = document.createElement("select");
  schwerpunktAuswahl.id = "profil-schwerpunkt";
  schwerpunktAuswahl.className = "formular-auswahl";

  const unklarOption = document.createElement("option");
  unklarOption.value = "";
  unklarOption.textContent = "Weiß ich noch nicht";
  if (!aktuellesProfil || aktuellesProfil.schwerpunkt === null) {
    unklarOption.selected = true;
  }
  schwerpunktAuswahl.append(unklarOption);

  for (const eintrag of schwerpunkte) {
    const option = document.createElement("option");
    option.value = String(eintrag.id);
    option.textContent = String(eintrag.titel);
    if (aktuellesProfil && aktuellesProfil.schwerpunkt === eintrag.id) {
      option.selected = true;
    }
    schwerpunktAuswahl.append(option);
  }

  schwerpunktGruppe.append(schwerpunktLabel, schwerpunktAuswahl);

  // Fehlerbereich für Speicherprobleme
  const statusBereich = document.createElement("div");

  // Knöpfe
  const knopfGruppe = document.createElement("div");
  knopfGruppe.className = "knopf-gruppe";

  const speichernKnopf = document.createElement("button");
  speichernKnopf.type = "submit";
  speichernKnopf.className = "knopf knopf-primaer";
  speichernKnopf.textContent = "Los geht's";
  knopfGruppe.append(speichernKnopf);

  if (aktuellesProfil && typeof onAbbrechen === "function") {
    const abbrechenKnopf = document.createElement("button");
    abbrechenKnopf.type = "button";
    abbrechenKnopf.className = "knopf";
    abbrechenKnopf.textContent = "Abbrechen";
    abbrechenKnopf.addEventListener("click", onAbbrechen);
    knopfGruppe.append(abbrechenKnopf);
  }

  formular.addEventListener("submit", (event) => {
    event.preventDefault();
    const gewaehltesJahr = Number(jahrAuswahl.value);
    const gewaehlterSchwerpunkt =
      schwerpunktAuswahl.value === "" ? null : schwerpunktAuswahl.value;

    const aktuelleDaten = laden();
    aktuelleDaten.profil = {
      jahr: gewaehltesJahr,
      schwerpunkt: gewaehlterSchwerpunkt
    };

    const erfolg = speichern(aktuelleDaten);
    if (!erfolg) {
      statusBereich.replaceChildren();
      const fehler = document.createElement("p");
      fehler.className = "meldung meldung-fehler";
      fehler.textContent =
        "Das Profil konnte nicht gespeichert werden. Bitte prüfe die Browser-Einstellungen.";
      statusBereich.append(fehler);
      return;
    }

    onGespeichert();
  });

  formular.append(jahrGruppe, schwerpunktGruppe, statusBereich, knopfGruppe);
  karte.append(ueberschrift, einleitung, formular);
  return karte;
}

/**
 * Filtert die Lernfelder nach Ausbildungsjahr und Schwerpunkt.
 */
function filtereLernfelder(lernfelder, profil, mitLektionen = new Set()) {
  return lernfelder
    .filter((lf) => {
      if (typeof lf.jahr !== "number") {
        return false;
      }
      // Spätere Ausbildungsjahre als Vorschau, aber nur mit Lektionen (Claude, v0.9)
      if (lf.jahr > profil.jahr && !mitLektionen.has(lf.id)) {
        return false;
      }
      if (!Array.isArray(lf.schwerpunkte)) {
        return false;
      }
      if (profil.schwerpunkt === null) {
        // Lernfelder für alle 5 Schwerpunkte – und solche, für die es Lektionen gibt (Claude, v0.10.1)
        return (
          ALLE_FUENF_SCHWERPUNKTE.every((id) => lf.schwerpunkte.includes(id)) ||
          mitLektionen.has(lf.id)
        );
      }
      return lf.schwerpunkte.includes(profil.schwerpunkt);
    })
    .sort((a, b) => (a.bereich === "bb") - (b.bereich === "bb") || a.jahr - b.jahr || a.nr - b.nr);
}

/**
 * Erstellt die Liste der Lernfelder gruppiert nach Ausbildungsjahr.
 */
function erstelleLernfeldUebersicht(lernfelder, fortschritt, profilJahr = 99) {
  const bereich = document.createElement("div");

  if (lernfelder.length === 0) {
    const leerKarte = document.createElement("section");
    leerKarte.className = "karte";
    const text = document.createElement("p");
    text.textContent = "Für deine Auswahl wurden keine Lernfelder gefunden.";
    leerKarte.append(text);
    bereich.append(leerKarte);
    return bereich;
  }

  // Nach Jahr gruppieren
  const nachJahr = new Map();
  for (const lf of lernfelder) {
    // „Beruf und Betrieb“ als eigene Gruppe (Claude)
    const gruppe = lf.bereich === "bb" ? "bb" : lf.jahr;
    if (!nachJahr.has(gruppe)) {
      nachJahr.set(gruppe, []);
    }
    nachJahr.get(gruppe).push(lf);
  }

  for (const [jahr, eintraege] of nachJahr.entries()) {
    const abschnitt = document.createElement("section");
    abschnitt.className = "jahr-abschnitt";

    const ueberschrift = document.createElement("h3");
    ueberschrift.className = "jahr-ueberschrift";
    ueberschrift.textContent = jahr === "bb" ? "Beruf und Betrieb" : `${jahr}. Ausbildungsjahr${jahr > profilJahr ? " – Vorschau" : ""}`;

    const liste = document.createElement("ul");
    liste.className = "lernfeld-liste";

    for (const lf of eintraege) {
      const rohWert = Number(fortschritt[lf.id] ?? 0);
      const prozent = Number.isFinite(rohWert)
        ? Math.max(0, Math.min(100, Math.round(rohWert)))
        : 0;

      const eintrag = document.createElement("li");
      eintrag.className = "karte lernfeld-karte";

      const kopf = document.createElement("div");
      kopf.className = "lernfeld-kopf";

      const nummer = document.createElement("span");
      nummer.className = "lernfeld-nummer";
      nummer.textContent = lf.bereich === "bb" ? "Beruf und Betrieb" : `Lernfeld ${lf.nr}`;
      kopf.append(nummer);

      if (lf.teil1 === true) {
        const abzeichen = document.createElement("span");
        abzeichen.className = "abzeichen";
        abzeichen.textContent = "Prüfung Teil 1";
        kopf.append(abzeichen);
      }

      const titel = document.createElement("p");
      titel.className = "lernfeld-titel";
      titel.textContent = String(lf.titel || "");

      const fortschrittZeile = document.createElement("div");
      fortschrittZeile.className = "fortschritt-zeile";

      const balkenRahmen = document.createElement("div");
      balkenRahmen.className = "fortschritt";
      balkenRahmen.setAttribute("role", "progressbar");
      balkenRahmen.setAttribute("aria-label", `Fortschritt ${lf.bereich === "bb" ? "" : `Lernfeld ${lf.nr}: `}${lf.titel}`);
      balkenRahmen.setAttribute("aria-valuemin", "0");
      balkenRahmen.setAttribute("aria-valuemax", "100");
      balkenRahmen.setAttribute("aria-valuenow", String(prozent));

      const balken = document.createElement("div");
      balken.className = "fortschritt-balken";
      balken.style.width = `${prozent}%`;
      balkenRahmen.append(balken);

      const wertText = document.createElement("span");
      wertText.className = "fortschritt-wert";
      wertText.textContent = `${prozent} %`;

      fortschrittZeile.append(balkenRahmen, wertText);

      // Ganze Karte antippbar: führt zu den Lektionen dieses Lernfelds
      const link = document.createElement("a");
      link.className = "lernfeld-link";
      link.href = `#/lernen/${encodeURIComponent(String(lf.id))}`;
      link.append(kopf, titel, fortschrittZeile);
      eintrag.append(link);
      liste.append(eintrag);
    }

    abschnitt.append(ueberschrift, liste);
    bereich.append(abschnitt);
  }

  return bereich;
}

/**
 * Hinweis, dass die App mit künstlicher Intelligenz erstellt wurde (Claude, v0.10.2).
 */
function erstelleKiHinweis() {
  const bereich = document.createElement("section");
  bereich.className = "karte ki-hinweis";
  bereich.setAttribute("aria-label", "Hinweis zur Erstellung mit KI");

  const titel = document.createElement("h3");
  titel.textContent = "Hinweis: Mit KI erstellt";

  const text = document.createElement("p");
  text.textContent =
    "Diese Anwendung wurde mithilfe künstlicher Intelligenz erstellt und programmiert (Claude von Anthropic und Gemini von Google). " +
    "Die Inhalte wurden sorgfältig geprüft, können aber trotzdem Fehler enthalten.";

  const rat = document.createElement("p");
  rat.className = "text-gedaempft";
  rat.textContent =
    "Im Zweifel gelten die Herstellervorgaben, die Vorgaben deines Ausbildungsbetriebs sowie Berufsschule und Handwerkskammer.";

  bereich.append(titel, text, rat);
  return bereich;
}

/**
 * Erstellt den Bereich zum Sichern und Laden des Lernfortschritts.
 */
function erstelleSicherungsBereich(speicherDaten, onAktualisieren) {
  const karte = document.createElement("section");
  karte.className = "karte";

  const ueberschrift = document.createElement("h3");
  ueberschrift.textContent = "Fortschritt sichern & laden";

  const statusBereich = document.createElement("div");
  statusBereich.setAttribute("aria-live", "polite");

  const zeigeMeldung = (text, istFehler = false) => {
    statusBereich.replaceChildren();
    const p = document.createElement("p");
    p.className = `meldung ${istFehler ? "meldung-fehler" : "meldung-erfolg"}`;
    p.textContent = text;
    statusBereich.append(p);
  };

  karte.append(ueberschrift);

  const installiert = istInstalliert();
  const grenzeTage = installiert ? 14 : 7;
  if (brauchtSicherungshinweis(speicherDaten.zuletztGesichert, installiert ? VIERZEHN_TAGE_MS : SIEBEN_TAGE_SICHERUNG_MS)) {
    const hinweis = document.createElement("p");
    hinweis.className = "sicherung-hinweis";
    hinweis.textContent = speicherDaten.zuletztGesichert
      ? `Deine letzte Sicherung vom ${formatiereDatum(
          speicherDaten.zuletztGesichert
        )} liegt mehr als ${grenzeTage} Tage zurück. Sichere deinen Fortschritt am besten wieder.`
      : "Dein Fortschritt wird nur lokal auf diesem Gerät gespeichert. Sichere ihn regelmäßig als Datei.";
    if (!installiert) {
      hinweis.textContent += " Tipp: Installiere die App auf dem Home-Bildschirm – im normalen Browser-Tab kann das iPhone gespeicherte Daten nach einigen Tagen ohne Nutzung löschen.";
    }
    karte.append(hinweis);
  } else {
    const info = document.createElement("p");
    info.className = "text-gedaempft";
    info.textContent = `Zuletzt gesichert am ${formatiereDatum(
      speicherDaten.zuletztGesichert
    )}.`;
    karte.append(info);
  }

  const knopfGruppe = document.createElement("div");
  knopfGruppe.className = "knopf-gruppe";

  const sichernKnopf = document.createElement("button");
  sichernKnopf.type = "button";
  sichernKnopf.className = "knopf";
  sichernKnopf.textContent = "Fortschritt sichern";
  sichernKnopf.addEventListener("click", async () => {
    // Direkt aufrufen (kein await davor), sonst blockiert iOS das Teilen-Menü.
    const ergebnis = await exportierenAlsDatei();
    if (ergebnis.erfolg) {
      onAktualisieren("Fortschritt wurde gesichert.");
    } else if (ergebnis.abgebrochen) {
      statusBereich.replaceChildren();
    } else {
      zeigeMeldung(
        ergebnis.fehler || "Die Sicherung ist fehlgeschlagen.",
        true
      );
    }
  });

  const dateiEingabe = document.createElement("input");
  dateiEingabe.type = "file";
  dateiEingabe.accept = "application/json,.json";
  dateiEingabe.className = "versteckt";
  dateiEingabe.setAttribute("aria-label", "Sicherungsdatei auswählen");

  const ladenKnopf = document.createElement("button");
  ladenKnopf.type = "button";
  ladenKnopf.className = "knopf";
  ladenKnopf.textContent = "Fortschritt laden";
  ladenKnopf.addEventListener("click", () => {
    dateiEingabe.click();
  });

  dateiEingabe.addEventListener("change", async () => {
    const datei = dateiEingabe.files && dateiEingabe.files[0];
    dateiEingabe.value = "";
    if (!datei) {
      return;
    }

    try {
      await importierenAusDatei(datei);
      onAktualisieren("Fortschritt wurde erfolgreich geladen.");
    } catch (fehler) {
      zeigeMeldung(
        fehler instanceof Error
          ? fehler.message
          : "Die Datei konnte nicht geladen werden.",
        true
      );
    }
  });

  knopfGruppe.append(sichernKnopf, ladenKnopf, dateiEingabe);
  karte.append(statusBereich, knopfGruppe);
  return karte;
}

/**
 * Rendert die Start-Ansicht in das übergebene Ziel-Element.
 * @param {HTMLElement} ziel
 */
export async function render(ziel) {
  let bearbeiteProfil = false;
  let sicherungsMeldung = "";

  const zeichne = async () => {
    const inhalt = document.createElement("div");

    const installHinweis = erstelleInstallationsHinweis();
    if (installHinweis) {
      inhalt.append(installHinweis);
    }

    let lernfeldDaten;
    try {
      lernfeldDaten = await ladeJSON("lernfelder.json");
    } catch (fehler) {
      zeigeLadefehler(
        inhalt,
        fehler instanceof Error ? fehler.message : "Fehler beim Laden.",
        () => {
          zeichne();
        }
      );
      ziel.replaceChildren(...inhalt.childNodes);
      return;
    }

    const schwerpunkte = Array.isArray(lernfeldDaten.schwerpunkte)
      ? lernfeldDaten.schwerpunkte
      : [];
    const lernfelder = Array.isArray(lernfeldDaten.lernfelder)
      ? lernfeldDaten.lernfelder
      : [];

    const speicherDaten = laden();

    // Erster Start oder Profilbearbeitung
    if (speicherDaten.profil === null || bearbeiteProfil) {
      const formularKarte = erstelleProfilFormular(
        schwerpunkte,
        speicherDaten.profil,
        () => {
          bearbeiteProfil = false;
          sicherungsMeldung = "";
          zeichne();
        },
        speicherDaten.profil
          ? () => {
              bearbeiteProfil = false;
              zeichne();
            }
          : null
      );
      inhalt.append(formularKarte);

      // Beim ersten Start trotzdem Import einer bestehenden Sicherung ermöglichen
      if (speicherDaten.profil === null) {
        inhalt.append(
          erstelleSicherungsBereich(speicherDaten, (meldung) => {
            sicherungsMeldung = meldung;
            zeichne();
          })
        );
      }

      inhalt.append(erstelleKiHinweis());
      ziel.replaceChildren(...inhalt.childNodes);
      return;
    }

    // Begrüßung & Profilanzeige
    const profil = speicherDaten.profil;
    const schwerpunktObj = schwerpunkte.find((s) => s.id === profil.schwerpunkt);
    const schwerpunktName = schwerpunktObj
      ? schwerpunktObj.titel
      : "Weiß ich noch nicht";

    const begruessungKarte = document.createElement("section");
    begruessungKarte.className = "karte";

    const kopf = document.createElement("div");
    kopf.className = "profil-kopf";

    const textBlock = document.createElement("div");
    const ueberschrift = document.createElement("h2");
    ueberschrift.textContent = "Hallo! Bereit zum Lernen?";

    const profilInfo = document.createElement("p");
    profilInfo.className = "text-gedaempft";
    profilInfo.textContent = `${profil.jahr}. Ausbildungsjahr · ${schwerpunktName}`;

    textBlock.append(ueberschrift, profilInfo);

    const aendernKnopf = document.createElement("button");
    aendernKnopf.type = "button";
    aendernKnopf.className = "knopf";
    aendernKnopf.textContent = "Ändern";
    aendernKnopf.addEventListener("click", () => {
      bearbeiteProfil = true;
      zeichne();
    });

    kopf.append(textBlock, aendernKnopf);
    begruessungKarte.append(kopf);
    inhalt.append(begruessungKarte);

    // Gefilterte Lernfelder gruppiert nach Jahr

    // Fortschritt je Lernfeld frisch aus den Lektionsergebnissen berechnen,
    // damit er stimmt, auch wenn neue Lektionen dazugekommen sind.
    const fortschritt = { ...speicherDaten.fortschritt };
    const mitLektionen = new Set();
    try {
      const index = await ladeJSON("lektionen/index.json");
      const proLernfeld = new Map();
      for (const l of Array.isArray(index.lektionen) ? index.lektionen : []) {
        const eintrag = proLernfeld.get(l.lernfeld) || { gesamt: 0, erledigt: 0 };
        eintrag.gesamt += 1;
        if (speicherDaten.lektionen && speicherDaten.lektionen[l.id]) {
          eintrag.erledigt += 1;
        }
        proLernfeld.set(l.lernfeld, eintrag);
        mitLektionen.add(l.lernfeld);
      }
      for (const [lfId, { gesamt, erledigt }] of proLernfeld) {
        fortschritt[lfId] = Math.round((erledigt / gesamt) * 100);
      }
    } catch {
      // ohne Lektionsindex: gespeicherte Werte verwenden
    }

    const passendeLernfelder = filtereLernfelder(lernfelder, profil, mitLektionen);

    // „Heute dran“ mit Wochenziel (Claude, v0.13)
    try {
      const index = await ladeJSON("lektionen/index.json");
      const meineLernfelder = passendeLernfelder.filter((lf) => (Number(lf.jahr) || 1) <= (Number(profil.jahr) || 1));
      const vorschlaege = waehleVorschlaege({
        lektionen: Array.isArray(index.lektionen) ? index.lektionen : [],
        lernfelder: meineLernfelder,
        ergebnisse: speicherDaten.lektionen || {},
        rechenStatistik: speicherDaten.rechnen || {},
        themen: THEMEN
      });
      inhalt.append(erstelleLernpfadKarte(vorschlaege, () => zeichne()));
    } catch {
      // ohne Lektionsindex keine Vorschläge
    }

    inhalt.append(erstelleLernfeldUebersicht(passendeLernfelder, fortschritt, profil.jahr));

    // Rückmeldung nach Export/Import anzeigen
    if (sicherungsMeldung) {
      const bestaetigung = document.createElement("p");
      bestaetigung.className = "meldung meldung-erfolg";
      bestaetigung.textContent = sicherungsMeldung;
      inhalt.append(bestaetigung);
      sicherungsMeldung = "";
    }

    // Sicherungsbereich
    inhalt.append(
      erstelleSicherungsBereich(speicherDaten, (meldung) => {
        sicherungsMeldung = meldung;
        zeichne();
      })
    );

    inhalt.append(erstelleKiHinweis());
    ziel.replaceChildren(...inhalt.childNodes);
  };

  // Kommt die Installations-Aufforderung erst nach dem Zeichnen, Startseite einmal neu zeichnen (Claude, v0.10.1)
  window.addEventListener(
    "kfz-installierbar",
    () => {
      if ((window.location.hash || "#/start").startsWith("#/start") && ziel.isConnected) {
        zeichne();
      }
    },
    { once: true }
  );

  await zeichne();
}
