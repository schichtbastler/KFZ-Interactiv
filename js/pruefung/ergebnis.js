// app/js/pruefung/ergebnis.js

import { speicherePruefung } from "../speicher.js";
import { formatiereText } from "../text.js";
import {
  berechneNote,
  formatiereZahlDE,
  formatiereDauerText
} from "./helfer.js";
import {
  bewerteAufgabe,
  formatiereAntwortText,
  formatiereLoesungText
} from "./aufgaben.js";
import { verwerfeLaufendePruefung } from "./durchgang.js";

/**
 * Lesbarer Name für eine Lernfeld-ID (Claude): "LF03" -> "Lernfeld 3", "BB01" -> "Beruf und Betrieb".
 */
// Eindeutige Namen, damit z. B. BB01 und BB05 in „Deine Schwächen“ unterscheidbar sind (Claude, v0.10.1)
const BB_NAMEN = {
  BB01: "Ausbildung: Rechte und Pflichten",
  BB02: "Sicher arbeiten",
  BB03: "Umweltschutz und Entsorgung",
  BB04: "Kunde, Auftrag und Qualität",
  BB05: "Arbeitswelt und Sozialversicherung"
};
function lernfeldName(id) {
  const lf = /^LF(\d{1,2})([A-Z]?)$/.exec(String(id));
  if (lf) return `Lernfeld ${Number(lf[1])}${lf[2] ? ` (${lf[2]})` : ""}`;
  if (/^BB/.test(String(id))) return BB_NAMEN[id] ? `Beruf und Betrieb: ${BB_NAMEN[id]}` : "Beruf und Betrieb";
  return String(id);
}

/**
 * Berechnet Gesamtpunkte, Prozent, Note, Bestanden-Status und Schwächen je Lernfeld.
 * @param {object} laufend
 * @param {object[]} aufgaben
 * @param {Array<{ ab: number, note: number, text?: string }>} notenschluessel
 */
export function berechnePruefungsErgebnis(laufend, aufgaben, notenschluessel) {
  let erreichtePunkte = 0;
  let moeglichePunkte = 0;
  const details = [];
  const verlustProLernfeld = new Map();

  for (const aufgabe of aufgaben) {
    const antwort = laufend.antworten ? laufend.antworten[aufgabe.id] : null;
    const bewertung = bewerteAufgabe(aufgabe, antwort);

    erreichtePunkte += bewertung.punkte;
    moeglichePunkte += bewertung.max;

    const verloren = Math.max(0, bewertung.max - bewertung.punkte);
    if (verloren > 0 && aufgabe.lernfeld) {
      const bisher = verlustProLernfeld.get(aufgabe.lernfeld) || {
        lernfeld: aufgabe.lernfeld,
        verloren: 0,
        max: 0
      };
      bisher.verloren += verloren;
      bisher.max += bewertung.max;
      verlustProLernfeld.set(aufgabe.lernfeld, bisher);
    }

    details.push({
      aufgabe,
      antwort,
      bewertung
    });
  }

  const prozent =
    moeglichePunkte > 0
      ? Math.round((erreichtePunkte / moeglichePunkte) * 100)
      : 0;
  const noteObj = berechneNote(prozent, notenschluessel);
  const bestanden = prozent >= 50;

  const schwaechen = Array.from(verlustProLernfeld.values()).sort(
    (a, b) => b.verloren - a.verloren
  );

  const dauerSek =
    typeof laufend.dauerSek === "number"
      ? laufend.dauerSek
      : Math.max(1, Math.floor((Date.now() - laufend.startZeit) / 1000));

  return {
    bereichId: laufend.bereichId,
    bereichTitel: laufend.bereichTitel || laufend.bereichId,
    modus: laufend.modus,
    erreichtePunkte,
    moeglichePunkte,
    prozent,
    note: noteObj.note,
    noteText: noteObj.text,
    bestanden,
    dauerSek,
    schwaechen,
    schwaechenIds: schwaechen.map((s) => s.lernfeld),
    details
  };
}

/**
 * Speichert das Ergebnis in speicher.js und rendert die Ergebnisseite.
 *
 * @param {HTMLElement} ziel
 * @param {object} auswertung Rückgabewert von berechnePruefungsErgebnis
 * @param {{ onZurueck: () => void, onNochmal: () => void }} callbacks
 */
export function renderErgebnis(ziel, auswertung, callbacks) {
  // Laufenden Durchgang entfernen und Ergebnis dauerhaft sichern
  verwerfeLaufendePruefung();
  speicherePruefung({
    bereich: auswertung.bereichId,
    modus: auswertung.modus,
    punkte: auswertung.prozent,
    note: auswertung.note,
    dauerSek: auswertung.dauerSek,
    schwaechen: auswertung.schwaechenIds
  });

  const rahmen = document.createElement("div");
  rahmen.className = "pruef-ergebnis";

  // === Zusammenfassung ===
  const kopfKarte = document.createElement("section");
  kopfKarte.className = "karte pruef-ergebnis-karte";

  const titel = document.createElement("h2");
  titel.tabIndex = -1;
  titel.textContent =
    auswertung.modus === "pruefung" ? "Prüfungsergebnis" : "Übungsergebnis";

  const bereichInfo = document.createElement("p");
  bereichInfo.className = "text-gedaempft";
  bereichInfo.textContent = auswertung.bereichTitel;

  const statusBanner = document.createElement("p");
  statusBanner.className = auswertung.bestanden
    ? "meldung meldung-erfolg"
    : "meldung meldung-fehler";
  statusBanner.setAttribute("aria-live", "polite");
  statusBanner.textContent = auswertung.bestanden
    ? `✓ Bestanden – Note ${auswertung.note} (${auswertung.noteText})`
    : `✗ Nicht bestanden – Note ${auswertung.note} (${auswertung.noteText}, ab 50 % ausreichend)`;

  const kennzahlen = document.createElement("dl");
  kennzahlen.className = "pruef-kennzahlen";

  const eintraege = [
    ["Ergebnis", `${auswertung.prozent} %`],
    ["Note", `${auswertung.note} (${auswertung.noteText})`],
    [
      "Punkte",
      `${formatiereZahlDE(auswertung.erreichtePunkte, 1)} / ${formatiereZahlDE(
        auswertung.moeglichePunkte,
        1
      )}`
    ],
    ["Benötigte Zeit", formatiereDauerText(auswertung.dauerSek)]
  ];

  for (const [label, wert] of eintraege) {
    const box = document.createElement("div");
    box.className = "pruef-kennzahl";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = wert;
    box.append(dt, dd);
    kennzahlen.append(box);
  }

  const aktionen = document.createElement("div");
  aktionen.className = "knopf-gruppe";

  const nochmalKnopf = document.createElement("button");
  nochmalKnopf.type = "button";
  nochmalKnopf.className = "knopf";
  nochmalKnopf.textContent = "Neuer Durchgang";
  nochmalKnopf.addEventListener("click", callbacks.onNochmal);

  const uebersichtKnopf = document.createElement("button");
  uebersichtKnopf.type = "button";
  uebersichtKnopf.className = "knopf knopf-primaer";
  uebersichtKnopf.textContent = "Zur Übersicht";
  uebersichtKnopf.addEventListener("click", callbacks.onZurueck);

  aktionen.append(nochmalKnopf, uebersichtKnopf);
  kopfKarte.append(titel, bereichInfo, statusBanner, kennzahlen, aktionen);
  rahmen.append(kopfKarte);

  // === Schwächen nach Lernfeld ===
  const schwaechenKarte = document.createElement("section");
  schwaechenKarte.className = "karte";

  const schwaechenTitel = document.createElement("h3");
  schwaechenTitel.textContent = "Deine Schwächen";
  schwaechenKarte.append(schwaechenTitel);

  if (auswertung.schwaechen.length === 0) {
    const lob = document.createElement("p");
    lob.textContent =
      "Keine Punktverluste – in allen geprüften Lernfeldern volle Punktzahl!";
    schwaechenKarte.append(lob);
  } else {
    const liste = document.createElement("ul");
    liste.className = "pruef-schwaechen-liste";

    for (const s of auswertung.schwaechen) {
      const li = document.createElement("li");
      li.className = "pruef-schwaeche-zeile";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = lernfeldName(s.lernfeld);
      const verlust = document.createElement("p");
      verlust.className = "text-gedaempft pruef-schwaeche-verlust";
      verlust.textContent = `${formatiereZahlDE(s.verloren, 1)} Punkte verloren`;
      info.append(name, verlust);

      const link = document.createElement("a");
      link.className = "knopf";
      link.href = `#/lernen/${encodeURIComponent(s.lernfeld)}`;
      link.textContent = "Zum Lernfeld";

      li.append(info, link);
      liste.append(li);
    }

    schwaechenKarte.append(liste);
  }
  rahmen.append(schwaechenKarte);

  // === Aufklappbare Aufgabenliste ===
  const detailsKarte = document.createElement("section");
  detailsKarte.className = "karte";

  const detailsTitel = document.createElement("h3");
  detailsTitel.textContent = "Alle Aufgaben im Überblick";
  detailsKarte.append(detailsTitel);

  const aufgabenListe = document.createElement("div");
  aufgabenListe.className = "pruef-review-liste";

  auswertung.details.forEach(({ aufgabe, antwort, bewertung }, idx) => {
    const item = document.createElement("details");
    item.className = `pruef-review-eintrag pruef-review-${bewertung.status}`;

    const summary = document.createElement("summary");
    summary.className = "pruef-review-kopf";

    const symbol = document.createElement("span");
    symbol.className = "pruef-review-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent =
      bewertung.status === "richtig"
        ? "✓"
        : bewertung.status === "teilweise"
          ? "◐"
          : "✗";

    const nummer = document.createElement("span");
    nummer.className = "pruef-review-titel";
    nummer.textContent = `Aufgabe ${idx + 1}${
      aufgabe.lernfeld ? ` (${lernfeldName(aufgabe.lernfeld)})` : ""
    }`;

    const punkte = document.createElement("span");
    punkte.className = "pruef-review-punkte";
    punkte.textContent = `${formatiereZahlDE(
      bewertung.punkte,
      1
    )}/${formatiereZahlDE(bewertung.max, 1)} Pkt.`;

    summary.append(symbol, nummer, punkte);

    const inhalt = document.createElement("div");
    inhalt.className = "pruef-review-inhalt";

    const frageP = document.createElement("p");
    frageP.className = "pruef-review-frage";
    frageP.append(formatiereText(aufgabe.frage || ""));

    const eigenLabel = document.createElement("p");
    eigenLabel.className = "pruef-muster-titel";
    eigenLabel.textContent = "Deine Antwort:";
    const eigenP = document.createElement("p");
    eigenP.className = "pruef-review-wert";
    eigenP.append(formatiereText(formatiereAntwortText(aufgabe, antwort)));

    const loesungLabel = document.createElement("p");
    loesungLabel.className = "pruef-muster-titel";
    loesungLabel.textContent = "Richtige Lösung:";
    const loesungP = document.createElement("p");
    loesungP.className = "pruef-review-wert";
    loesungP.append(formatiereText(formatiereLoesungText(aufgabe)));

    inhalt.append(frageP, eigenLabel, eigenP, loesungLabel, loesungP);

    if (aufgabe.erklaerung) {
      const erklLabel = document.createElement("p");
      erklLabel.className = "pruef-muster-titel";
      erklLabel.textContent = "Erklärung:";
      const erklP = document.createElement("p");
      erklP.className = "pruef-review-erklaerung";
      erklP.append(formatiereText(aufgabe.erklaerung));
      inhalt.append(erklLabel, erklP);
    }

    item.append(summary, inhalt);
    aufgabenListe.append(item);
  });

  detailsKarte.append(aufgabenListe);
  rahmen.append(detailsKarte);

  ziel.replaceChildren(rahmen);
  window.scrollTo(0, 0);
  titel.focus({ preventScroll: true });
}
