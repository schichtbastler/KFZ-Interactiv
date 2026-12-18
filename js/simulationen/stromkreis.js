// app/js/simulationen/stromkreis.js

import {
  U0_MIN,
  U0_MAX,
  U0_STANDARD,
  FEHLER_LISTE,
  FEHLER_IDS,
  berechneStromkreis,
  erklaereFehler,
  formatiereZahlDE
} from "./stromkreis-modell.js";
import { erstelleStromkreisSVG } from "./stromkreis-svg.js";

/**
 * Wählt zufällig eine Fehler-ID aus der erlaubten Liste (möglichst nicht die vorherige).
 */
function waehleZufallsFehler(erlaubteIds, vorheriger) {
  const gueltig = erlaubteIds.filter((id) => FEHLER_IDS.includes(id));
  const pool = gueltig.length > 0 ? gueltig : FEHLER_IDS;
  if (pool.length === 1) {
    return pool[0];
  }
  const alternativen = pool.filter((id) => id !== vorheriger);
  const auswahl = alternativen.length > 0 ? alternativen : pool;
  return auswahl[Math.floor(Math.random() * auswahl.length)];
}

/**
 * Startet die interaktive Bremsleuchten-Stromkreis-Simulation.
 * @param {HTMLElement} container
 * @param {{ modus?: "frei"|"fehlersuche", fehler?: string[], aufgabe?: string }} [einstellungen]
 * @returns {{ beenden: () => void }}
 */
export function starte(container, einstellungen = {}) {
  const modus = einstellungen.modus === "fehlersuche" ? "fehlersuche" : "frei";
  const erlaubteFehler = Array.isArray(einstellungen.fehler)
    ? einstellungen.fehler
    : FEHLER_IDS;

  // Simulationszustand
  const zustand = {
    u0: U0_STANDARD,
    bremseGetreten: modus === "fehlersuche",
    fehler:
      modus === "fehlersuche" ? waehleZufallsFehler(erlaubteFehler, null) : null,
    sicherungDurchgebrannt: false,
    spitzeRot: "M1",
    spitzeSchwarz: "M7",
    aktiveSpitze: "rot", // "rot" | "schwarz"
    stromZangeAktiv: false,
    messungen: 0,
    diagnoseOffen: false,
    diagnoseErgebnis: null, // { richtig: boolean, gewaehlt: string, erklaerung: string }
    sicherungsHinweis: ""
  };

  let aktuellesErgebnis = berechneStromkreis(zustand);
  zustand.sicherungDurchgebrannt = aktuellesErgebnis.sicherungDurchgebrannt;

  // Animation und prefers-reduced-motion
  const motionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  let reduzierteBewegung = Boolean(motionQuery && motionQuery.matches);
  let animationsId = null;
  let letzterZeitstempel = 0;
  let stromPhase = 0;
  let beendet = false;

  // Grundstruktur aufbauen
  const rahmen = document.createElement("section");
  rahmen.className = "sim-rahmen";

  // Aufgabenbereich im Fehlersuche-Modus
  const aufgabenKasten = document.createElement("div");
  aufgabenKasten.className = "karte sim-aufgabe";
  const aufgabenText = document.createElement("p");
  aufgabenText.className = "sim-aufgabe-text";
  aufgabenText.textContent =
    einstellungen.aufgabe ||
    "Die Bremsleuchte ist dunkel/zu schwach. Miss und finde den Fehler.";
  const messZaehler = document.createElement("p");
  messZaehler.className = "sim-zaehler text-gedaempft";
  aufgabenKasten.append(aufgabenText, messZaehler);

  if (modus === "fehlersuche") {
    rahmen.append(aufgabenKasten);
  }

  // SVG-Bühne
  const svgKarte = document.createElement("div");
  svgKarte.className = "sim-svg-buehne";

  // Eine Messung zählt erst, wenn ein neues Messpaar fertig gesetzt ist –
  // nicht bei jeder einzelnen Spitze und nicht bei einer Wiederholung (v0.14.1)
  let letztesPaar = `${zustand.spitzeRot}|${zustand.spitzeSchwarz}`;
  let gezielteSpitze = false; // Spitze per Knopf gewählt → Einzelwechsel zählt sofort
  const svgAnsicht = erstelleStromkreisSVG((punktId) => {
    let paarFertig = gezielteSpitze;
    gezielteSpitze = false;
    if (zustand.aktiveSpitze === "rot") {
      zustand.spitzeRot = punktId;
      zustand.aktiveSpitze = "schwarz";
    } else {
      zustand.spitzeSchwarz = punktId;
      zustand.aktiveSpitze = "rot";
      paarFertig = true;
    }
    const paar = `${zustand.spitzeRot}|${zustand.spitzeSchwarz}`;
    if (
      modus === "fehlersuche" &&
      paarFertig &&
      zustand.spitzeRot !== zustand.spitzeSchwarz &&
      paar !== letztesPaar
    ) {
      zustand.messungen += 1;
      letztesPaar = paar;
    }
    aktualisiereOberflaeche();
  });

  svgKarte.append(svgAnsicht.svg);
  rahmen.append(svgKarte);

  // Hinweis bei durchgebrannter Sicherung
  const sicherungBanner = document.createElement("div");
  sicherungBanner.className = "sim-sicherung-banner";
  sicherungBanner.setAttribute("aria-live", "polite");
  rahmen.append(sicherungBanner);

  // === Virtuelles Multimeter ===
  const multimeter = document.createElement("section");
  multimeter.className = "multimeter-gehaeuse";
  multimeter.setAttribute("aria-label", "Virtuelles Multimeter");

  const mmKopf = document.createElement("div");
  mmKopf.className = "multimeter-kopf";

  const mmDrehschalter = document.createElement("span");
  mmDrehschalter.className = "multimeter-modus";
  mmDrehschalter.textContent = "V DC";

  const mmTitel = document.createElement("span");
  mmTitel.className = "multimeter-titel";
  mmTitel.textContent = "Multimeter";

  mmKopf.append(mmTitel, mmDrehschalter);

  const mmDisplay = document.createElement("div");
  mmDisplay.className = "multimeter-display";
  mmDisplay.setAttribute("aria-live", "polite");

  const mmWert = document.createElement("div");
  mmWert.className = "multimeter-wert";

  const mmStromAnzeige = document.createElement("div");
  mmStromAnzeige.className = "multimeter-strom";

  mmDisplay.append(mmWert, mmStromAnzeige);

  const mmAnleitung = document.createElement("p");
  mmAnleitung.className = "multimeter-anleitung";

  const spitzenLeiste = document.createElement("div");
  spitzenLeiste.className = "knopf-gruppe multimeter-spitzen";

  const rotKnopf = document.createElement("button");
  rotKnopf.type = "button";
  rotKnopf.className = "knopf multimeter-spitze-rot";
  rotKnopf.addEventListener("click", () => {
    zustand.aktiveSpitze = "rot";
    gezielteSpitze = true;
    aktualisiereOberflaeche();
  });

  const schwarzKnopf = document.createElement("button");
  schwarzKnopf.type = "button";
  schwarzKnopf.className = "knopf multimeter-spitze-schwarz";
  schwarzKnopf.addEventListener("click", () => {
    zustand.aktiveSpitze = "schwarz";
    gezielteSpitze = true;
    aktualisiereOberflaeche();
  });

  spitzenLeiste.append(rotKnopf, schwarzKnopf);

  const zangeKnopf = document.createElement("button");
  zangeKnopf.type = "button";
  zangeKnopf.className = "knopf knopf-voll multimeter-zange";
  zangeKnopf.addEventListener("click", () => {
    zustand.stromZangeAktiv = !zustand.stromZangeAktiv;
    aktualisiereOberflaeche();
  });

  multimeter.append(mmKopf, mmDisplay, mmAnleitung, spitzenLeiste, zangeKnopf);
  rahmen.append(multimeter);

  // === Bedienfeld (Schalter, Sicherung, und je nach Modus Regler/Diagnose) ===
  const bedienKarte = document.createElement("section");
  bedienKarte.className = "karte sim-bedienung";

  const hauptAktionen = document.createElement("div");
  hauptAktionen.className = "knopf-gruppe";

  const pedalKnopf = document.createElement("button");
  pedalKnopf.type = "button";
  pedalKnopf.className = "knopf knopf-primaer";
  pedalKnopf.addEventListener("click", () => {
    zustand.bremseGetreten = !zustand.bremseGetreten;
    zustand.sicherungsHinweis = "";
    berechneUndAktualisiere();
  });

  const sicherungKnopf = document.createElement("button");
  sicherungKnopf.type = "button";
  sicherungKnopf.className = "knopf";
  sicherungKnopf.textContent = "Sicherung ersetzen";
  sicherungKnopf.addEventListener("click", () => {
    zustand.sicherungDurchgebrannt = false;
    zustand.sicherungsHinweis = "";
    berechneUndAktualisiere(true);
  });

  hauptAktionen.append(pedalKnopf, sicherungKnopf);
  bedienKarte.append(hauptAktionen);

  // Elemente nur für Modus "frei"
  let spannungsWertText = null;
  let spannungsRegler = null;
  let fehlerAuswahl = null;
  let liveWerteContainer = null;

  if (modus === "frei") {
    const reglerGruppe = document.createElement("div");
    reglerGruppe.className = "sim-regler-gruppe";

    const reglerKopf = document.createElement("div");
    reglerKopf.className = "sim-regler-kopf";

    const reglerLabel = document.createElement("label");
    reglerLabel.htmlFor = "sim-u0-regler";
    reglerLabel.textContent = "Batteriespannung U0";

    spannungsWertText = document.createElement("strong");
    reglerKopf.append(reglerLabel, spannungsWertText);

    spannungsRegler = document.createElement("input");
    spannungsRegler.id = "sim-u0-regler";
    spannungsRegler.type = "range";
    spannungsRegler.className = "sim-regler";
    spannungsRegler.min = String(U0_MIN);
    spannungsRegler.max = String(U0_MAX);
    spannungsRegler.step = "0.1";
    spannungsRegler.value = String(zustand.u0);
    spannungsRegler.addEventListener("input", () => {
      zustand.u0 = Number(spannungsRegler.value);
      berechneUndAktualisiere();
    });

    reglerGruppe.append(reglerKopf, spannungsRegler);

    const fehlerGruppe = document.createElement("div");
    fehlerGruppe.className = "sim-auswahl-gruppe";

    const fehlerLabel = document.createElement("label");
    fehlerLabel.className = "formular-label";
    fehlerLabel.htmlFor = "sim-fehler-auswahl";
    fehlerLabel.textContent = "Fehler einbauen";

    fehlerAuswahl = document.createElement("select");
    fehlerAuswahl.id = "sim-fehler-auswahl";
    fehlerAuswahl.className = "formular-auswahl";

    const keinFehlerOption = document.createElement("option");
    keinFehlerOption.value = "";
    keinFehlerOption.textContent = "Keiner (Stromkreis in Ordnung)";
    fehlerAuswahl.append(keinFehlerOption);

    for (const f of FEHLER_LISTE) {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = f.titel;
      fehlerAuswahl.append(opt);
    }

    fehlerAuswahl.addEventListener("change", () => {
      zustand.fehler = fehlerAuswahl.value || null;
      zustand.sicherungDurchgebrannt = false;
      zustand.sicherungsHinweis = "";
      berechneUndAktualisiere();
    });

    fehlerGruppe.append(fehlerLabel, fehlerAuswahl);

    liveWerteContainer = document.createElement("dl");
    liveWerteContainer.className = "sim-livewerte";

    bedienKarte.append(reglerGruppe, fehlerGruppe, liveWerteContainer);
  }

  // Elemente nur für Modus "fehlersuche"
  let diagnoseBereich = null;
  if (modus === "fehlersuche") {
    diagnoseBereich = document.createElement("div");
    diagnoseBereich.className = "sim-diagnose-bereich";
    bedienKarte.append(diagnoseBereich);
  }

  rahmen.append(bedienKarte);
  container.replaceChildren(rahmen);

  /**
   * Baut die Live-Werte im freien Modus neu auf.
   */
  function aktualisiereLiveWerte() {
    if (!liveWerteContainer) {
      return;
    }
    const eintraege = [
      ["Leerlaufspannung U0", `${formatiereZahlDE(aktuellesErgebnis.u0, 1)} V`],
      ["Strom I", `${formatiereZahlDE(aktuellesErgebnis.strom, 2)} A`],
      [
        "Spannung an Lampe",
        `${formatiereZahlDE(aktuellesErgebnis.spannungLampe, 2)} V`
      ],
      [
        "Leistung der Lampe",
        `${formatiereZahlDE(aktuellesErgebnis.leistungLampe, 1)} W (${Math.round(
          aktuellesErgebnis.helligkeit
        )} %)`
      ]
    ];

    liveWerteContainer.replaceChildren();
    for (const [bezeichnung, wert] of eintraege) {
      const zelle = document.createElement("div");
      zelle.className = "sim-livewert";

      const dt = document.createElement("dt");
      dt.textContent = bezeichnung;

      const dd = document.createElement("dd");
      dd.textContent = wert;

      zelle.append(dt, dd);
      liveWerteContainer.append(zelle);
    }
  }

  /**
   * Zeichnet Diagnose-Steuerung und Auswertung im Fehlersuche-Modus.
   */
  function aktualisiereDiagnose() {
    if (!diagnoseBereich) {
      return;
    }
    diagnoseBereich.replaceChildren();

    const aktionsLeiste = document.createElement("div");
    aktionsLeiste.className = "knopf-gruppe";

    const diagnoseKnopf = document.createElement("button");
    diagnoseKnopf.type = "button";
    diagnoseKnopf.className = "knopf knopf-primaer";
    diagnoseKnopf.textContent = zustand.diagnoseOffen
      ? "Diagnose schließen"
      : "Diagnose stellen";
    diagnoseKnopf.addEventListener("click", () => {
      zustand.diagnoseOffen = !zustand.diagnoseOffen;
      aktualisiereDiagnose();
    });

    const neuerFallKnopf = document.createElement("button");
    neuerFallKnopf.type = "button";
    neuerFallKnopf.className = "knopf";
    neuerFallKnopf.textContent = "Neuer Fall";
    neuerFallKnopf.addEventListener("click", () => {
      zustand.fehler = waehleZufallsFehler(erlaubteFehler, zustand.fehler);
      zustand.bremseGetreten = true;
      zustand.sicherungDurchgebrannt = false;
      zustand.sicherungsHinweis = "";
      zustand.messungen = 0;
      letztesPaar = `${zustand.spitzeRot}|${zustand.spitzeSchwarz}`;
      zustand.diagnoseOffen = false;
      zustand.diagnoseErgebnis = null;
      berechneUndAktualisiere();
    });

    // Nach einer Diagnose nur noch „Neuer Fall“ anbieten (sonst toter Knopf), Claude v0.10.1
    if (zustand.diagnoseErgebnis) {
      aktionsLeiste.append(neuerFallKnopf);
    } else {
      aktionsLeiste.append(diagnoseKnopf, neuerFallKnopf);
    }
    diagnoseBereich.append(aktionsLeiste);

    if (zustand.diagnoseOffen && !zustand.diagnoseErgebnis) {
      const liste = document.createElement("div");
      liste.className = "sim-diagnose-liste";

      const frage = document.createElement("p");
      frage.className = "sim-diagnose-frage";
      frage.textContent = "Welchen Fehler hast du gemessen?";
      liste.append(frage);

      for (const f of FEHLER_LISTE) {
        const optionKnopf = document.createElement("button");
        optionKnopf.type = "button";
        optionKnopf.className = "knopf sim-diagnose-option";
        optionKnopf.textContent = f.titel;
        optionKnopf.addEventListener("click", () => {
          zustand.diagnoseErgebnis = {
            richtig: f.id === zustand.fehler,
            gewaehlt: f.titel,
            erklaerung: erklaereFehler(zustand.fehler, zustand.u0)
          };
          zustand.diagnoseOffen = false;
          aktualisiereDiagnose();
        });
        liste.append(optionKnopf);
      }

      diagnoseBereich.append(liste);
    }

    if (zustand.diagnoseErgebnis) {
      const ergebnisKasten = document.createElement("div");
      ergebnisKasten.className = zustand.diagnoseErgebnis.richtig
        ? "meldung meldung-erfolg sim-diagnose-ergebnis"
        : "meldung meldung-fehler sim-diagnose-ergebnis";
      ergebnisKasten.setAttribute("aria-live", "polite");

      const status = document.createElement("p");
      status.className = "sim-diagnose-status";
      status.textContent = zustand.diagnoseErgebnis.richtig
        ? `✓ Richtig diagnostiziert nach ${zustand.messungen} Messungen!`
        : `✗ Nicht ganz – deine Auswahl: „${zustand.diagnoseErgebnis.gewaehlt}“.`;

      const erklaerung = document.createElement("p");
      erklaerung.className = "sim-diagnose-erklaerung";
      erklaerung.textContent = zustand.diagnoseErgebnis.erklaerung;

      ergebnisKasten.append(status, erklaerung);
      diagnoseBereich.append(ergebnisKasten);
    }
  }

  /**
   * Synchronisiert SVG, Multimeter und Bedienelemente mit dem aktuellen Zustand.
   */
  function aktualisiereOberflaeche() {
    // SVG aktualisieren
    const schalterVisuellZu =
      modus === "fehlersuche"
        ? zustand.bremseGetreten
        : aktuellesErgebnis.schalterElektrischZu;

    svgAnsicht.aktualisiere(aktuellesErgebnis, {
      schalterVisuellZu,
      spitzeRot: zustand.spitzeRot,
      spitzeSchwarz: zustand.spitzeSchwarz
    });

    if (reduzierteBewegung || aktuellesErgebnis.strom <= 0.001) {
      svgAnsicht.aktualisiereStromPunkte(stromPhase, aktuellesErgebnis.strom);
    }

    // Multimeter-Anzeige berechnen
    const potRot = aktuellesErgebnis.potenziale[zustand.spitzeRot];
    const potSchwarz = aktuellesErgebnis.potenziale[zustand.spitzeSchwarz];
    const spannung =
      typeof potRot === "number" && typeof potSchwarz === "number"
        ? potRot - potSchwarz
        : null;

    mmWert.textContent =
      spannung !== null ? `${formatiereZahlDE(spannung, 2)} V` : "--,-- V";

    if (zustand.stromZangeAktiv) {
      mmStromAnzeige.hidden = false;
      mmStromAnzeige.textContent = `Strom im Kreis: ${formatiereZahlDE(
        aktuellesErgebnis.strom,
        2
      )} A`;
    } else {
      mmStromAnzeige.hidden = true;
    }

    mmAnleitung.textContent =
      zustand.aktiveSpitze === "rot"
        ? "Tippe im Schaltplan auf einen Messpunkt für die ROTE Spitze (+)."
        : "Tippe im Schaltplan auf einen Messpunkt für die SCHWARZE Spitze (−).";

    rotKnopf.textContent = `Rote Spitze: ${zustand.spitzeRot}`;
    rotKnopf.classList.toggle("aktiv", zustand.aktiveSpitze === "rot");
    rotKnopf.setAttribute("aria-pressed", String(zustand.aktiveSpitze === "rot"));

    schwarzKnopf.textContent = `Schwarze Spitze: ${zustand.spitzeSchwarz}`;
    schwarzKnopf.classList.toggle("aktiv", zustand.aktiveSpitze === "schwarz");
    schwarzKnopf.setAttribute(
      "aria-pressed",
      String(zustand.aktiveSpitze === "schwarz")
    );

    zangeKnopf.textContent = zustand.stromZangeAktiv
      ? "Strommesszange ausblenden"
      : "Strom im Kreis anzeigen (Strommesszange)";
    zangeKnopf.setAttribute("aria-pressed", String(zustand.stromZangeAktiv));

    // Pedal- und Sicherungsknopf
    pedalKnopf.textContent = zustand.bremseGetreten
      ? "Bremspedal loslassen (Schalter öffnen)"
      : "Bremspedal treten (Schalter schließen)";
    pedalKnopf.setAttribute("aria-pressed", String(zustand.bremseGetreten));

    sicherungKnopf.disabled = !zustand.sicherungDurchgebrannt;

    sicherungBanner.replaceChildren();
    if (zustand.sicherungDurchgebrannt) {
      const p = document.createElement("p");
      p.className = "meldung meldung-fehler";
      p.textContent =
        zustand.sicherungsHinweis ||
        "Die 10-A-Sicherung ist durchgebrannt! Du kannst sie unten ersetzen.";
      sicherungBanner.append(p);
    }

    if (modus === "frei" && spannungsWertText) {
      spannungsWertText.textContent = `${formatiereZahlDE(zustand.u0, 1)} V`;
      aktualisiereLiveWerte();
    }

    if (modus === "fehlersuche") {
      messZaehler.textContent = `Messungen: ${zustand.messungen}`;
      aktualisiereDiagnose();
    }

    starteOderStoppeAnimation();
  }

  /**
   * Berechnet das Physikmodell neu und aktualisiert die Ansicht.
   * @param {boolean} [warErsatz=false]
   */
  function berechneUndAktualisiere(warErsatz = false) {
    aktuellesErgebnis = berechneStromkreis(zustand);
    zustand.sicherungDurchgebrannt = aktuellesErgebnis.sicherungDurchgebrannt;

    if (aktuellesErgebnis.sicherungNeuDurchgebrannt) {
      // In der Fehlersuche die Ursache (Überstrom) nicht verraten – nur, was man sieht.
      zustand.sicherungsHinweis = modus === "fehlersuche"
        ? (warErsatz
          ? "Die neue Sicherung ist sofort wieder durchgebrannt!"
          : "Die Sicherung ist durchgebrannt.")
        : warErsatz
        ? "Achtung: Die neue Sicherung ist sofort wieder durchgebrannt (Überstrom > 15 A)!"
        : "Die 10-A-Sicherung ist wegen Überstrom (> 15 A) durchgebrannt!";
    }

    aktualisiereOberflaeche();
  }

  /**
   * Animationsschleife für den Stromfluss (proportional zu I, respektiert prefers-reduced-motion).
   */
  function animationsSchritt(zeitstempel) {
    if (beendet) {
      return;
    }
    if (!letzterZeitstempel) {
      letzterZeitstempel = zeitstempel;
    }
    const deltaSek = Math.min(0.1, (zeitstempel - letzterZeitstempel) / 1000);
    letzterZeitstempel = zeitstempel;

    if (aktuellesErgebnis.strom > 0.001 && !reduzierteBewegung) {
      // Geschwindigkeit proportional zur Stromstärke I
      stromPhase = (stromPhase + deltaSek * aktuellesErgebnis.strom * 0.09) % 1;
      svgAnsicht.aktualisiereStromPunkte(stromPhase, aktuellesErgebnis.strom);
      animationsId = window.requestAnimationFrame(animationsSchritt);
    } else {
      animationsId = null;
    }
  }

  function starteOderStoppeAnimation() {
    if (beendet) {
      return;
    }
    if (!reduzierteBewegung && aktuellesErgebnis.strom > 0.001) {
      if (animationsId === null) {
        letzterZeitstempel = 0;
        animationsId = window.requestAnimationFrame(animationsSchritt);
      }
    } else if (animationsId !== null) {
      window.cancelAnimationFrame(animationsId);
      animationsId = null;
    }
  }

  const onMotionWechsel = (event) => {
    reduzierteBewegung = event.matches;
    if (reduzierteBewegung && animationsId !== null) {
      window.cancelAnimationFrame(animationsId);
      animationsId = null;
    }
    svgAnsicht.aktualisiereStromPunkte(stromPhase, aktuellesErgebnis.strom);
    starteOderStoppeAnimation();
  };

  if (motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", onMotionWechsel);
  }

  aktualisiereOberflaeche();

  return {
    beenden() {
      beendet = true;
      if (animationsId !== null) {
        window.cancelAnimationFrame(animationsId);
        animationsId = null;
      }
      if (motionQuery && typeof motionQuery.removeEventListener === "function") {
        motionQuery.removeEventListener("change", onMotionWechsel);
      }
      container.replaceChildren();
    }
  };
}
