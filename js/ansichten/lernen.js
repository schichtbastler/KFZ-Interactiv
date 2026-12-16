// app/js/ansichten/lernen.js

import { ladeJSON, zeigeLadefehler } from "../daten.js";
import { laden, ladeLektionErgebnis } from "../speicher.js";

const ALLE_FUENF_SCHWERPUNKTE = ["P", "N", "M", "S", "K"];

// Filterzustand bleibt nur im Seitenspeicher (nicht in localStorage)
let nurPruefungTeil1 = false;

/**
 * Filtert die Lernfelder analog zur Startseite nach Profil und optionalem Teil-1-Filter.
 */
function filtereLernfelder(lernfelder, profil, nurTeil1, mitLektionen = new Set(), teil1Lernfelder = new Set()) {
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
        const fuerAlle = ALLE_FUENF_SCHWERPUNKTE.every((id) =>
          lf.schwerpunkte.includes(id)
        );
        // Ohne Schwerpunkt auch Lernfelder zeigen, für die es Lektionen gibt (Claude, v0.10.1)
        if (!fuerAlle && !mitLektionen.has(lf.id)) {
          return false;
        }
      } else if (!lf.schwerpunkte.includes(profil.schwerpunkt)) {
        return false;
      }

      // „Nur Prüfung Teil 1“: auch Lernpfade zeigen, die eine Teil-1-Lektion enthalten (z. B. BB01-02), Claude v0.10.1
      if (nurTeil1 && lf.teil1 !== true && !teil1Lernfelder.has(lf.id)) {
        return false;
      }

      return true;
    })
    .sort(sortiereLernfelder);
}

/** Lernfelder zuerst, danach der Lernpfad „Beruf und Betrieb“ (Claude). */
function sortiereLernfelder(a, b) {
  const bbA = a.bereich === "bb" ? 1 : 0;
  const bbB = b.bereich === "bb" ? 1 : 0;
  return bbA - bbB || a.jahr - b.jahr || a.nr - b.nr;
}

/** Anzeigename: „Lernfeld 3“ bzw. „Beruf und Betrieb“ (Claude). */
function bezeichnung(lf) {
  return lf.bereich === "bb" ? "Beruf und Betrieb" : `Lernfeld ${lf.nr}`;
}

/**
 * Rendert die Übersicht aller passenden Lernfelder (#/lernen).
 */
async function renderLernfeldListe(ziel) {
  const speicherDaten = laden();
  const profil = speicherDaten.profil;

  // Kein Profil eingerichtet
  if (!profil) {
    const abschnitt = document.createElement("section");
    abschnitt.className = "karte";

    const ueberschrift = document.createElement("h2");
    ueberschrift.textContent = "Lernen";

    const hinweis = document.createElement("p");
    hinweis.textContent =
      "Bitte wähle zuerst dein Ausbildungsjahr und deinen Schwerpunkt auf der Startseite aus, damit dir die passenden Lernfelder angezeigt werden.";

    const link = document.createElement("a");
    link.className = "knopf knopf-primaer";
    link.href = "#/start";
    link.textContent = "Profil auf der Startseite einrichten";

    abschnitt.append(ueberschrift, hinweis, link);
    ziel.replaceChildren(abschnitt);
    return;
  }

  let lernfeldDaten;
  let indexDaten;
  try {
    [lernfeldDaten, indexDaten] = await Promise.all([
      ladeJSON("lernfelder.json"),
      ladeJSON("lektionen/index.json")
    ]);
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Die Lerndaten konnten nicht geladen werden.",
      () => {
        renderLernfeldListe(ziel);
      }
    );
    return;
  }

  const alleLernfelder = Array.isArray(lernfeldDaten.lernfelder)
    ? lernfeldDaten.lernfelder
    : [];
  const alleLektionen = Array.isArray(indexDaten.lektionen)
    ? indexDaten.lektionen
    : [];

  // Lektionen nach Lernfeld-ID gruppieren
  const lektionenProLernfeld = new Map();
  for (const lektion of alleLektionen) {
    if (!lektion || typeof lektion.lernfeld !== "string") {
      continue;
    }
    if (!lektionenProLernfeld.has(lektion.lernfeld)) {
      lektionenProLernfeld.set(lektion.lernfeld, []);
    }
    lektionenProLernfeld.get(lektion.lernfeld).push(lektion);
  }

  const zeichneListe = () => {
    const container = document.createElement("div");
    container.className = "lernen-ansicht";

    // Kopfbereich mit Überschrift und Filter-Schalter
    const kopf = document.createElement("div");
    kopf.className = "lernen-kopf";

    const ueberschrift = document.createElement("h2");
    ueberschrift.textContent = "Lernen";

    const filterKnopf = document.createElement("button");
    filterKnopf.type = "button";
    filterKnopf.className = "lernen-filter-schalter";
    filterKnopf.setAttribute("aria-pressed", String(nurPruefungTeil1));
    if (nurPruefungTeil1) {
      filterKnopf.classList.add("aktiv");
    }

    const schalterSpur = document.createElement("span");
    schalterSpur.className = "lernen-schalter-spur";
    schalterSpur.setAttribute("aria-hidden", "true");

    const schalterKnubbel = document.createElement("span");
    schalterKnubbel.className = "lernen-schalter-knubbel";
    schalterSpur.append(schalterKnubbel);

    const schalterText = document.createElement("span");
    schalterText.textContent = "Nur Prüfung Teil 1";

    filterKnopf.append(schalterSpur, schalterText);
    filterKnopf.addEventListener("click", () => {
      nurPruefungTeil1 = !nurPruefungTeil1;
      zeichneListe();
    });

    kopf.append(ueberschrift, filterKnopf);
    container.append(kopf);

    const gefiltert = filtereLernfelder(
      alleLernfelder,
      profil,
      nurPruefungTeil1,
      new Set(lektionenProLernfeld.keys()),
      new Set(alleLektionen.filter((l) => l && l.teil1 === true).map((l) => l.lernfeld))
    );

    if (gefiltert.length === 0) {
      const leerKarte = document.createElement("section");
      leerKarte.className = "karte";
      const text = document.createElement("p");
      text.textContent =
        "Für die aktuelle Auswahl wurden keine Lernfelder gefunden.";
      leerKarte.append(text);
      container.append(leerKarte);
      ziel.replaceChildren(container);
      return;
    }

    let liste = document.createElement("ul");
    liste.className = "lernen-liste";
    let bbBegonnen = false;
    let vorschauBegonnen = false;

    for (const lf of gefiltert) {
      // Eigener Abschnitt für den Lernpfad „Beruf und Betrieb“ (Claude)
      if (lf.bereich === "bb" && !bbBegonnen) {
        bbBegonnen = true;
        if (liste.childElementCount > 0) container.append(liste);
        const bbKopf = document.createElement("h3");
        bbKopf.className = "lernen-abschnitt-titel";
        bbKopf.textContent = "Beruf und Betrieb";
        const bbText = document.createElement("p");
        bbText.className = "text-gedaempft";
        bbText.textContent = "Arbeitsschutz, Umweltschutz, deine Rechte in der Ausbildung, Kunde und Betrieb – wichtig für den Alltag und für Wirtschafts- und Sozialkunde.";
        container.append(bbKopf, bbText);
        liste = document.createElement("ul");
        liste.className = "lernen-liste";
      }

      // Abschnitt für spätere Ausbildungsjahre (Claude, v0.9)
      if (lf.bereich !== "bb" && lf.jahr > profil.jahr && !vorschauBegonnen) {
        vorschauBegonnen = true;
        if (liste.childElementCount > 0) container.append(liste);
        const vKopf = document.createElement("h3");
        vKopf.className = "lernen-abschnitt-titel";
        vKopf.textContent = "Vorschau: später in der Ausbildung";
        const vText = document.createElement("p");
        vText.className = "text-gedaempft";
        vText.textContent = "Inhalte aus den nächsten Ausbildungsjahren und für die Prüfung Teil 2 – du kannst schon jetzt reinschauen.";
        container.append(vKopf, vText);
        liste = document.createElement("ul");
        liste.className = "lernen-liste";
      }

      const lektionen = lektionenProLernfeld.get(lf.id) || [];
      const gesamt = lektionen.length;
      const hatLektionen = gesamt > 0;

      let erledigt = 0;
      for (const lektion of lektionen) {
        if (ladeLektionErgebnis(lektion.id) !== null) {
          erledigt += 1;
        }
      }

      // Immer frisch berechnen: Kommen neue Lektionen dazu, sinkt der Fortschritt
      // korrekt (ein gespeicherter Wert wie 100 % wäre dann veraltet).
      const prozent = gesamt > 0 ? Math.round((erledigt / gesamt) * 100) : 0;

      const eintrag = document.createElement("li");

      const karte = document.createElement(hatLektionen ? "a" : "div");
      karte.className = hatLektionen
        ? "karte lernen-lf-karte"
        : "karte lernen-lf-karte lernen-lf-inaktiv";

      if (hatLektionen) {
        karte.href = `#/lernen/${encodeURIComponent(lf.id)}`;
      } else {
        karte.setAttribute("aria-disabled", "true");
      }

      const kartenKopf = document.createElement("div");
      kartenKopf.className = "lernen-karten-kopf";

      const nummer = document.createElement("span");
      nummer.className = "lernen-lf-nummer";
      nummer.textContent = bezeichnung(lf);
      kartenKopf.append(nummer);

      if (lf.teil1 === true) {
        const abzeichen = document.createElement("span");
        abzeichen.className = "abzeichen";
        abzeichen.textContent = "Prüfung Teil 1";
        kartenKopf.append(abzeichen);
      }

      const titel = document.createElement("p");
      titel.className = "lernen-lf-titel";
      titel.textContent = String(lf.titel || "");

      karte.append(kartenKopf, titel);

      if (hatLektionen) {
        const anzahlText = document.createElement("p");
        anzahlText.className = "lernen-lf-meta text-gedaempft";
        anzahlText.textContent = `${erledigt} von ${gesamt} ${
          gesamt === 1 ? "Lektion" : "Lektionen"
        }`;

        const fortschrittZeile = document.createElement("div");
        fortschrittZeile.className = "lernen-fortschritt-zeile";

        const balkenRahmen = document.createElement("div");
        balkenRahmen.className = "fortschritt";
        balkenRahmen.setAttribute("role", "progressbar");
        balkenRahmen.setAttribute("aria-label", `Fortschritt ${bezeichnung(lf)}: ${lf.titel}`);
        balkenRahmen.setAttribute("aria-valuemin", "0");
        balkenRahmen.setAttribute("aria-valuemax", "100");
        balkenRahmen.setAttribute("aria-valuenow", String(prozent));

        const balken = document.createElement("div");
        balken.className = "fortschritt-balken";
        balken.style.width = `${prozent}%`;
        balkenRahmen.append(balken);

        const wertText = document.createElement("span");
        wertText.className = "lernen-fortschritt-wert";
        wertText.textContent = `${prozent} %`;

        fortschrittZeile.append(balkenRahmen, wertText);
        karte.append(anzahlText, fortschrittZeile);
      } else {
        const folgtHinweis = document.createElement("p");
        folgtHinweis.className = "lernen-lf-folgt";
        folgtHinweis.textContent = "Lektionen folgen";
        karte.append(folgtHinweis);
      }

      eintrag.append(karte);
      liste.append(eintrag);
    }

    container.append(liste);
    ziel.replaceChildren(container);
  };

  zeichneListe();
}

/**
 * Rendert die Lektionsliste eines bestimmten Lernfelds (#/lernen/<Lernfeld-id>).
 */
async function renderLernfeldDetail(ziel, lernfeldId) {
  let lernfeldDaten;
  let indexDaten;
  try {
    [lernfeldDaten, indexDaten] = await Promise.all([
      ladeJSON("lernfelder.json"),
      ladeJSON("lektionen/index.json")
    ]);
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Die Lektionen konnten nicht geladen werden.",
      () => {
        renderLernfeldDetail(ziel, lernfeldId);
      }
    );
    return;
  }

  const alleLernfelder = Array.isArray(lernfeldDaten.lernfelder)
    ? lernfeldDaten.lernfelder
    : [];
  const alleLektionen = Array.isArray(indexDaten.lektionen)
    ? indexDaten.lektionen
    : [];

  const lernfeld = alleLernfelder.find((lf) => lf.id === lernfeldId);

  const container = document.createElement("div");
  container.className = "lernen-ansicht";

  const zurueckLink = document.createElement("a");
  zurueckLink.className = "lernen-zurueck";
  zurueckLink.href = "#/lernen";
  zurueckLink.textContent = "← Alle Lernfelder";
  container.append(zurueckLink);

  if (!lernfeld) {
    const fehlerKarte = document.createElement("section");
    fehlerKarte.className = "karte";
    const meldung = document.createElement("p");
    meldung.className = "meldung meldung-fehler";
    meldung.textContent = `Das Lernfeld "${lernfeldId}" wurde nicht gefunden.`;
    fehlerKarte.append(meldung);
    container.append(fehlerKarte);
    ziel.replaceChildren(container);
    return;
  }

  // Lernfeld-Kopf
  const detailKopf = document.createElement("header");
  detailKopf.className = "lernen-detail-kopf";

  const metaZeile = document.createElement("div");
  metaZeile.className = "lernen-karten-kopf";

  const nummer = document.createElement("span");
  nummer.className = "lernen-lf-nummer";
  nummer.textContent = bezeichnung(lernfeld);
  metaZeile.append(nummer);

  if (lernfeld.teil1 === true) {
    const abzeichen = document.createElement("span");
    abzeichen.className = "abzeichen";
    abzeichen.textContent = "Prüfung Teil 1";
    metaZeile.append(abzeichen);
  }

  const titel = document.createElement("h2");
  titel.textContent = String(lernfeld.titel || "");

  detailKopf.append(metaZeile, titel);
  container.append(detailKopf);

  // Zugehörige Lektionen nach Reihenfolge sortiert
  const lektionen = alleLektionen
    .filter((l) => l && l.lernfeld === lernfeldId)
    .sort((a, b) => (a.reihenfolge ?? 0) - (b.reihenfolge ?? 0));

  if (lektionen.length === 0) {
    const leerKarte = document.createElement("section");
    leerKarte.className = "karte";
    const hinweis = document.createElement("p");
    hinweis.textContent =
      "Für dieses Lernfeld werden die Lektionen gerade geschrieben.";
    leerKarte.append(hinweis);
    container.append(leerKarte);
    ziel.replaceChildren(container);
    return;
  }

  const liste = document.createElement("ul");
  liste.className = "lernen-liste";

  for (const lektion of lektionen) {
    const ergebnis = ladeLektionErgebnis(lektion.id);

    const eintrag = document.createElement("li");

    const karte = document.createElement("a");
    karte.className = "karte lernen-lektion-karte";
    karte.href = `#/lektion/${encodeURIComponent(lektion.id)}`;

    const kopfZeile = document.createElement("div");
    kopfZeile.className = "lernen-karten-kopf";

    const lektionTitel = document.createElement("span");
    lektionTitel.className = "lernen-lektion-titel";
    lektionTitel.textContent = String(lektion.titel || "");
    kopfZeile.append(lektionTitel);

    if (lektion.teil1 === true) {
      const abzeichen = document.createElement("span");
      abzeichen.className = "abzeichen";
      abzeichen.textContent = "Prüfung Teil 1";
      kopfZeile.append(abzeichen);
    }

    const fussZeile = document.createElement("div");
    fussZeile.className = "lernen-lektion-fuss";

    if (typeof lektion.dauerMin === "number" && lektion.dauerMin > 0) {
      const dauer = document.createElement("span");
      dauer.className = "text-gedaempft";
      dauer.textContent = `ca. ${lektion.dauerMin} Min.`;
      fussZeile.append(dauer);
    }

    const status = document.createElement("span");
    if (ergebnis) {
      status.className = "lernen-status lernen-status-erledigt";
      status.textContent = `Erledigt – ${ergebnis.punkte} von ${ergebnis.maxPunkte} richtig`;
    } else {
      status.className = "lernen-status lernen-status-neu";
      status.textContent = "Neu";
    }
    fussZeile.append(status);

    karte.append(kopfZeile, fussZeile);
    eintrag.append(karte);
    liste.append(eintrag);
  }

  container.append(liste);
  ziel.replaceChildren(container);
}

/**
 * Rendert den Lernen-Bereich (Übersicht oder Lektionen eines Lernfelds).
 * @param {HTMLElement} ziel
 * @param {{ lernfeld?: string }} [parameter]
 */
export async function render(ziel, parameter = {}) {
  if (parameter && typeof parameter.lernfeld === "string" && parameter.lernfeld) {
    await renderLernfeldDetail(ziel, parameter.lernfeld);
  } else {
    await renderLernfeldListe(ziel);
  }
}
