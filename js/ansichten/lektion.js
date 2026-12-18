// app/js/ansichten/lektion.js

import { ladeJSON, zeigeLadefehler } from "../daten.js";
import {
  ladeLektionErgebnis,
  speichereLektionErgebnis,
  setzeLernfeldFortschritt
} from "../speicher.js";
import { formatiereText } from "../text.js";
import { erstelleFormel, erstelleGroessenTabelle, zerlegeLegende } from "../formel.js";
import { starteSimulation } from "../simulationen/index.js";
import { erstelleSchrittfolge, erstelleVertiefung } from "../bloecke-extra.js";
import { markiereBegriffe, schliesseGlossar, istGlossarOffen } from "../glossar.js";
import { erstelleFehlerbild } from "../fehlerbild.js";

/** Hält den Tastaturfokus innerhalb eines Dialogs (Tab / Umschalt+Tab), Claude v0.10.1 */
function fokusFalle(container, event) {
  if (event.key !== "Tab" || !container) return;
  const fokussierbar = [...container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (fokussierbar.length === 0) return;
  const erstes = fokussierbar[0];
  const letztes = fokussierbar[fokussierbar.length - 1];
  if (event.shiftKey && document.activeElement === erstes) {
    event.preventDefault();
    letztes.focus();
  } else if (!event.shiftKey && document.activeElement === letztes) {
    event.preventDefault();
    erstes.focus();
  } else if (!container.contains(document.activeElement)) {
    event.preventDefault();
    erstes.focus();
  }
}


// Laufende Simulationen der aktuell sichtbaren Seite (werden beim Seitenwechsel beendet)
let aktiveSimulationen = [];

function beendeSimulationen() {
  for (const sim of aktiveSimulationen) {
    sim.then((handle) => handle && handle.beenden()).catch(() => {});
  }
  aktiveSimulationen = [];
}

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Erstellt ein Glühbirnen-SVG für Merksätze (rein per DOM-API).
 */
function erstelleMerkSymbol() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "lektion-block-symbol");
  svg.setAttribute("aria-hidden", "true");

  const pfad1 = document.createElementNS(SVG_NS, "path");
  pfad1.setAttribute(
    "d",
    "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.87c.57.42.95 1.07 1.04 1.78L9.6 16h4.8l.06-.35c.09-.71.47-1.36 1.04-1.78A6 6 0 0 0 12 3z"
  );
  pfad1.setAttribute("fill", "none");
  pfad1.setAttribute("stroke", "currentColor");
  pfad1.setAttribute("stroke-width", "2");
  pfad1.setAttribute("stroke-linecap", "round");
  pfad1.setAttribute("stroke-linejoin", "round");

  svg.append(pfad1);
  return svg;
}

/**
 * Erstellt ein Warndreieck-SVG für Sicherheitshinweise (rein per DOM-API).
 */
function erstelleWarnSymbol() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "lektion-block-symbol");
  svg.setAttribute("aria-hidden", "true");

  const dreieck = document.createElementNS(SVG_NS, "path");
  dreieck.setAttribute(
    "d",
    "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
  );
  dreieck.setAttribute("fill", "none");
  dreieck.setAttribute("stroke", "currentColor");
  dreieck.setAttribute("stroke-width", "2");
  dreieck.setAttribute("stroke-linejoin", "round");

  const strich = document.createElementNS(SVG_NS, "line");
  strich.setAttribute("x1", "12");
  strich.setAttribute("y1", "9");
  strich.setAttribute("x2", "12");
  strich.setAttribute("y2", "13.5");
  strich.setAttribute("stroke", "currentColor");
  strich.setAttribute("stroke-width", "2");
  strich.setAttribute("stroke-linecap", "round");

  const punkt = document.createElementNS(SVG_NS, "circle");
  punkt.setAttribute("cx", "12");
  punkt.setAttribute("cy", "17");
  punkt.setAttribute("r", "1");
  punkt.setAttribute("fill", "currentColor");

  svg.append(dreieck, strich, punkt);
  return svg;
}

/**
 * Erstellt einen sicheren relativen Bildpfad unter ./inhalte/grafiken/.
 * @param {string} datei
 * @returns {string|null}
 */
function baueGrafikPfad(datei) {
  const bereinigt = String(datei || "").trim().replace(/^\/+/, "");
  if (!bereinigt || bereinigt.includes("..")) {
    return null;
  }
  const kodiert = bereinigt
    .split("/")
    .map((teil) => encodeURIComponent(teil))
    .join("/");
  return `./inhalte/grafiken/${kodiert}`;
}

/**
 * Mischt ein Array mittels Fisher-Yates (liefert eine neue Kopie).
 * @template T
 * @param {T[]} liste
 * @returns {T[]}
 */
function mischeFisherYates(liste) {
  const kopie = liste.slice();
  for (let i = kopie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const zwischen = kopie[i];
    kopie[i] = kopie[j];
    kopie[j] = zwischen;
  }
  return kopie;
}

/**
 * Berechnet den Lernfeld-Fortschritt anhand aller gespeicherten Lektionsergebnisse neu.
 * @param {string} lernfeldId
 */
async function aktualisiereLernfeldFortschritt(lernfeldId) {
  if (!lernfeldId) {
    return;
  }
  try {
    const indexDaten = await ladeJSON("lektionen/index.json");
    const alleLektionen = Array.isArray(indexDaten.lektionen)
      ? indexDaten.lektionen
      : [];
    const lernfeldLektionen = alleLektionen.filter(
      (l) => l && l.lernfeld === lernfeldId
    );
    const gesamt = lernfeldLektionen.length;
    if (gesamt === 0) {
      return;
    }

    let erledigt = 0;
    for (const lektion of lernfeldLektionen) {
      if (ladeLektionErgebnis(lektion.id) !== null) {
        erledigt += 1;
      }
    }

    const prozent = Math.round((erledigt / gesamt) * 100);
    setzeLernfeldFortschritt(lernfeldId, prozent);
  } catch {
    // Fortschritts-Neuberechnung darf den Ergebnisbildschirm nicht blockieren
  }
}

const EINFACH_SCHLUESSEL = "kfz-interactiv-einfach-offen";

function einfachOffen() {
  try {
    return localStorage.getItem(EINFACH_SCHLUESSEL) === "1";
  } catch {
    return false;
  }
}

/** Knopf „Einfacher erklärt“ mit aufklappbarer Kurzfassung; merkt sich den Zustand. */
function erstelleEinfachBox(text) {
  const box = document.createElement("div");
  box.className = "lektion-einfach";
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "knopf lektion-einfach-knopf";
  const inhalt = document.createElement("div");
  inhalt.className = "lektion-einfach-inhalt";
  inhalt.id = `einfach-${Math.random().toString(36).slice(2, 8)}`;
  knopf.setAttribute("aria-controls", inhalt.id);
  const titel = document.createElement("p");
  titel.className = "lektion-einfach-titel";
  titel.textContent = "Einfach erklärt";
  const text_ = document.createElement("p");
  text_.className = "lektion-einfach-text";
  text_.append(formatiereText(text));
  inhalt.append(titel, text_);
  const setze = (offen) => {
    inhalt.hidden = !offen;
    knopf.setAttribute("aria-expanded", String(offen));
    knopf.textContent = offen ? "Einfache Erklärung ausblenden" : "Einfacher erklärt";
  };
  setze(einfachOffen());
  knopf.addEventListener("click", () => {
    const offen = inhalt.hidden;
    setze(offen);
    try {
      localStorage.setItem(EINFACH_SCHLUESSEL, offen ? "1" : "0");
    } catch {
      /* privater Modus – dann nur für diese Seite */
    }
  });
  box.append(knopf, inhalt);
  return box;
}

/**
 * Erstellt ein DOM-Element für einen einzelnen Inhaltsblock einer Lektionsseite.
 */
function erstelleInhaltsBlock(
  block,
  beispielZustand,
  blockSchluessel,
  onGrafikOeffnen
) {
  if (!block || typeof block.typ !== "string") {
    console.warn("Ungültiger Block in Lektion übersprungen:", block);
    return null;
  }

  switch (block.typ) {
    case "text": {
      const p = document.createElement("p");
      p.className = "lektion-text";
      p.append(formatiereText(block.text || ""));
      return p;
    }

    case "merksatz": {
      const kasten = document.createElement("aside");
      kasten.className = "lektion-merksatz";

      const kopf = document.createElement("div");
      kopf.className = "lektion-block-kopf";
      kopf.append(erstelleMerkSymbol());

      const titel = document.createElement("span");
      titel.className = "lektion-block-titel";
      titel.textContent = "Merksatz";
      kopf.append(titel);

      const text = document.createElement("p");
      text.className = "lektion-block-text";
      text.append(formatiereText(block.text || ""));

      kasten.append(kopf, text);
      return kasten;
    }

    case "sicherheit": {
      const kasten = document.createElement("aside");
      kasten.className = "hinweis-sicherheit lektion-sicherheit";

      const kopf = document.createElement("div");
      kopf.className = "lektion-block-kopf";
      kopf.append(erstelleWarnSymbol());

      const titel = document.createElement("span");
      titel.className = "lektion-block-titel";
      titel.textContent = "Sicherheit";
      kopf.append(titel);

      const text = document.createElement("p");
      text.className = "lektion-block-text";
      text.append(formatiereText(block.text || ""));

      kasten.append(kopf, text);
      return kasten;
    }

    case "grafik": {
      const pfad = baueGrafikPfad(block.datei);
      if (!pfad) {
        console.warn("Ungültiger Grafikpfad in Lektion:", block.datei);
        return null;
      }

      const figure = document.createElement("figure");
      figure.className = "lektion-grafik-rahmen";

      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "lektion-grafik-knopf";
      knopf.setAttribute(
        "aria-label",
        block.alt
          ? `Grafik vergrößern: ${block.alt}`
          : "Grafik im Vollbild anzeigen"
      );

      const bild = document.createElement("img");
      bild.className = "lektion-grafik-bild";
      bild.src = pfad;
      bild.alt = String(block.alt || "");
      bild.loading = "lazy";

      knopf.append(bild);
      knopf.addEventListener("click", () => {
        onGrafikOeffnen(pfad, String(block.alt || ""), knopf);
      });

      const hinweis = document.createElement("figcaption");
      hinweis.className = "lektion-grafik-hinweis text-gedaempft";
      hinweis.textContent = "Antippen zum Vergrößern";

      figure.append(knopf, hinweis);
      return figure;
    }

    case "begriffe": {
      const eintraege = Array.isArray(block.eintraege) ? block.eintraege : [];
      if (eintraege.length === 0) {
        return null;
      }

      const liste = document.createElement("dl");
      liste.className = "lektion-begriffe";

      for (const eintrag of eintraege) {
        if (!eintrag) {
          continue;
        }
        const paar = document.createElement("div");
        paar.className = "lektion-begriff-zeile";

        const dt = document.createElement("dt");
        dt.className = "lektion-begriff-titel";
        dt.append(formatiereText(eintrag.begriff || ""));

        const dd = document.createElement("dd");
        dd.className = "lektion-begriff-erklaerung";
        dd.append(formatiereText(eintrag.erklaerung || ""));

        paar.append(dt, dd);
        liste.append(paar);
      }

      return liste;
    }

    case "formel": {
      // Formelkasten im Tabellenbuch-Stil (Claude, v0.12)
      const kasten = document.createElement("section");
      kasten.className = "lektion-formel-kasten";

      if (block.titel) {
        const t = document.createElement("p");
        t.className = "lektion-formel-titel";
        t.textContent = String(block.titel);
        kasten.append(t);
      }

      const formel = document.createElement("div");
      formel.className = "lektion-formel";
      formel.append(erstelleFormel(String(block.formel || ""), { gross: true }));
      kasten.append(formel);

      const umstellungen = Array.isArray(block.umstellungen) ? block.umstellungen : [];
      if (umstellungen.length) {
        const u = document.createElement("div");
        u.className = "lektion-formel-umstellungen";
        const l = document.createElement("span");
        l.className = "lektion-formel-umstellungen-label";
        l.textContent = block.umstellungenTitel ? String(block.umstellungenTitel) : "Umgestellt:";
        u.append(l);
        for (const f of umstellungen) u.append(erstelleFormel(String(f), { gross: true }));
        kasten.append(u);
      }

      const tabellenZeilen = [];
      const hinweise = [];
      if (Array.isArray(block.groessen)) {
        for (const g of block.groessen) {
          if (g && g.zeichen) tabellenZeilen.push({ zeichen: String(g.zeichen), bedeutung: String(g.bedeutung || ""), einheit: g.einheit ? String(g.einheit) : "" });
        }
      }
      if (Array.isArray(block.legende)) {
        for (const zeile of block.legende) {
          const z = zerlegeLegende(zeile);
          if (z) tabellenZeilen.push(z);
          else hinweise.push(String(zeile || ""));
        }
      }
      if (block.hinweis) hinweise.push(String(block.hinweis));

      if (tabellenZeilen.length) kasten.append(erstelleGroessenTabelle(tabellenZeilen));
      for (const h of hinweise) {
        const p = document.createElement("p");
        p.className = "lektion-formel-hinweis";
        p.append(formatiereText(h, { rechenweg: true }));
        kasten.append(p);
      }

      return kasten;
    }

    case "beispiel": {
      const schritte = Array.isArray(block.schritte) ? block.schritte : [];
      const kasten = document.createElement("section");
      kasten.className = "lektion-beispiel";

      const titel = document.createElement("h3");
      titel.className = "lektion-beispiel-titel";
      titel.textContent = String(block.titel || "Beispiel");
      kasten.append(titel);

      if (schritte.length === 0) {
        return kasten;
      }

      if (!beispielZustand.has(blockSchluessel)) {
        beispielZustand.set(blockSchluessel, 1);
      }

      const liste = document.createElement("ol");
      liste.className = "lektion-beispiel-schritte";
      liste.setAttribute("aria-live", "polite");

      const aktionsLeiste = document.createElement("div");
      aktionsLeiste.className = "knopf-gruppe lektion-beispiel-aktionen";

      const naechsterKnopf = document.createElement("button");
      naechsterKnopf.type = "button";
      naechsterKnopf.className = "knopf knopf-primaer";
      naechsterKnopf.textContent = "Nächster Schritt";

      const alleKnopf = document.createElement("button");
      alleKnopf.type = "button";
      alleKnopf.className = "knopf";
      alleKnopf.textContent = "Alle zeigen";

      const aktualisiereSchritte = () => {
        const sichtbar = beispielZustand.get(blockSchluessel) || 1;
        liste.replaceChildren();

        for (let i = 0; i < Math.min(sichtbar, schritte.length); i += 1) {
          const li = document.createElement("li");
          li.className = "lektion-beispiel-schritt";
          li.append(formatiereText(schritte[i] || "", { rechenweg: true }));
          liste.append(li);
        }

        const fertig = sichtbar >= schritte.length;
        aktionsLeiste.hidden = fertig;
      };

      naechsterKnopf.addEventListener("click", () => {
        const aktuell = beispielZustand.get(blockSchluessel) || 1;
        beispielZustand.set(blockSchluessel, Math.min(schritte.length, aktuell + 1));
        aktualisiereSchritte();
      });

      alleKnopf.addEventListener("click", () => {
        beispielZustand.set(blockSchluessel, schritte.length);
        aktualisiereSchritte();
      });

      aktionsLeiste.append(naechsterKnopf, alleKnopf);
      kasten.append(liste, aktionsLeiste);
      aktualisiereSchritte();
      return kasten;
    }

    case "simulation": {
      const behaelter = document.createElement("div");
      behaelter.className = "lektion-simulation";
      aktiveSimulationen.push(
        starteSimulation(behaelter, block.modul, block.einstellungen || {})
      );
      return behaelter;
    }

    case "schrittfolge":
      return erstelleSchrittfolge(block, formatiereText);

    case "fehlerbild":
      return erstelleFehlerbild(block);

    case "vertiefung": {
      let nr = 0;
      return erstelleVertiefung(block, (unterblock) => {
        nr += 1;
        return erstelleInhaltsBlock(
          unterblock,
          beispielZustand,
          `${blockSchluessel}-v${nr}`,
          onGrafikOeffnen
        );
      });
    }

    default:
      console.warn("Unbekannter Block-Typ in Lektion übersprungen:", block.typ);
      return null;
  }
}

/**
 * Rendert den interaktiven Lektions-Player (#/lektion/<Lektion-id>).
 * @param {HTMLElement} ziel
 * @param {{ lektion?: string }} [parameter]
 */
export async function render(ziel, parameter = {}) {
  const lektionId =
    parameter && typeof parameter.lektion === "string"
      ? parameter.lektion.trim()
      : "";

  if (!lektionId) {
    const karte = document.createElement("section");
    karte.className = "karte";
    const meldung = document.createElement("p");
    meldung.className = "meldung meldung-fehler";
    meldung.textContent = "Es wurde keine Lektion angegeben.";
    const link = document.createElement("a");
    link.className = "knopf knopf-primaer";
    link.href = "#/lernen";
    link.textContent = "Zurück zum Lernen";
    karte.append(meldung, link);
    ziel.replaceChildren(karte);
    return;
  }

  let lektion;
  try {
    lektion = await ladeJSON(`lektionen/${lektionId}.json`);
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Die Lektion konnte nicht geladen werden.",
      () => {
        render(ziel, parameter);
      }
    );
    return;
  }

  const seiten = Array.isArray(lektion.seiten) ? lektion.seiten : [];
  const fragen = Array.isArray(lektion.fragen) ? lektion.fragen : [];
  const lernfeldId = String(lektion.lernfeld || "");
  const zurueckZielHash = lernfeldId
    ? `#/lernen/${encodeURIComponent(lernfeldId)}`
    : "#/lernen";

  // Zustand des Lektions-Players
  let phase = "start"; // "start" | "seite" | "frage" | "nachlesen" | "ergebnis"
  let seitenIndex = 0;
  let nachlesenSeiteIndex = 0;

  let warteschlange = [];
  let ersterVersuchAbgeschlossen = new Set();
  let ersterVersuchRichtig = new Set();
  let geloesteFragen = new Set();
  let aktuelleOptionen = [];
  let aktuelleFrageBeantwortet = false;
  let gewaehlterOriginalIndex = null;
  // Zweiter Versuch mit Tipp (Claude, v0.13)
  let tippFalsch = null; // beim ersten Versuch gewählte falsche Option
  let tippGestrichen = null; // zusätzlich durchgestrichene Option (wenn kein eigener Tipp)
  let ergebnisGespeichert = false;
  // true, wenn die aktuelle Frage schon einmal falsch beantwortet wurde
  let istWiederholungsFrage = false;

  const beispielZustand = new Map();
  let aktivesOverlay = null;

  /**
   * Setzt den Player-Zustand zurück (z. B. bei "Lektion wiederholen").
   */
  function zustandZuruecksetzen() {
    seitenIndex = 0;
    nachlesenSeiteIndex = 0;
    warteschlange = fragen.map((_, idx) => idx);
    ersterVersuchAbgeschlossen = new Set();
    ersterVersuchRichtig = new Set();
    geloesteFragen = new Set();
    aktuelleOptionen = [];
    aktuelleFrageBeantwortet = false;
    gewaehlterOriginalIndex = null;
    ergebnisGespeichert = false;
    beispielZustand.clear();
  }

  /**
   * Bereitet die nächste Frage aus der Warteschlange mit neu gemischten Optionen vor.
   */
  function bereiteAktuelleFrageVor() {
    if (warteschlange.length === 0) {
      phase = "ergebnis";
      return;
    }
    const frage = fragen[warteschlange[0]];
    const optionen = Array.isArray(frage && frage.optionen)
      ? frage.optionen
      : [];
    aktuelleOptionen = mischeFisherYates(
      optionen.map((text, index) => ({
        originalIndex: index,
        text: String(text)
      }))
    );
    aktuelleFrageBeantwortet = false;
    gewaehlterOriginalIndex = null;
    tippFalsch = null;
    tippGestrichen = null;
    istWiederholungsFrage = ersterVersuchAbgeschlossen.has(warteschlange[0]);
  }

  /**
   * Öffnet eine Grafik im Vollbildmodus.
   */
  function oeffneGrafikVollbild(src, altText, rueckkehrElement) {
    if (aktivesOverlay) {
      aktivesOverlay.schliessen();
    }

    const hintergrund = document.createElement("div");
    hintergrund.className = "lektion-vollbild-hintergrund";
    hintergrund.setAttribute("role", "dialog");
    hintergrund.setAttribute("aria-modal", "true");
    hintergrund.setAttribute("aria-label", altText || "Grafik im Vollbild");

    const kopf = document.createElement("div");
    kopf.className = "lektion-vollbild-kopf";

    const schliessenKnopf = document.createElement("button");
    schliessenKnopf.type = "button";
    schliessenKnopf.className = "knopf lektion-vollbild-schliessen";
    schliessenKnopf.textContent = "Schließen";

    kopf.append(schliessenKnopf);

    const buehne = document.createElement("div");
    buehne.className = "lektion-vollbild-buehne";

    const bild = document.createElement("img");
    bild.className = "lektion-vollbild-bild";
    bild.src = src;
    bild.alt = altText;
    buehne.append(bild);

    hintergrund.append(kopf, buehne);

    if (altText) {
      const beschreibung = document.createElement("p");
      beschreibung.className = "lektion-vollbild-beschreibung";
      beschreibung.textContent = altText;
      hintergrund.append(beschreibung);
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        schliessen();
      }
      fokusFalle(hintergrund, event);
    };

    const schliessen = () => {
      document.removeEventListener("keydown", onKeyDown);
      hintergrund.remove();
      aktivesOverlay = null;
      if (rueckkehrElement && rueckkehrElement.isConnected) {
        rueckkehrElement.focus();
      }
    };

    schliessenKnopf.addEventListener("click", schliessen);
    buehne.addEventListener("click", (event) => {
      if (event.target === buehne) {
        schliessen();
      }
    });
    document.addEventListener("keydown", onKeyDown);

    aktivesOverlay = { schliessen };
    ziel.append(hintergrund);
    schliessenKnopf.focus();
  }

  /**
   * Öffnet den eigenen Rückfrage-Dialog beim Verlassen der Lektion.
   */
  function oeffneVerlassenDialog(rueckkehrElement) {
    if (phase === "ergebnis") {
      window.location.hash = zurueckZielHash;
      return;
    }

    if (aktivesOverlay) {
      aktivesOverlay.schliessen();
    }

    const hintergrund = document.createElement("div");
    hintergrund.className = "lektion-dialog-hintergrund";

    const dialog = document.createElement("div");
    dialog.className = "karte lektion-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "lektion-verlassen-titel");

    const titel = document.createElement("h3");
    titel.id = "lektion-verlassen-titel";
    titel.textContent = "Lektion verlassen?";

    const text = document.createElement("p");
    text.textContent =
      "Dein Fortschritt in dieser Lektion geht verloren.";

    const knoepfe = document.createElement("div");
    knoepfe.className = "knopf-gruppe";

    const bleibenKnopf = document.createElement("button");
    bleibenKnopf.type = "button";
    bleibenKnopf.className = "knopf knopf-primaer";
    bleibenKnopf.textContent = "Weiterlernen";

    const verlassenKnopf = document.createElement("button");
    verlassenKnopf.type = "button";
    verlassenKnopf.className = "knopf lektion-knopf-gefahr";
    verlassenKnopf.textContent = "Verlassen";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        schliessen();
      }
      fokusFalle(hintergrund, event);
    };

    const schliessen = () => {
      document.removeEventListener("keydown", onKeyDown);
      hintergrund.remove();
      aktivesOverlay = null;
      if (rueckkehrElement && rueckkehrElement.isConnected) {
        rueckkehrElement.focus();
      }
    };

    bleibenKnopf.addEventListener("click", schliessen);
    verlassenKnopf.addEventListener("click", () => {
      document.removeEventListener("keydown", onKeyDown);
      hintergrund.remove();
      aktivesOverlay = null;
      window.location.hash = zurueckZielHash;
    });
    hintergrund.addEventListener("click", (event) => {
      if (event.target === hintergrund) {
        schliessen();
      }
    });
    document.addEventListener("keydown", onKeyDown);

    knoepfe.append(bleibenKnopf, verlassenKnopf);
    dialog.append(titel, text, knoepfe);
    hintergrund.append(dialog);

    aktivesOverlay = { schliessen };
    ziel.append(hintergrund);
    bleibenKnopf.focus();
  }

  /**
   * Berechnet Fortschrittstext und Prozentwert für die Kopfzeile des Players.
   */
  function berechneKopfFortschritt() {
    const gesamtSchritte = Math.max(1, seiten.length + fragen.length);

    if (phase === "start") {
      return { text: "Überblick", prozent: 0 };
    }

    if (phase === "seite") {
      const aktuell = seitenIndex + 1;
      const prozent = Math.round((aktuell / gesamtSchritte) * 100);
      return {
        text: `Seite ${aktuell} von ${seiten.length}`,
        prozent
      };
    }

    if (phase === "nachlesen") {
      const aktuell = seiten.length + geloesteFragen.size;
      return {
        text: `Nachlesen · Seite ${nachlesenSeiteIndex + 1} von ${seiten.length}`,
        prozent: Math.round((aktuell / gesamtSchritte) * 100)
      };
    }

    if (phase === "frage") {
      const erledigt = geloesteFragen.size;
      const anzeigeNr = Math.min(fragen.length, erledigt + 1);
      const prozent = Math.round(((seiten.length + erledigt) / gesamtSchritte) * 100);
      const istWiederholung = istWiederholungsFrage;

      return {
        text: istWiederholung
          ? `Wiederholung · ${erledigt} von ${fragen.length} gelöst`
          : `Frage ${anzeigeNr} von ${fragen.length}`,
        prozent
      };
    }

    return { text: "Abgeschlossen", prozent: 100 };
  }

  /**
   * Wechselt zur nächsten Seite oder in den Fragenteil.
   */
  function weiterVonSeite() {
    if (seitenIndex < seiten.length - 1) {
      seitenIndex += 1;
      zeichne(true);
    } else if (fragen.length > 0) {
      phase = "frage";
      bereiteAktuelleFrageVor();
      zeichne(true);
    } else {
      phase = "ergebnis";
      zeichne(true);
    }
  }

  /**
   * Wechselt zur vorherigen Seite oder zum Startbildschirm.
   */
  function zurueckVonSeite() {
    if (seitenIndex > 0) {
      seitenIndex -= 1;
      zeichne(true);
    } else {
      phase = "start";
      zeichne(true);
    }
  }

  /**
   * Zeichnet die aktuelle Phase des Players.
   * @param {boolean} [mitFokusWechsel]
   */
  function zeichne(mitFokusWechsel = false) {
    schliesseGlossar(); // offenes Erklärungsblatt gehört zur alten Seite (v0.14.1)
    if (aktivesOverlay) {
      aktivesOverlay.schliessen();
    }
    // Simulationen der vorherigen Ansicht sauber beenden (Animationen, Listener)
    beendeSimulationen();

    const player = document.createElement("div");
    player.className = "lektion-player";

    // Player-Kopf: Schließen-Knopf, Titel, Fortschritt
    const kopf = document.createElement("header");
    kopf.className = "lektion-kopf";

    const kopfObereZeile = document.createElement("div");
    kopfObereZeile.className = "lektion-kopf-zeile";

    const schliessenKnopf = document.createElement("button");
    schliessenKnopf.type = "button";
    schliessenKnopf.className = "lektion-schliessen";
    schliessenKnopf.setAttribute("aria-label", "Lektion verlassen");
    schliessenKnopf.textContent = "✕";
    schliessenKnopf.addEventListener("click", () => {
      oeffneVerlassenDialog(schliessenKnopf);
    });

    const kopfTitel = document.createElement("p");
    kopfTitel.className = "lektion-kopf-titel";
    kopfTitel.textContent = String(lektion.titel || "");

    kopfObereZeile.append(schliessenKnopf, kopfTitel);

    const fortschrittInfo = berechneKopfFortschritt();
    const fortschrittText = document.createElement("p");
    fortschrittText.className = "lektion-kopf-status text-gedaempft";
    fortschrittText.textContent = fortschrittInfo.text;

    const fortschrittRahmen = document.createElement("div");
    fortschrittRahmen.className = "fortschritt";
    fortschrittRahmen.setAttribute("role", "progressbar");
    fortschrittRahmen.setAttribute("aria-label", "Lektionsfortschritt");
    fortschrittRahmen.setAttribute("aria-valuemin", "0");
    fortschrittRahmen.setAttribute("aria-valuemax", "100");
    fortschrittRahmen.setAttribute(
      "aria-valuenow",
      String(fortschrittInfo.prozent)
    );

    const fortschrittBalken = document.createElement("div");
    fortschrittBalken.className = "fortschritt-balken";
    fortschrittBalken.style.width = `${fortschrittInfo.prozent}%`;
    fortschrittRahmen.append(fortschrittBalken);

    kopf.append(kopfObereZeile, fortschrittText, fortschrittRahmen);
    player.append(kopf);

    let fokusZiel = null;
    let glossarZiel = null;

    // 1. STARTBILDSCHIRM
    if (phase === "start") {
      const karte = document.createElement("section");
      karte.className = "karte lektion-start";

      if (lektion.teil1 === true) {
        const abzeichen = document.createElement("span");
        abzeichen.className = "abzeichen lektion-start-abzeichen";
        abzeichen.textContent = "Prüfung Teil 1";
        karte.append(abzeichen);
      }

      const titel = document.createElement("h2");
      titel.tabIndex = -1;
      titel.textContent = String(lektion.titel || "");
      fokusZiel = titel;
      karte.append(titel);

      if (lektion.ziel) {
        const zielText = document.createElement("p");
        zielText.className = "lektion-ziel";
        zielText.append(formatiereText(lektion.ziel));
        karte.append(zielText);
      }

      const glossarTipp = document.createElement("p");
      glossarTipp.className = "text-gedaempft lektion-glossar-tipp";
      glossarTipp.textContent = "Tipp: Gepunktet unterstrichene Fachbegriffe kannst du antippen – dann erscheint eine kurze Erklärung.";

      const meta = document.createElement("p");
      meta.className = "text-gedaempft lektion-meta";
      const metaTeile = [];
      if (typeof lektion.dauerMin === "number" && lektion.dauerMin > 0) {
        metaTeile.push(`Dauer: ca. ${lektion.dauerMin} Min.`);
      }
      if (seiten.length > 0) {
        metaTeile.push(
          `${seiten.length} ${seiten.length === 1 ? "Seite" : "Seiten"}`
        );
      }
      if (fragen.length > 0) {
        metaTeile.push(
          `${fragen.length} ${fragen.length === 1 ? "Frage" : "Fragen"}`
        );
      }
      meta.textContent = metaTeile.join(" · ");
      karte.append(meta, glossarTipp);

      const startKnopf = document.createElement("button");
      startKnopf.type = "button";
      startKnopf.className = "knopf knopf-primaer knopf-voll";
      startKnopf.textContent = "Los geht's";
      startKnopf.addEventListener("click", () => {
        if (seiten.length > 0) {
          phase = "seite";
          seitenIndex = 0;
        } else if (fragen.length > 0) {
          phase = "frage";
          bereiteAktuelleFrageVor();
        } else {
          phase = "ergebnis";
        }
        zeichne(true);
      });

      karte.append(startKnopf);
      player.append(karte);
    }

    // 2. SEITEN-ANSICHT (oder NACHLESEN einer Seite aus einer falschen Frage)
    else if (phase === "seite" || phase === "nachlesen") {
      const istNachlesen = phase === "nachlesen";
      const aktiverIndex = istNachlesen ? nachlesenSeiteIndex : seitenIndex;
      const seite = seiten[aktiverIndex] || { titel: "", bloecke: [] };

      const seitenKarte = document.createElement("article");
      seitenKarte.className = "karte lektion-seite";

      if (istNachlesen) {
        const hinweis = document.createElement("p");
        hinweis.className = "lektion-nachlesen-banner";
        hinweis.textContent = "Erklärung noch einmal nachlesen:";
        seitenKarte.append(hinweis);
      }

      const seitenTitel = document.createElement("h2");
      seitenTitel.className = "lektion-seite-titel";
      seitenTitel.tabIndex = -1;
      seitenTitel.textContent = String(seite.titel || `Seite ${aktiverIndex + 1}`);
      fokusZiel = seitenTitel;
      seitenKarte.append(seitenTitel);
      glossarZiel = seitenKarte;

      // „Einfacher erklärt“: Kurzfassung in einfacher Sprache (Claude, v0.13)
      if (typeof seite.einfach === "string" && seite.einfach.trim()) {
        seitenKarte.append(erstelleEinfachBox(seite.einfach));
      }

      const bloecke = Array.isArray(seite.bloecke) ? seite.bloecke : [];
      for (let i = 0; i < bloecke.length; i += 1) {
        const blockElement = erstelleInhaltsBlock(
          bloecke[i],
          beispielZustand,
          `s${aktiverIndex}-b${i}`,
          oeffneGrafikVollbild
        );
        if (blockElement) {
          seitenKarte.append(blockElement);
        }
      }

      // Wischen links/rechts nur auf regulären Seiten
      if (!istNachlesen) {
        let touchStartX = 0;
        let touchStartY = 0;
        let touchAktiv = false;

        seitenKarte.addEventListener(
          "touchstart",
          (event) => {
            // Kein Seiten-Wischen, wenn der Finger in einer Simulation, Schrittfolge
            // oder einem Eingabefeld startet (z. B. Messschieber ziehen)
            const imBedienelement =
              event.target &&
              typeof event.target.closest === "function" &&
              event.target.closest(".lektion-simulation, .schrittfolge-kasten, input, select, textarea");
            if (aktivesOverlay || event.touches.length !== 1 || imBedienelement) {
              touchAktiv = false;
              return;
            }
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
            touchAktiv = true;
          },
          { passive: true }
        );

        seitenKarte.addEventListener(
          "touchend",
          (event) => {
            if (!touchAktiv || aktivesOverlay || event.changedTouches.length !== 1) {
              return;
            }
            touchAktiv = false;
            const deltaX = event.changedTouches[0].clientX - touchStartX;
            const deltaY = event.changedTouches[0].clientY - touchStartY;

            // Nur deutliche horizontale Wischgeste erkennen, vertikales Scrollen nicht stören
            if (Math.abs(deltaX) >= 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
              if (deltaX < 0) {
                weiterVonSeite();
              } else if (seitenIndex > 0) {
                zurueckVonSeite();
              }
            }
          },
          { passive: true }
        );
      }

      player.append(seitenKarte);

      // Feste untere Knopfleiste über der App-Navigation
      const fussLeiste = document.createElement("div");
      fussLeiste.className = "lektion-fussleiste";

      const fussInhalt = document.createElement("div");
      fussInhalt.className = "lektion-fussleiste-inhalt";

      if (istNachlesen) {
        const zurueckFrageKnopf = document.createElement("button");
        zurueckFrageKnopf.type = "button";
        zurueckFrageKnopf.className = "knopf knopf-primaer knopf-voll";
        zurueckFrageKnopf.textContent = "Zurück zur Frage";
        zurueckFrageKnopf.addEventListener("click", () => {
          phase = "frage";
          zeichne(true);
        });
        fussInhalt.append(zurueckFrageKnopf);
      } else {
        const zurueckKnopf = document.createElement("button");
        zurueckKnopf.type = "button";
        zurueckKnopf.className = "knopf";
        zurueckKnopf.textContent = "Zurück";
        zurueckKnopf.addEventListener("click", zurueckVonSeite);

        const istLetzteSeite = seitenIndex === seiten.length - 1;
        const weiterKnopf = document.createElement("button");
        weiterKnopf.type = "button";
        weiterKnopf.className = "knopf knopf-primaer";
        weiterKnopf.textContent = istLetzteSeite
          ? fragen.length > 0
            ? "Zu den Fragen"
            : "Abschließen"
          : "Weiter";
        weiterKnopf.addEventListener("click", weiterVonSeite);

        fussInhalt.append(zurueckKnopf, weiterKnopf);
      }

      fussLeiste.append(fussInhalt);
      player.append(fussLeiste);
    }

    // 3. FRAGEN-ANSICHT
    else if (phase === "frage") {
      const frageIndex = warteschlange[0];
      const frage = fragen[frageIndex];

      if (!frage) {
        phase = "ergebnis";
        zeichne(true);
        return;
      }

      const frageKarte = document.createElement("section");
      frageKarte.className = "karte lektion-frage";

      const frageTitel = document.createElement("h2");
      frageTitel.className = "lektion-frage-titel";
      frageTitel.tabIndex = -1;
      frageTitel.append(formatiereText(frage.frage || ""));
      fokusZiel = frageTitel;
      frageKarte.append(frageTitel);

      const optionenListe = document.createElement("div");
      optionenListe.className = "lektion-optionen";

      const istRichtigBeantwortet =
        aktuelleFrageBeantwortet && gewaehlterOriginalIndex === frage.richtig;

      for (const eintrag of aktuelleOptionen) {
        const knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "lektion-option";

        const zeichen = document.createElement("span");
        zeichen.className = "lektion-option-zeichen";
        zeichen.setAttribute("aria-hidden", "true");

        const textSpan = document.createElement("span");
        textSpan.className = "lektion-option-text";
        textSpan.append(formatiereText(eintrag.text));

        const istTippFalsch = !aktuelleFrageBeantwortet && (eintrag.originalIndex === tippFalsch || eintrag.originalIndex === tippGestrichen);
        if (istTippFalsch) {
          knopf.disabled = true;
          knopf.classList.add(eintrag.originalIndex === tippFalsch ? "lektion-option-falsch" : "lektion-option-gestrichen");
          zeichen.textContent = "✗";
          knopf.setAttribute("aria-label", `${eintrag.text} – ${eintrag.originalIndex === tippFalsch ? "deine falsche Antwort" : "durchgestrichen"}`);
        } else if (aktuelleFrageBeantwortet) {
          knopf.disabled = true;

          if (eintrag.originalIndex === frage.richtig) {
            knopf.classList.add("lektion-option-richtig");
            zeichen.textContent = "✓";
          } else if (eintrag.originalIndex === gewaehlterOriginalIndex) {
            knopf.classList.add("lektion-option-falsch");
            zeichen.textContent = "✗";
          } else {
            knopf.classList.add("lektion-option-neutral");
          }
        } else {
          knopf.addEventListener("click", () => {
            const richtig = eintrag.originalIndex === frage.richtig;
            // Erster Fehlversuch: Tipp zeigen und noch einmal probieren lassen (Claude, v0.13)
            if (!richtig && tippFalsch === null && aktuelleOptionen.length > 2) {
              tippFalsch = eintrag.originalIndex;
              if (!frage.tipp && aktuelleOptionen.length > 3) {
                const rest = aktuelleOptionen.filter((o) => o.originalIndex !== frage.richtig && o.originalIndex !== tippFalsch);
                if (rest.length) tippGestrichen = rest[Math.floor(Math.random() * rest.length)].originalIndex;
              }
              if (!ersterVersuchAbgeschlossen.has(frageIndex)) ersterVersuchAbgeschlossen.add(frageIndex);
              zeichne(false);
              const tippEl = ziel.querySelector(".lektion-tipp");
              if (tippEl) tippEl.scrollIntoView({ behavior: "smooth", block: "center" });
              return;
            }
            aktuelleFrageBeantwortet = true;
            gewaehlterOriginalIndex = eintrag.originalIndex;

            if (!ersterVersuchAbgeschlossen.has(frageIndex)) {
              ersterVersuchAbgeschlossen.add(frageIndex);
              if (richtig) {
                ersterVersuchRichtig.add(frageIndex);
              }
            }
            if (richtig) {
              geloesteFragen.add(frageIndex);
            }

            zeichne(false);
            // Auf dem iPhone liegt die Erklärung oft unterhalb des Bildschirms –
            // deshalb sanft dorthin scrollen.
            const erklaerung = ziel.querySelector(".lektion-rueckmeldung");
            if (erklaerung) {
              erklaerung.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          });
        }

        knopf.append(zeichen, textSpan);
        optionenListe.append(knopf);
      }

      frageKarte.append(optionenListe);

      // Rückmeldung und Erklärung (aria-live)
      const rueckmeldung = document.createElement("div");
      rueckmeldung.className = "lektion-rueckmeldung";
      rueckmeldung.setAttribute("aria-live", "polite");

      if (!aktuelleFrageBeantwortet && tippFalsch !== null) {
        const tippKasten = document.createElement("div");
        tippKasten.className = "lektion-tipp";
        const kopfZeile = document.createElement("p");
        kopfZeile.className = "lektion-tipp-status";
        kopfZeile.textContent = "Noch nicht – versuch es noch einmal!";
        const tippText = document.createElement("p");
        tippText.className = "lektion-tipp-text";
        const label = document.createElement("strong");
        label.textContent = "Tipp: ";
        tippText.append(label, formatiereText(frage.tipp || (tippGestrichen !== null
          ? "Lies die Frage noch einmal Wort für Wort. Eine weitere falsche Antwort ist jetzt durchgestrichen."
          : "Lies die Frage noch einmal Wort für Wort. Welche Antwort passt genau zu dem, was gefragt ist?")));
        tippKasten.append(kopfZeile, tippText);
        rueckmeldung.append(tippKasten);
      }

      if (aktuelleFrageBeantwortet) {
        const erklaerungKasten = document.createElement("div");
        erklaerungKasten.className = istRichtigBeantwortet
          ? "lektion-erklaerung lektion-erklaerung-richtig"
          : "lektion-erklaerung lektion-erklaerung-falsch";

        const statusZeile = document.createElement("p");
        statusZeile.className = "lektion-erklaerung-status";
        statusZeile.textContent = istRichtigBeantwortet
          ? "✓ Richtig!"
          : "✗ Nicht ganz richtig – diese Frage kommt am Ende noch einmal.";
        erklaerungKasten.append(statusZeile);

        if (frage.erklaerung) {
          const erklaerungText = document.createElement("p");
          erklaerungText.className = "lektion-erklaerung-text";
          erklaerungText.append(formatiereText(frage.erklaerung));
          erklaerungKasten.append(erklaerungText);
        }

        rueckmeldung.append(erklaerungKasten);
      }

      frageKarte.append(rueckmeldung);
      player.append(frageKarte);

      // Feste untere Knopfleiste nach Beantwortung
      if (aktuelleFrageBeantwortet) {
        const fussLeiste = document.createElement("div");
        fussLeiste.className = "lektion-fussleiste";

        const fussInhalt = document.createElement("div");
        fussInhalt.className = "lektion-fussleiste-inhalt";

        const hatErklaerSeite =
          !istRichtigBeantwortet &&
          typeof frage.seite === "number" &&
          frage.seite >= 0 &&
          frage.seite < seiten.length;

        if (hatErklaerSeite) {
          const nochmalKnopf = document.createElement("button");
          nochmalKnopf.type = "button";
          nochmalKnopf.className = "knopf";
          nochmalKnopf.textContent = "Nochmal erklären";
          nochmalKnopf.addEventListener("click", () => {
            nachlesenSeiteIndex = frage.seite;
            phase = "nachlesen";
            zeichne(true);
          });
          fussInhalt.append(nochmalKnopf);
        }

        const weiterFrageKnopf = document.createElement("button");
        weiterFrageKnopf.type = "button";
        weiterFrageKnopf.className = hatErklaerSeite
          ? "knopf knopf-primaer"
          : "knopf knopf-primaer knopf-voll";

        const wirdFertig = istRichtigBeantwortet && warteschlange.length === 1;
        weiterFrageKnopf.textContent = wirdFertig
          ? "Ergebnis anzeigen"
          : "Weiter";

        weiterFrageKnopf.addEventListener("click", () => {
          const erledigterIndex = warteschlange.shift();
          if (!istRichtigBeantwortet && erledigterIndex !== undefined) {
            warteschlange.push(erledigterIndex);
          }

          if (warteschlange.length === 0) {
            phase = "ergebnis";
          } else {
            bereiteAktuelleFrageVor();
          }
          zeichne(true);
        });

        fussInhalt.append(weiterFrageKnopf);
        fussLeiste.append(fussInhalt);
        player.append(fussLeiste);
      }
    }

    // 4. ERGEBNISBILDSCHIRM
    else if (phase === "ergebnis") {
      const anzahlFragen = fragen.length;
      const punkte = ersterVersuchRichtig.size;

      if (!ergebnisGespeichert) {
        ergebnisGespeichert = true;
        speichereLektionErgebnis(lektion.id, punkte, anzahlFragen);
        aktualisiereLernfeldFortschritt(lernfeldId);
      }

      const karte = document.createElement("section");
      karte.className = "karte lektion-ergebnis";

      const ueberschrift = document.createElement("h2");
      ueberschrift.tabIndex = -1;
      ueberschrift.textContent = "Geschafft!";
      fokusZiel = ueberschrift;

      const ergebnisBereich = document.createElement("div");
      ergebnisBereich.className = "lektion-ergebnis-live";
      ergebnisBereich.setAttribute("aria-live", "polite");

      const punkteText = document.createElement("p");
      punkteText.className = "lektion-ergebnis-punkte";
      punkteText.textContent =
        anzahlFragen > 0
          ? `${punkte} von ${anzahlFragen} beim ersten Versuch richtig`
          : "Du hast alle Seiten dieser Lektion durchgearbeitet.";

      const lobText = document.createElement("p");
      lobText.className = "lektion-ergebnis-lob";

      if (anzahlFragen === 0 || punkte === anzahlFragen) {
        lobText.textContent =
          "Stark gemacht! Du hast alles direkt auf Anhieb sicher beherrscht.";
      } else if (punkte * 2 >= anzahlFragen) {
        lobText.textContent =
          "Gut gemacht! Die Grundlagen sitzen – und die schwierigen Fragen hast du am Ende auch geknackt.";
      } else {
        lobText.textContent =
          "Super, dass du drangeblieben bist! Wiederhole die Lektion am besten bald noch einmal, damit alles sicher sitzt.";
      }

      ergebnisBereich.append(punkteText, lobText);

      const knoepfe = document.createElement("div");
      knoepfe.className = "knopf-gruppe lektion-ergebnis-aktionen";

      const wiederholenKnopf = document.createElement("button");
      wiederholenKnopf.type = "button";
      wiederholenKnopf.className = "knopf";
      wiederholenKnopf.textContent = "Lektion wiederholen";
      wiederholenKnopf.addEventListener("click", () => {
        zustandZuruecksetzen();
        phase = seiten.length > 0 ? "seite" : fragen.length > 0 ? "frage" : "start";
        if (phase === "frage") {
          bereiteAktuelleFrageVor();
        }
        zeichne(true);
      });

      const zurueckKnopf = document.createElement("button");
      zurueckKnopf.type = "button";
      zurueckKnopf.className = "knopf knopf-primaer";
      zurueckKnopf.textContent = "Zurück zum Lernfeld";
      zurueckKnopf.addEventListener("click", () => {
        window.location.hash = zurueckZielHash;
      });

      knoepfe.append(wiederholenKnopf, zurueckKnopf);
      karte.append(ueberschrift, ergebnisBereich, knoepfe);
      player.append(karte);
    }

    ziel.replaceChildren(player);

    // Fachbegriffe antippbar machen (Claude, v0.11)
    if (glossarZiel) {
      markiereBegriffe(glossarZiel).catch(() => {});
    }

    if (mitFokusWechsel) {
      window.scrollTo(0, 0);
      if (fokusZiel) {
        fokusZiel.focus({ preventScroll: true });
      }
    }
  }

  // Beim Verlassen der Lektion laufende Simulationen beenden
  // Pfeiltasten am Computer: ← zurück, → weiter (nur auf Inhaltsseiten), Claude v0.10.1
  const onPfeiltaste = (event) => {
    if (aktivesOverlay || istGlossarOffen() || event.altKey || event.ctrlKey || event.metaKey) return;
    const ziel = event.target;
    if (
      ziel &&
      (ziel.closest("input, textarea, select, [contenteditable]") ||
        ziel.closest(".sim-stromkreis, .messschieber-karte, .oszi-karte, .fehlerbild-karte, .anim-karte, .labor-karte, .glossar-blatt"))
    ) return;
    if (!document.querySelector(".lektion-seite-titel")) return;
    const knoepfe = document.querySelectorAll(".lektion-fussleiste button");
    if (event.key === "ArrowRight") {
      const weiter = document.querySelector(".lektion-fussleiste .knopf-primaer");
      if (weiter && !weiter.disabled) { event.preventDefault(); weiter.click(); }
    } else if (event.key === "ArrowLeft" && knoepfe.length > 1) {
      const zurueck = knoepfe[0];
      if (zurueck && !zurueck.disabled && !zurueck.classList.contains("knopf-primaer")) { event.preventDefault(); zurueck.click(); }
    }
  };
  document.addEventListener("keydown", onPfeiltaste);

  window.addEventListener(
    "hashchange",
    () => {
      document.removeEventListener("keydown", onPfeiltaste);
      beendeSimulationen();
      // Offene Vollbild-Grafik bzw. Dialog sauber schließen (Tastatur-Listener entfernen), Claude v0.10.1
      if (aktivesOverlay) {
        aktivesOverlay.schliessen();
      }
    },
    { once: true }
  );

  zustandZuruecksetzen();
  zeichne(true);
}
