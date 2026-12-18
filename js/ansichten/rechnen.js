import { parseZahlDE, mischeFisherYates } from "../pruefung/helfer.js";
import { formatiereText } from "../text.js";
import { erstelleFormel } from "../formel.js";
import { baueGefuehrteSchritte, erstelleGefuehrteSchritte } from "../rechnen/gefuehrt.js";

const SCHRITTE_SCHLUESSEL = "kfz-interactiv-rechnen-schritte";
function ladeSchrittModus() {
  try {
    return localStorage.getItem(SCHRITTE_SCHLUESSEL) === "1";
  } catch {
    return false;
  }
}
import { speichereRechenErgebnis, ladeRechenStatistik } from "../speicher.js";
import { THEMEN, GRUPPEN } from "../rechnen/themen.js";
import { mitEinheit } from "../rechnen/zufall.js";
import { erstelleFormelkarte } from "../rechnen/formeldreieck.js";

const AUFGABEN_PRO_RUNDE = 10;

/** Lesbares Abzeichen: "LF03" -> "Lernfeld 3", "BB04" -> "Beruf und Betrieb" (Claude). */
function lernfeldText(id) {
  const lf = /^LF(\d{1,2})/.exec(String(id));
  if (lf) return `Lernfeld ${Number(lf[1])}`;
  if (/^BB/.test(String(id))) return "Beruf und Betrieb";
  return String(id);
}

/**
 * Vergleicht zwei Zahlen mit der zulässigen prozentualen Toleranz (mind. 0,005).
 */
function istInnerhalbToleranz(eingabe, zielWert, toleranzProzent = 1) {
  if (!Number.isFinite(eingabe) || !Number.isFinite(zielWert)) {
    return false;
  }
  const tol = Math.max(0.005, Math.abs(zielWert) * (toleranzProzent / 100));
  return Math.abs(eingabe - zielWert) <= tol;
}

/**
 * Sucht einen passenden Hinweis für typische Rechen- oder Einheitenfehler.
 */
function findeFehlerHinweis(aufgabe, eingabe) {
  const tolProzent = aufgabe.toleranzProzent ?? 1;

  // 1. Spezifische typische Fehler aus dem Generator
  if (Array.isArray(aufgabe.typischeFehler)) {
    for (const fehler of aufgabe.typischeFehler) {
      // Fehlerwerte, die (zufällig) fast der Lösung entsprechen, nicht verwenden (Claude)
      if (istInnerhalbToleranz(fehler.wert, aufgabe.loesung, 3)) {
        continue;
      }
      if (istInnerhalbToleranz(eingabe, fehler.wert, Math.max(tolProzent, 2))) {
        return fehler.hinweis;
      }
    }
  }

  // 2. Faktor 10 / 100 / 1000 daneben (Einheitenfehler)
  if (aufgabe.loesung > 0 && eingabe > 0) {
    const verhaeltnis = eingabe / aufgabe.loesung;
    const zehnerFaktoren = [10, 100, 1000, 0.1, 0.01, 0.001];
    for (const f of zehnerFaktoren) {
      if (Math.abs(verhaeltnis - f) / f <= 0.03) {
        return "Prüfe die Einheiten (z. B. mA ↔ A, cm ↔ mm, kΩ ↔ Ω).";
      }
    }
  }

  // 3. Kehrwert oder typisch falsch umgestellte 2-Größen-Formel
  if (aufgabe.loesung !== 0 && istInnerhalbToleranz(eingabe, 1 / aufgabe.loesung, 2)) {
    return "Prüfe, wie du die Formel umgestellt hast.";
  }

  if (Array.isArray(aufgabe.gegeben) && aufgabe.gegeben.length === 2) {
    const a = Number(aufgabe.gegeben[0].wert);
    const b = Number(aufgabe.gegeben[1].wert);
    if (Number.isFinite(a) && Number.isFinite(b) && a !== 0 && b !== 0) {
      const kandidaten = [a * b, a / b, b / a];
      for (const k of kandidaten) {
        if (
          !istInnerhalbToleranz(k, aufgabe.loesung, tolProzent) &&
          istInnerhalbToleranz(eingabe, k, 2)
        ) {
          return "Prüfe, wie du die Formel umgestellt hast.";
        }
      }
    }
  }

  return null;
}

/**
 * Erstellt die aufklappbare Formelsammlung aller Themen für die Themenliste.
 */
function erstelleFormelsammlungKarte() {
  const details = document.createElement("details");
  details.className = "karte rechen-sammlung";

  const summary = document.createElement("summary");
  summary.className = "rechen-sammlung-kopf";

  const titel = document.createElement("span");
  titel.className = "rechen-sammlung-titel";
  titel.textContent = "Formelsammlung (alle 20 Themen)";

  const pfeil = document.createElement("span");
  pfeil.className = "rechen-pfeil";
  pfeil.setAttribute("aria-hidden", "true");
  pfeil.textContent = "▾";

  summary.append(titel, pfeil);

  const inhalt = document.createElement("div");
  inhalt.className = "rechen-sammlung-inhalt";

  for (const gruppe of GRUPPEN) {
    const gruppenTitel = document.createElement("h4");
    gruppenTitel.className = "rechen-sammlung-gruppe";
    gruppenTitel.textContent = gruppe;
    inhalt.append(gruppenTitel);

    const gruppenThemen = THEMEN.filter((t) => t.gruppe === gruppe);
    for (const thema of gruppenThemen) {
      const eintrag = document.createElement("details");
      eintrag.className = "rechen-sammlung-eintrag";

      const kopf = document.createElement("summary");
      kopf.className = "rechen-sammlung-eintrag-kopf";

      const name = document.createElement("span");
      name.textContent = thema.titel;

      const lf = document.createElement("span");
      lf.className = "abzeichen";
      lf.textContent = lernfeldText(thema.lernfeld);

      kopf.append(name, lf);

      const koerper = document.createElement("div");
      koerper.className = "rechen-sammlung-eintrag-koerper";
      koerper.append(erstelleFormelkarte(thema.formelkarte));

      eintrag.append(kopf, koerper);
      inhalt.append(eintrag);
    }
  }

  details.append(summary, inhalt);
  return details;
}

/**
 * Erstellt den Stufen-Umschalter (1 / 2 / 3) als Segmented Control.
 */
function erstelleStufenUmschalter(aktuelleStufe, onWechsel, labelText = "Schwierigkeitsstufe") {
  const gruppe = document.createElement("div");
  gruppe.className = "rechen-stufen";
  gruppe.setAttribute("role", "group");
  gruppe.setAttribute("aria-label", labelText);

  const stufenDaten = [
    { wert: 1, text: "Stufe 1" },
    { wert: 2, text: "Stufe 2" },
    { wert: 3, text: "Stufe 3" }
  ];

  for (const s of stufenDaten) {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className =
      aktuelleStufe === s.wert ? "rechen-stufen-knopf aktiv" : "rechen-stufen-knopf";
    knopf.textContent = s.text;
    knopf.setAttribute("aria-pressed", String(aktuelleStufe === s.wert));
    knopf.addEventListener("click", () => {
      if (aktuelleStufe !== s.wert) {
        onWechsel(s.wert);
      }
    });
    gruppe.append(knopf);
  }

  return gruppe;
}

/**
 * Rendert den Rechentrainer (#/rechnen) mit internem Zustand
 * (Themenliste -> Training -> Zusammenfassung).
 *
 * @param {HTMLElement} ziel
 */
export function render(ziel, parameter = {}) {
  let ansicht = "liste"; // "liste" | "training" | "zusammenfassung"
  let gemischteStufe = 1;

  // Trainingszustand
  let modus = "einzel"; // "einzel" | "gemischt"
  let gewaehltesThema = null;
  let stufe = 1;
  let themenVorrat = [];
  let aktuellesThema = null;
  let aktuelleAufgabe = null;

  let aufgabeNr = 1;
  let rundeRichtig = 0;
  let aktuelleSerie = 0;
  let besteRundenSerie = 0;

  let eingabeText = "";
  let validierungsFehler = "";
  let geprueft = false;
  let ergebnisGespeichertFuerAufgabe = false;
  let letztePruefung = null; // { richtig, hinweis }
  let formelOffen = false;
  let sichtbareSchritte = 1;
  // Schritt für Schritt (Claude, v0.13)
  let schrittModus = ladeSchrittModus();
  let gefuehrtPlan = null;
  let gefuehrtZustand = { index: 0, falsch: new Set() };

  /**
   * Zieht im gemischten Modus das nächste zufällige Thema ohne direkte Wiederholung.
   */
  function naechstesGemischtesThema() {
    if (themenVorrat.length === 0) {
      themenVorrat = mischeFisherYates(THEMEN);
    }
    return themenVorrat.pop();
  }

  /**
   * Erzeugt die nächste Aufgabe im aktuellen Trainingsmodus.
   */
  function ladeNeueAufgabe() {
    aktuellesThema =
      modus === "gemischt" ? naechstesGemischtesThema() : gewaehltesThema;
    aktuelleAufgabe = aktuellesThema.erzeuge(stufe);
    eingabeText = "";
    validierungsFehler = "";
    geprueft = false;
    ergebnisGespeichertFuerAufgabe = false;
    letztePruefung = null;
    formelOffen = false;
    sichtbareSchritte = 1;
    gefuehrtPlan = baueGefuehrteSchritte(aktuelleAufgabe, aktuellesThema);
    gefuehrtZustand = { index: 0, falsch: new Set() };
  }

  /**
   * Startet eine neue 10er-Trainingsrunde.
   */
  function starteRunde(neuerModus, thema, startStufe) {
    modus = neuerModus;
    gewaehltesThema = thema;
    stufe = startStufe;
    themenVorrat = mischeFisherYates(THEMEN);
    aufgabeNr = 1;
    rundeRichtig = 0;
    aktuelleSerie = 0;
    besteRundenSerie = 0;
    ansicht = "training";
    ladeNeueAufgabe();
    zeichne(true);
  }

  /**
   * Zeichnet die Themenliste.
   */
  function zeichneThemenliste() {
    const statistik = ladeRechenStatistik() || {};
    const container = document.createElement("div");
    container.className = "rechen-ansicht";

    const ueberschrift = document.createElement("h2");
    ueberschrift.tabIndex = -1;
    ueberschrift.textContent = "Rechnen";

    const einleitung = document.createElement("p");
    einleitung.className = "text-gedaempft";
    einleitung.textContent = "Wähle ein Thema. Die Werte sind jedes Mal neu.";

    container.append(ueberschrift, einleitung);

    // Karte 1: Gemischtes Training
    const mixKarte = document.createElement("section");
    mixKarte.className = "karte rechen-mix-karte";

    const mixTitel = document.createElement("h3");
    mixTitel.textContent = "Gemischtes Training";

    const mixText = document.createElement("p");
    mixText.className = "text-gedaempft";
    mixText.textContent =
      "10 zufällige Aufgaben quer durch Elektrik, Mechanik, Motor und Betrieb.";

    const mixStufen = erstelleStufenUmschalter(
      gemischteStufe,
      (neu) => {
        gemischteStufe = neu;
        zeichne(false);
      },
      "Stufe für gemischtes Training"
    );

    const mixStart = document.createElement("button");
    mixStart.type = "button";
    mixStart.className = "knopf knopf-primaer knopf-voll";
    mixStart.textContent = "Gemischtes Training starten";
    mixStart.addEventListener("click", () => {
      starteRunde("gemischt", null, gemischteStufe);
    });

    mixKarte.append(mixTitel, mixText, mixStufen, mixStart);
    container.append(mixKarte);

    // Karte 2: Aufklappbare Formelsammlung
    container.append(erstelleFormelsammlungKarte());

    // Themen nach Gruppen
    for (const gruppe of GRUPPEN) {
      const gruppenKarte = document.createElement("section");
      gruppenKarte.className = "karte rechen-gruppe-karte";

      const gruppenTitel = document.createElement("h3");
      gruppenTitel.textContent = gruppe;
      gruppenKarte.append(gruppenTitel);

      const liste = document.createElement("ul");
      liste.className = "rechen-themen-liste";

      for (const thema of THEMEN.filter((t) => t.gruppe === gruppe)) {
        const li = document.createElement("li");
        const knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "rechen-thema-knopf";

        const kopfZeile = document.createElement("span");
        kopfZeile.className = "rechen-thema-kopf";

        const name = document.createElement("span");
        name.className = "rechen-thema-titel";
        name.textContent = thema.titel;

        const badge = document.createElement("span");
        badge.className = "abzeichen";
        badge.textContent = lernfeldText(thema.lernfeld);

        kopfZeile.append(name, badge);

        const stat = statistik[thema.id];
        const metaZeile = document.createElement("span");
        metaZeile.className = "rechen-thema-meta text-gedaempft";

        if (stat && stat.versuche > 0) {
          const serieText = stat.serie >= 3 ? ` · 🔥 ${stat.serie}` : "";
          metaZeile.textContent = `${stat.richtig} von ${stat.versuche} richtig${serieText}`;
        } else {
          metaZeile.textContent = "Noch nicht geübt";
        }

        knopf.append(kopfZeile, metaZeile);
        knopf.addEventListener("click", () => {
          starteRunde("einzel", thema, thema.stufe || 1);
        });

        li.append(knopf);
        liste.append(li);
      }

      gruppenKarte.append(liste);
      container.append(gruppenKarte);
    }

    return { inhalt: container, fokus: ueberschrift };
  }

  /**
   * Zeichnet die aktive Trainingsansicht.
   */
  function zeichneTraining() {
    const container = document.createElement("div");
    container.className = "rechen-ansicht";

    // Kopfleiste mit Zurück, Thema, Zähler und Stufen-Umschalter
    const kopf = document.createElement("header");
    kopf.className = "rechen-training-kopf";

    const obereZeile = document.createElement("div");
    obereZeile.className = "rechen-kopf-zeile";

    const zurueckKnopf = document.createElement("button");
    zurueckKnopf.type = "button";
    zurueckKnopf.className = "knopf rechen-zurueck";
    zurueckKnopf.textContent = "← Themen";
    zurueckKnopf.addEventListener("click", () => {
      ansicht = "liste";
      zeichne(true);
    });

    const zaehler = document.createElement("span");
    zaehler.className = "rechen-zaehler";
    zaehler.textContent = `Aufgabe ${aufgabeNr}/${AUFGABEN_PRO_RUNDE} · ${rundeRichtig} richtig`;

    obereZeile.append(zurueckKnopf, zaehler);

    const titelZeile = document.createElement("div");
    titelZeile.className = "rechen-titel-zeile";

    const titel = document.createElement("h2");
    titel.tabIndex = -1;
    titel.textContent =
      modus === "gemischt"
        ? `Gemischt: ${aktuellesThema.titel}`
        : aktuellesThema.titel;

    const lfBadge = document.createElement("span");
    lfBadge.className = "abzeichen";
    lfBadge.textContent = lernfeldText(aktuellesThema.lernfeld);

    titelZeile.append(titel, lfBadge);

    const stufenUmschalter = erstelleStufenUmschalter(stufe, (neueStufe) => {
      stufe = neueStufe;
      ladeNeueAufgabe();
      zeichne(true);
    });

    kopf.append(obereZeile, titelZeile, stufenUmschalter);
    container.append(kopf);

    // Aufgabenkarte
    const karte = document.createElement("section");
    karte.className = "karte rechen-aufgaben-karte";

    const aufgabenText = document.createElement("p");
    aufgabenText.className = "rechen-aufgabentext";
    aufgabenText.append(formatiereText(aktuelleAufgabe.text));
    karte.append(aufgabenText);

    // Gegeben / Gesucht kompakt
    const datenListe = document.createElement("dl");
    datenListe.className = "rechen-daten";

    const gegebenZeile = document.createElement("div");
    gegebenZeile.className = "rechen-daten-zeile";
    const dtGeg = document.createElement("dt");
    dtGeg.textContent = "Gegeben";
    const ddGeg = document.createElement("dd");
    const gegTeile = (aktuelleAufgabe.gegeben || []).map((g) => {
      // Geldbeträge immer mit zwei Nachkommastellen (9,50 € statt 9,5 €), Claude v0.10.1
      const wertText = g.einheit === "€" ? mitEinheit(g.wert, 2, g.einheit, true) : mitEinheit(g.wert, 4, g.einheit);
      return `${g.zeichen} = ${wertText}`;
    });
    // Tabellenbuch-Stil: jede gegebene Größe als Formel, getrennt durch Semikolon (Claude, v0.12)
    gegTeile.forEach((t, k) => {
      if (k > 0) ddGeg.append("; ");
      ddGeg.append(erstelleFormel(t));
    });
    gegebenZeile.append(dtGeg, ddGeg);

    const gesuchtZeile = document.createElement("div");
    gesuchtZeile.className = "rechen-daten-zeile";
    const dtGes = document.createElement("dt");
    dtGes.textContent = "Gesucht";
    const ddGes = document.createElement("dd");
    const gObj = aktuelleAufgabe.gesucht;
    ddGes.append(
      erstelleFormel(String(gObj.zeichen)),
      gObj.einheit ? ` (${gObj.name}) in ${gObj.einheit}` : ` (${gObj.name})`
    );
    gesuchtZeile.append(dtGes, ddGes);

    datenListe.append(gegebenZeile, gesuchtZeile);
    karte.append(datenListe);

    // Schritt-für-Schritt-Hilfe (Claude, v0.13)
    const schalterZeile = document.createElement("label");
    schalterZeile.className = "rechen-schritt-schalter";
    const schalter = document.createElement("input");
    schalter.type = "checkbox";
    schalter.checked = schrittModus;
    schalter.addEventListener("change", () => {
      schrittModus = schalter.checked;
      try {
        localStorage.setItem(SCHRITTE_SCHLUESSEL, schrittModus ? "1" : "0");
      } catch {
        /* ohne Speicher nur für diese Sitzung */
      }
      zeichne(false);
    });
    schalterZeile.append(schalter, " Schritt für Schritt (mit Hilfen)");
    karte.append(schalterZeile);
    const gefuehrtAktiv = schrittModus && gefuehrtPlan && !geprueft;
    if (gefuehrtAktiv) {
      karte.append(erstelleGefuehrteSchritte(gefuehrtPlan, gefuehrtZustand, () => zeichne(false)));
    } else if (schrittModus && !gefuehrtPlan && !geprueft) {
      const hinweis = document.createElement("p");
      hinweis.className = "text-gedaempft rechen-gefuehrt-hinweis";
      hinweis.textContent = "Für diese Aufgabe gibt es keine Formel-Auswahl. Nutze „Formel zeigen“, wenn du Hilfe brauchst.";
      karte.append(hinweis);
    }
    const formularZeigen = !gefuehrtAktiv || gefuehrtZustand.index >= gefuehrtPlan.length;

    // Eingabeformular
    const formular = document.createElement("form");
    formular.className = "rechen-formular";

    const eingabeLabel = document.createElement("label");
    eingabeLabel.className = "formular-label";
    eingabeLabel.htmlFor = "rechen-eingabe";
    eingabeLabel.textContent = `Deine Lösung (${gObj.zeichen})`;

    const eingabeRahmen = document.createElement("div");
    eingabeRahmen.className = "rechen-eingabe-rahmen";

    const eingabe = document.createElement("input");
    eingabe.id = "rechen-eingabe";
    eingabe.type = "text";
    eingabe.className = "formular-eingabe rechen-eingabe";
    eingabe.setAttribute("inputmode", "decimal");
    eingabe.setAttribute("autocomplete", "off");
    eingabe.placeholder = "Wert eingeben …";
    eingabe.value = eingabeText;
    eingabe.disabled = geprueft;
    eingabe.addEventListener("input", () => {
      eingabeText = eingabe.value;
    });

    eingabeRahmen.append(eingabe);

    if (gObj.einheit) {
      const suffix = document.createElement("span");
      suffix.className = "rechen-einheit-suffix";
      suffix.setAttribute("aria-hidden", "true");
      suffix.textContent = gObj.einheit;
      eingabeRahmen.append(suffix);
    }

    formular.append(eingabeLabel, eingabeRahmen);

    if (validierungsFehler) {
      const fehlerP = document.createElement("p");
      fehlerP.className = "meldung meldung-fehler";
      fehlerP.setAttribute("aria-live", "polite");
      fehlerP.textContent = validierungsFehler;
      formular.append(fehlerP);
    }

    const aktionen = document.createElement("div");
    aktionen.className = "knopf-gruppe";

    if (!geprueft) {
      const pruefenKnopf = document.createElement("button");
      pruefenKnopf.type = "submit";
      pruefenKnopf.className = "knopf knopf-primaer";
      pruefenKnopf.textContent = "Prüfen";
      aktionen.append(pruefenKnopf);
    }

    const formelKnopf = document.createElement("button");
    formelKnopf.type = "button";
    formelKnopf.className = "knopf";
    formelKnopf.textContent = formelOffen ? "Formel ausblenden" : "Formel zeigen";
    formelKnopf.setAttribute("aria-expanded", String(formelOffen));
    formelKnopf.addEventListener("click", () => {
      formelOffen = !formelOffen;
      zeichne(false);
    });
    aktionen.append(formelKnopf);

    formular.append(aktionen);

    formular.addEventListener("submit", (event) => {
      event.preventDefault();
      if (geprueft) {
        return;
      }

      const zahl = parseZahlDE(eingabeText);
      if (zahl === null || !Number.isFinite(zahl)) {
        validierungsFehler =
          "Bitte gib eine gültige Zahl ein (Komma oder Punkt erlaubt).";
        zeichne(false);
        return;
      }

      validierungsFehler = "";
      // Auch genau der gerundete Wert, den die Musterlösung anzeigt, zählt als richtig (Claude)
      const angezeigt = Number(
        Number(aktuelleAufgabe.loesung).toFixed(Math.max(0, Math.min(6, aktuelleAufgabe.stellen ?? 2)))
      );
      const richtig =
        istInnerhalbToleranz(zahl, aktuelleAufgabe.loesung, aktuelleAufgabe.toleranzProzent ?? 1) ||
        Math.abs(zahl - angezeigt) < 1e-9;

      geprueft = true;
      letztePruefung = {
        richtig,
        hinweis: richtig ? null : findeFehlerHinweis(aktuelleAufgabe, zahl)
      };

      if (!ergebnisGespeichertFuerAufgabe) {
        ergebnisGespeichertFuerAufgabe = true;
        speichereRechenErgebnis(aktuellesThema.id, richtig);
        if (richtig) {
          rundeRichtig += 1;
          aktuelleSerie += 1;
          if (aktuelleSerie > besteRundenSerie) {
            besteRundenSerie = aktuelleSerie;
          }
        } else {
          aktuelleSerie = 0;
        }
      }

      zeichne(false);
    });

    if (formularZeigen) karte.append(formular);

    // Aufklappbare Formelkarte / Formeldreieck
    if (formelOffen) {
      const formelBereich = document.createElement("div");
      formelBereich.className = "rechen-formel-bereich";
      formelBereich.append(erstelleFormelkarte(aktuellesThema.formelkarte));
      karte.append(formelBereich);
    }

    // Auswertung & schrittweiser Lösungsweg nach "Prüfen"
    if (geprueft && letztePruefung) {
      const musterText = mitEinheit(
        aktuelleAufgabe.loesung,
        aktuelleAufgabe.stellen,
        gObj.einheit,
        gObj.einheit === "€"
      );

      const feedback = document.createElement("div");
      feedback.className = letztePruefung.richtig
        ? "meldung meldung-erfolg rechen-feedback"
        : "meldung meldung-fehler rechen-feedback";
      feedback.setAttribute("aria-live", "polite");
      feedback.textContent = letztePruefung.richtig
        ? `✓ Richtig! Lösung: ${gObj.zeichen} = ${musterText}`
        : `✗ Nicht ganz. Richtige Lösung: ${gObj.zeichen} = ${musterText}`;
      karte.append(feedback);

      if (letztePruefung.hinweis) {
        const tipp = document.createElement("p");
        tipp.className = "rechen-fehlerhinweis";
        tipp.textContent = `Hinweis: ${letztePruefung.hinweis}`;
        karte.append(tipp);
      }

      // Lösungsweg Schritt für Schritt
      const schritte = Array.isArray(aktuelleAufgabe.schritte)
        ? aktuelleAufgabe.schritte
        : [];
      if (schritte.length > 0) {
        const wegKasten = document.createElement("div");
        wegKasten.className = "rechen-loesungsweg";

        const wegTitel = document.createElement("h3");
        wegTitel.className = "rechen-weg-titel";
        wegTitel.textContent = "Lösungsweg";
        wegKasten.append(wegTitel);

        const schrittListe = document.createElement("ol");
        schrittListe.className = "rechen-schritte";
        schrittListe.setAttribute("aria-live", "polite");

        const anzahlAnzeigen = Math.min(sichtbareSchritte, schritte.length);
        for (let i = 0; i < anzahlAnzeigen; i += 1) {
          const li = document.createElement("li");
          li.className = "rechen-schritt";
          // Eigene Nummer im Text entfernen, die Liste nummeriert selbst (Claude)
          li.append(formatiereText(String(schritte[i]).replace(/^\s*\d+\.\s+/, ""), { rechenweg: true }));
          schrittListe.append(li);
        }
        wegKasten.append(schrittListe);

        if (anzahlAnzeigen < schritte.length) {
          const wegKnoepfe = document.createElement("div");
          wegKnoepfe.className = "knopf-gruppe rechen-weg-aktionen";

          const naechsterKnopf = document.createElement("button");
          naechsterKnopf.type = "button";
          naechsterKnopf.className = "knopf";
          naechsterKnopf.textContent = "Nächster Schritt";
          naechsterKnopf.addEventListener("click", () => {
            sichtbareSchritte = Math.min(schritte.length, sichtbareSchritte + 1);
            zeichne(false);
          });

          const alleKnopf = document.createElement("button");
          alleKnopf.type = "button";
          alleKnopf.className = "knopf";
          alleKnopf.textContent = "Alles zeigen";
          alleKnopf.addEventListener("click", () => {
            sichtbareSchritte = schritte.length;
            zeichne(false);
          });

          wegKnoepfe.append(naechsterKnopf, alleKnopf);
          wegKasten.append(wegKnoepfe);
        } else if (aktuelleAufgabe.merke) {
          const merke = document.createElement("p");
          merke.className = "rechen-merke";
          merke.append(
            document.createTextNode("Praxis-Tipp: "),
            formatiereText(aktuelleAufgabe.merke)
          );
          wegKasten.append(merke);
        }

        karte.append(wegKasten);
      }

      const naechsteKnopf = document.createElement("button");
      naechsteKnopf.type = "button";
      naechsteKnopf.className = "knopf knopf-primaer knopf-voll rechen-weiter";
      naechsteKnopf.textContent =
        aufgabeNr >= AUFGABEN_PRO_RUNDE
          ? "Zusammenfassung anzeigen"
          : "Nächste Aufgabe";
      naechsteKnopf.addEventListener("click", () => {
        if (aufgabeNr >= AUFGABEN_PRO_RUNDE) {
          ansicht = "zusammenfassung";
          zeichne(true);
        } else {
          aufgabeNr += 1;
          ladeNeueAufgabe();
          zeichne(true);
        }
      });
      karte.append(naechsteKnopf);
    }

    container.append(karte);
    return { inhalt: container, fokus: titel };
  }

  /**
   * Zeichnet die Zusammenfassung nach 10 Aufgaben.
   */
  function zeichneZusammenfassung() {
    const container = document.createElement("div");
    container.className = "rechen-ansicht";

    const karte = document.createElement("section");
    karte.className = "karte rechen-zusammenfassung";

    const titel = document.createElement("h2");
    titel.tabIndex = -1;
    titel.textContent = "Runde geschafft!";

    const themaName = document.createElement("p");
    themaName.className = "text-gedaempft";
    themaName.textContent =
      modus === "gemischt"
        ? `Gemischtes Training · Stufe ${stufe}`
        : `${gewaehltesThema.titel} · Stufe ${stufe}`;

    const prozent = Math.round((rundeRichtig / AUFGABEN_PRO_RUNDE) * 100);
    const banner = document.createElement("p");
    banner.className =
      prozent >= 60 ? "meldung meldung-erfolg" : "meldung meldung-fehler";
    banner.setAttribute("aria-live", "polite");
    banner.textContent = `${rundeRichtig} von ${AUFGABEN_PRO_RUNDE} Aufgaben richtig (${prozent} %)`;

    const serieInfo = document.createElement("p");
    serieInfo.className = "rechen-serie-info";
    serieInfo.textContent =
      besteRundenSerie >= 3
        ? `Beste Serie in dieser Runde: 🔥 ${besteRundenSerie} in Folge`
        : `Beste Serie in dieser Runde: ${besteRundenSerie} in Folge`;

    const lob = document.createElement("p");
    lob.textContent =
      rundeRichtig >= 9
        ? "Stark gerechnet! Du bist bereit für die nächste Stufe."
        : rundeRichtig >= 6
          ? "Gute Leistung! Noch ein paar Aufgaben und die Formeln sitzen im Schlaf."
          : "Dranbleiben lohnt sich – schau dir bei schwierigen Aufgaben die Zwischenschritte genau an.";

    const knoepfe = document.createElement("div");
    knoepfe.className = "knopf-gruppe";

    const weiterKnopf = document.createElement("button");
    weiterKnopf.type = "button";
    weiterKnopf.className = "knopf knopf-primaer";
    weiterKnopf.textContent = "Weitere 10 Aufgaben";
    weiterKnopf.addEventListener("click", () => {
      starteRunde(modus, gewaehltesThema, stufe);
    });

    const listeKnopf = document.createElement("button");
    listeKnopf.type = "button";
    listeKnopf.className = "knopf";
    listeKnopf.textContent = "Zur Themenliste";
    listeKnopf.addEventListener("click", () => {
      ansicht = "liste";
      zeichne(true);
    });

    knoepfe.append(weiterKnopf, listeKnopf);
    karte.append(titel, themaName, banner, serieInfo, lob, knoepfe);
    container.append(karte);

    return { inhalt: container, fokus: titel };
  }

  /**
   * Haupt-Zeichenfunktion für den internen Zustand.
   */
  function zeichne(mitScroll = false) {
    let ergebnis;
    if (ansicht === "training") {
      ergebnis = zeichneTraining();
    } else if (ansicht === "zusammenfassung") {
      ergebnis = zeichneZusammenfassung();
    } else {
      ergebnis = zeichneThemenliste();
    }

    ziel.replaceChildren(ergebnis.inhalt);
    if (mitScroll) {
      window.scrollTo(0, 0);
      if (ergebnis.fokus) {
        ergebnis.fokus.focus({ preventScroll: true });
      }
    }
  }

  // Direkter Einstieg in ein Thema, z. B. aus „Heute dran“ (#/rechnen/ohm), Claude v0.13
  const startThema = parameter && parameter.thema ? THEMEN.find((t) => t.id === parameter.thema) : null;
  if (startThema) {
    starteRunde("einzel", startThema, startThema.stufe || 1);
  } else {
    zeichne(true);
  }
}
