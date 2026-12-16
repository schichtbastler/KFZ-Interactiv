// app/js/simulationen/messschieber.js

import {
  MAX_MM,
  HAUPT_BREITE,
  HAUPT_PX_PRO_MM,
  SICHTBARE_MM,
  MAX_ANSICHT_START_MM,
  zerlegeMesswert,
  erstelleMessschieberSVGs
} from "./messschieber-svg.js";

const ANZAHL_AUFGABEN = 5;

/**
 * Formatiert Zehntelmillimeter mit deutschem Komma (z. B. 237 -> "23,7").
 * @param {number} zehntel
 * @returns {string}
 */
function formatiereMm(zehntel) {
  return (zehntel / 10).toFixed(1).replace(".", ",");
}

/**
 * Erzeugt einen zufälligen Übungswert zwischen 4,0 und 135,0 mm in 0,1-mm-Schritten.
 * @param {number|null} vorheriger
 * @returns {number} Zehntelmillimeter
 */
function zufaelligerUebungswert(vorheriger) {
  let kandidat = 0;
  for (let versuch = 0; versuch < 10; versuch += 1) {
    kandidat = 40 + Math.floor(Math.random() * 1311);
    if (vorheriger === null || Math.abs(kandidat - vorheriger) >= 25) {
      break;
    }
  }
  return kandidat;
}

/**
 * Parst eine Benutzereingabe (Komma oder Punkt erlaubt) in Zehntelmillimeter.
 * @param {string} eingabe
 * @returns {number|null}
 */
function parseEingabeInZehntel(eingabe) {
  const bereinigt = String(eingabe || "")
    .trim()
    .replace(/\s*mm$/i, "")
    .replace(",", ".");
  // Nur Zehntel: ein 1/10-Nonius liefert keine Hundertstel (Claude, v0.10.1)
  if (!/^\d+(?:\.\d)?$/.test(bereinigt)) {
    return null;
  }
  const zahl = Number(bereinigt);
  if (!Number.isFinite(zahl) || zahl < 0 || zahl > MAX_MM) {
    return null;
  }
  return Math.round(zahl * 10);
}

/**
 * Liefert den Erklärungstext für die Ablesung im Lern- und Feedbackmodus.
 * @param {number} zehntel
 * @returns {string}
 */
function erstelleAbleseErklaerung(zehntel) {
  const info = zerlegeMesswert(zehntel);
  return `Hauptskala: ${info.ganzeMm} mm, Nonius: Strich ${info.noniusStrich} → 0,${info.noniusStrich} mm, Ergebnis ${formatiereMm(
    info.zehntel
  )} mm`;
}

/**
 * Startet die interaktive Messschieber-Simulation (Nonius 1/10 mm).
 * @param {HTMLElement} container
 * @param {{ modus?: "lernen"|"ueben", startWert?: number }} [einstellungen]
 * @returns {{ beenden: () => void }}
 */
export function starte(container, einstellungen = {}) {
  const modus = einstellungen.modus === "ueben" ? "ueben" : "lernen";

  // Zustand (Messwert intern exakt in 0,1-mm-Schritten: 0..1500)
  const startZehntel =
    modus === "ueben"
      ? zufaelligerUebungswert(null)
      : typeof einstellungen.startWert === "number" &&
          Number.isFinite(einstellungen.startWert)
        ? Math.max(0, Math.min(MAX_MM * 10, Math.round(einstellungen.startWert * 10)))
        : 237; // 23,7 mm

  let zehntel = startZehntel;
  let ansichtStartMm = 0;

  // Übungsmodus-Zustand
  let aufgabeNr = 1;
  let richtigeAntworten = 0;
  let aufgabeGeprueft = false;
  let rundeFertig = false;
  let letztesFeedback = null; // { richtig: boolean, text: string }
  let letzteEingabe = ""; // bleibt bei einer ungültigen Eingabe erhalten (Claude, v0.10.1)
  let letzteSteuerungsSignatur = null;

  // Pointer-Zustand für Ziehen von Schieber oder Ausschnitt
  let ziehModus = null; // "schieber" | "ansicht" | null
  let aktiverPointerId = null;
  let startClientX = 0;
  let startZehntelBeiDrag = 0;
  let startAnsichtBeiDrag = 0;

  /**
   * Stellt sicher, dass der Nonius-Bereich im sichtbaren Hauptskala-Ausschnitt liegt.
   */
  function zentriereAusschnittAufWert() {
    const wertMm = zehntel / 10;
    const wunschStart = wertMm - 10;
    ansichtStartMm = Math.max(0, Math.min(MAX_ANSICHT_START_MM, wunschStart));
  }

  /**
   * Schiebt den Ausschnitt sanft mit, falls der Nonius den Rand erreicht.
   */
  function halteWertImSichtfeld() {
    const wertMm = zehntel / 10;
    const linkerPuffer = 4;
    const rechterPuffer = 12;
    if (wertMm < ansichtStartMm + linkerPuffer) {
      ansichtStartMm = Math.max(0, wertMm - linkerPuffer);
    } else if (wertMm + rechterPuffer > ansichtStartMm + SICHTBARE_MM) {
      ansichtStartMm = Math.min(
        MAX_ANSICHT_START_MM,
        wertMm + rechterPuffer - SICHTBARE_MM
      );
    }
  }

  zentriereAusschnittAufWert();

  // DOM aufbauen
  const rahmen = document.createElement("section");
  rahmen.className = "sim-rahmen messschieber-rahmen";

  const svgAnsicht = erstelleMessschieberSVGs();

  // Karte 1: Hauptansicht + Ausschnitt-Schieber
  const hauptKarte = document.createElement("div");
  hauptKarte.className = "karte messschieber-karte";

  const hauptKopf = document.createElement("div");
  hauptKopf.className = "messschieber-kopf";

  const hauptTitel = document.createElement("h3");
  hauptTitel.textContent = "Messschieber (0–150 mm)";

  const ausschnittInfo = document.createElement("span");
  ausschnittInfo.className = "text-gedaempft messschieber-ausschnitt-text";
  hauptKopf.append(hauptTitel, ausschnittInfo);

  const hauptHint = document.createElement("p");
  hauptHint.className = "text-gedaempft messschieber-hinweis";
  hauptHint.textContent =
    modus === "lernen"
      ? "Ziehe den Schieber mit dem Finger oder nutze die Knöpfe darunter."
      : "Lies das Maß in der Lupe genau ab. Der Ausschnitt lässt sich verschieben.";

  const ausschnittRegler = document.createElement("input");
  ausschnittRegler.type = "range";
  ausschnittRegler.className = "sim-regler messschieber-ausschnitt-regler";
  ausschnittRegler.min = "0";
  ausschnittRegler.max = String(Math.ceil(MAX_ANSICHT_START_MM));
  ausschnittRegler.step = "1";
  ausschnittRegler.setAttribute("aria-label", "Sichtbaren Ausschnitt der Hauptskala verschieben");

  const onAusschnittInput = () => {
    ansichtStartMm = Math.max(
      0,
      Math.min(MAX_ANSICHT_START_MM, Number(ausschnittRegler.value) || 0)
    );
    aktualisiereAnzeige();
  };
  ausschnittRegler.addEventListener("input", onAusschnittInput);

  hauptKarte.append(hauptKopf, hauptHint, svgAnsicht.hauptSvg, ausschnittRegler);

  // Karte 2: Lupen-Ansicht
  const lupeKarte = document.createElement("div");
  lupeKarte.className = "karte messschieber-karte";

  const lupeTitel = document.createElement("h3");
  lupeTitel.textContent = "Lupe: Nonius-Bereich (1/10 mm)";

  lupeKarte.append(lupeTitel, svgAnsicht.lupeSvg);

  // Karte 3: Steuerung bzw. Übungsaufgaben
  const steuerKarte = document.createElement("div");
  steuerKarte.className = "karte messschieber-steuerung";

  rahmen.append(hauptKarte, lupeKarte, steuerKarte);

  // === Pointer-Events auf dem Haupt-SVG ===
  function clientDeltaZuMm(deltaClientX) {
    const rect = svgAnsicht.hauptSvg.getBoundingClientRect();
    if (!rect.width) {
      return 0;
    }
    const svgEinheitenProPx = HAUPT_BREITE / rect.width;
    return (deltaClientX * svgEinheitenProPx) / HAUPT_PX_PRO_MM;
  }

  const onPointerDown = (event) => {
    if (aktiverPointerId !== null) {
      return;
    }
    const zielAufSchieber = Boolean(
      event.target &&
        typeof event.target.closest === "function" &&
        event.target.closest('[data-griff="schieber"]')
    );

    if (zielAufSchieber && modus === "lernen") {
      ziehModus = "schieber";
    } else {
      ziehModus = "ansicht";
    }

    aktiverPointerId = event.pointerId;
    startClientX = event.clientX;
    startZehntelBeiDrag = zehntel;
    startAnsichtBeiDrag = ansichtStartMm;

    if (typeof svgAnsicht.hauptSvg.setPointerCapture === "function") {
      try {
        svgAnsicht.hauptSvg.setPointerCapture(event.pointerId);
      } catch {
        // Ignorieren, falls Capture nicht möglich
      }
    }
  };

  const onPointerMove = (event) => {
    if (aktiverPointerId !== event.pointerId || !ziehModus) {
      return;
    }
    const deltaMm = clientDeltaZuMm(event.clientX - startClientX);

    if (ziehModus === "schieber") {
      const neu = Math.round(startZehntelBeiDrag + deltaMm * 10);
      zehntel = Math.max(0, Math.min(MAX_MM * 10, neu));
      halteWertImSichtfeld();
      aktualisiereAnzeige();
    } else if (ziehModus === "ansicht") {
      const neuStart = startAnsichtBeiDrag - deltaMm;
      ansichtStartMm = Math.max(0, Math.min(MAX_ANSICHT_START_MM, neuStart));
      aktualisiereAnzeige();
    }
  };

  const onPointerEnde = (event) => {
    if (aktiverPointerId !== event.pointerId) {
      return;
    }
    if (
      typeof svgAnsicht.hauptSvg.hasPointerCapture === "function" &&
      svgAnsicht.hauptSvg.hasPointerCapture(event.pointerId)
    ) {
      try {
        svgAnsicht.hauptSvg.releasePointerCapture(event.pointerId);
      } catch {
        // Ignorieren
      }
    }
    aktiverPointerId = null;
    ziehModus = null;
  };

  svgAnsicht.hauptSvg.addEventListener("pointerdown", onPointerDown);
  svgAnsicht.hauptSvg.addEventListener("pointermove", onPointerMove);
  svgAnsicht.hauptSvg.addEventListener("pointerup", onPointerEnde);
  svgAnsicht.hauptSvg.addEventListener("pointercancel", onPointerEnde);

  // === Modus-spezifische Steuerung ===
  let lernWertAusgabe = null;
  let lernErklaerungAusgabe = null;

  if (modus === "lernen") {
    const wertKasten = document.createElement("div");
    wertKasten.className = "messschieber-ablesung";
    wertKasten.setAttribute("aria-live", "polite");

    lernWertAusgabe = document.createElement("p");
    lernWertAusgabe.className = "messschieber-wert";

    lernErklaerungAusgabe = document.createElement("p");
    lernErklaerungAusgabe.className = "messschieber-erklaerung";

    wertKasten.append(lernWertAusgabe, lernErklaerungAusgabe);

    const schrittKnoepfe = document.createElement("div");
    schrittKnoepfe.className = "messschieber-knoepfe";

    const schritte = [
      { label: "−1 mm", delta: -10 },
      { label: "−0,1 mm", delta: -1 },
      { label: "+0,1 mm", delta: 1 },
      { label: "+1 mm", delta: 10 }
    ];

    for (const s of schritte) {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "knopf";
      knopf.textContent = s.label;
      knopf.addEventListener("click", () => {
        zehntel = Math.max(0, Math.min(MAX_MM * 10, zehntel + s.delta));
        halteWertImSichtfeld();
        aktualisiereAnzeige();
      });
      schrittKnoepfe.append(knopf);
    }

    steuerKarte.append(wertKasten, schrittKnoepfe);
  }

  /**
   * Baut den Übungsbereich je nach Aufgabenstatus neu auf.
   */
  function zeichneUebungSteuerung() {
    steuerKarte.replaceChildren();

    if (rundeFertig) {
      const titel = document.createElement("h3");
      titel.textContent = "Übungsrunde beendet!";

      const ergebnis = document.createElement("p");
      ergebnis.className = "messschieber-ergebnis";
      ergebnis.setAttribute("aria-live", "polite");
      ergebnis.textContent = `${richtigeAntworten} von ${ANZAHL_AUFGABEN} Ablesungen richtig.`;

      const lob = document.createElement("p");
      lob.className = "text-gedaempft";
      lob.textContent =
        richtigeAntworten === ANZAHL_AUFGABEN
          ? "Perfekt abgelesen – du hast den Nonius sicher im Griff!"
          : richtigeAntworten >= 3
            ? "Gut gemacht! Mit etwas Übung sitzen alle Zehntel sofort."
            : "Tipp: Lies zuerst die ganzen Millimeter links vom 0-Strich ab, dann den genau deckungsgleichen Nonius-Strich.";

      const neuKnopf = document.createElement("button");
      neuKnopf.type = "button";
      neuKnopf.className = "knopf knopf-primaer knopf-voll";
      neuKnopf.textContent = "Neue Übungsrunde starten";
      neuKnopf.addEventListener("click", () => {
        aufgabeNr = 1;
        richtigeAntworten = 0;
        aufgabeGeprueft = false;
        rundeFertig = false;
        letztesFeedback = null;
        letzteEingabe = "";
        zehntel = zufaelligerUebungswert(zehntel);
        zentriereAusschnittAufWert();
        aktualisiereAnzeige();
      });

      steuerKarte.append(titel, ergebnis, lob, neuKnopf);
      return;
    }

    const kopf = document.createElement("div");
    kopf.className = "messschieber-kopf";

    const status = document.createElement("strong");
    status.textContent = `Aufgabe ${aufgabeNr} von ${ANZAHL_AUFGABEN}`;

    const punkte = document.createElement("span");
    punkte.className = "text-gedaempft";
    punkte.textContent = `Richtig: ${richtigeAntworten}`;

    kopf.append(status, punkte);

    const formular = document.createElement("form");
    formular.className = "messschieber-formular";

    const label = document.createElement("label");
    label.className = "formular-label";
    label.htmlFor = "messschieber-eingabe";
    label.textContent = "Abgelesener Wert (in mm):";

    const eingabeZeile = document.createElement("div");
    eingabeZeile.className = "messschieber-eingabe-zeile";

    const eingabe = document.createElement("input");
    eingabe.id = "messschieber-eingabe";
    eingabe.type = "text";
    eingabe.className = "formular-eingabe";
    eingabe.setAttribute("inputmode", "decimal");
    eingabe.setAttribute("autocomplete", "off");
    eingabe.placeholder = "z. B. 23,7";
    eingabe.disabled = aufgabeGeprueft;
    eingabe.value = letzteEingabe;

    const einheit = document.createElement("span");
    einheit.className = "messschieber-einheit";
    einheit.textContent = "mm";

    eingabeZeile.append(eingabe, einheit);
    formular.append(label, eingabeZeile);

    const feedbackBereich = document.createElement("div");
    feedbackBereich.setAttribute("aria-live", "polite");

    if (letztesFeedback) {
      const meldung = document.createElement("p");
      meldung.className = letztesFeedback.richtig
        ? "meldung meldung-erfolg"
        : "meldung meldung-fehler";
      meldung.textContent = letztesFeedback.text;
      feedbackBereich.append(meldung);
    }

    if (!aufgabeGeprueft) {
      const pruefenKnopf = document.createElement("button");
      pruefenKnopf.type = "submit";
      pruefenKnopf.className = "knopf knopf-primaer knopf-voll";
      pruefenKnopf.textContent = "Prüfen";
      formular.append(feedbackBereich, pruefenKnopf);

      formular.addEventListener("submit", (event) => {
        event.preventDefault();
        letzteEingabe = eingabe.value;
        const eingegeben = parseEingabeInZehntel(eingabe.value);
        if (eingegeben === null) {
          letztesFeedback = {
            richtig: false,
            text: "Bitte gib eine Zahl zwischen 0 und 150 mit höchstens einer Nachkommastelle ein (z. B. 23,7) – der Messschieber zeigt Zehntelmillimeter."
          };
          aktualisiereAnzeige();
          return;
        }

        aufgabeGeprueft = true;
        if (eingegeben === zehntel) {
          richtigeAntworten += 1;
          letztesFeedback = {
            richtig: true,
            text: `✓ Richtig! ${erstelleAbleseErklaerung(zehntel)}`
          };
        } else {
          letztesFeedback = {
            richtig: false,
            text: `✗ Nicht ganz (${formatiereMm(
              eingegeben
            )} mm). Richtig ist: ${erstelleAbleseErklaerung(zehntel)}`
          };
        }
        aktualisiereAnzeige();
      });
    } else {
      const weiterKnopf = document.createElement("button");
      weiterKnopf.type = "button";
      weiterKnopf.className = "knopf knopf-primaer knopf-voll";
      weiterKnopf.textContent =
        aufgabeNr < ANZAHL_AUFGABEN ? "Nächste Aufgabe" : "Ergebnis anzeigen";
      weiterKnopf.addEventListener("click", () => {
        if (aufgabeNr < ANZAHL_AUFGABEN) {
          aufgabeNr += 1;
          aufgabeGeprueft = false;
          letztesFeedback = null;
          letzteEingabe = "";
          zehntel = zufaelligerUebungswert(zehntel);
          zentriereAusschnittAufWert();
        } else {
          rundeFertig = true;
        }
        aktualisiereAnzeige();
      });
      formular.append(feedbackBereich, weiterKnopf);
    }

    steuerKarte.append(kopf, formular);
  }

  /**
   * Synchronisiert beide SVGs, Regler und Texte mit dem aktuellen Zustand.
   */
  function aktualisiereAnzeige() {
    // Im Lernmodus immer mit Hervorhebung, im Üben-Modus erst nach Prüfung als Lernhilfe
    const zeigeHilfe = modus === "lernen" || aufgabeGeprueft;

    svgAnsicht.aktualisiere(zehntel, ansichtStartMm, zeigeHilfe);

    ausschnittRegler.value = String(Math.round(ansichtStartMm));
    const endeMm = Math.min(MAX_MM, Math.round(ansichtStartMm + SICHTBARE_MM));
    ausschnittInfo.textContent = `Ausschnitt: ${Math.round(
      ansichtStartMm
    )}–${endeMm} mm`;

    if (modus === "lernen" && lernWertAusgabe && lernErklaerungAusgabe) {
      lernWertAusgabe.textContent = `Messwert: ${formatiereMm(zehntel)} mm`;
      lernErklaerungAusgabe.textContent = erstelleAbleseErklaerung(zehntel);
    } else if (modus === "ueben") {
      // Nur neu aufbauen, wenn sich die Aufgabe geändert hat – sonst würde beim
      // Verschieben des Ausschnitts die Eingabe gelöscht und die Tastatur geschlossen (Claude).
      const signatur = `${aufgabeNr}|${aufgabeGeprueft}|${rundeFertig}|${
        letztesFeedback ? letztesFeedback.text : ""
      }`;
      if (signatur !== letzteSteuerungsSignatur) {
        letzteSteuerungsSignatur = signatur;
        zeichneUebungSteuerung();
      }
    }
  }

  container.replaceChildren(rahmen);
  aktualisiereAnzeige();

  return {
    beenden() {
      ausschnittRegler.removeEventListener("input", onAusschnittInput);
      svgAnsicht.hauptSvg.removeEventListener("pointerdown", onPointerDown);
      svgAnsicht.hauptSvg.removeEventListener("pointermove", onPointerMove);
      svgAnsicht.hauptSvg.removeEventListener("pointerup", onPointerEnde);
      svgAnsicht.hauptSvg.removeEventListener("pointercancel", onPointerEnde);
      container.replaceChildren();
    }
  };
}
