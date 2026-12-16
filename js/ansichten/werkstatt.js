// app/js/ansichten/werkstatt.js

import { ladeJSON, zeigeLadefehler } from "../daten.js";
import { ladeWerkstattErgebnis } from "../speicher.js";
import { formatiereText } from "../text.js";
import { formatiereZahlDE } from "../pruefung/helfer.js";
import { renderFall } from "../werkstatt/fall.js";

/**
 * Erstellt eine Fall-Karte für die Werkstatt-Übersicht.
 * @param {object} fall
 */
function erstelleFallKarte(fall) {
  const ergebnis = ladeWerkstattErgebnis(fall.id);

  const li = document.createElement("li");

  const karte = document.createElement("a");
  karte.className = "karte werk-fall-karte";
  karte.href = `#/werkstatt/${encodeURIComponent(fall.id)}`;

  const kopf = document.createElement("div");
  kopf.className = "werk-fall-kopf";

  const titel = document.createElement("span");
  titel.className = "werk-fall-titel";
  titel.append(formatiereText(fall.titel || fall.id));

  kopf.append(titel);

  if (fall.lernfeld) {
    const lfBadge = document.createElement("span");
    lfBadge.className = "abzeichen";
    // "LF03" -> "Lernfeld 3" (Claude)
    const lf = /^LF(\d{1,2})/.exec(String(fall.lernfeld));
    lfBadge.textContent = lf ? `Lernfeld ${Number(lf[1])}` : String(fall.lernfeld);
    kopf.append(lfBadge);
  }

  const meta = document.createElement("p");
  meta.className = "text-gedaempft werk-fall-meta";
  const teile = [];
  if (fall.system) {
    teile.push(String(fall.system));
  }
  if (typeof fall.dauerMin === "number" && fall.dauerMin > 0) {
    teile.push(`ca. ${fall.dauerMin} Min.`);
  }
  meta.append(formatiereText(teile.join(" · ")));

  const statusZeile = document.createElement("div");
  statusZeile.className = "werk-fall-fuss";

  const status = document.createElement("span");
  if (ergebnis) {
    status.className = "werk-status werk-status-erledigt";
    status.textContent = `Bestes Ergebnis: ${formatiereZahlDE(
      ergebnis.punkte,
      1
    )} von ${formatiereZahlDE(ergebnis.maxPunkte, 1)} Punkten`;
  } else {
    status.className = "werk-status werk-status-neu";
    status.textContent = "Neu";
  }

  statusZeile.append(status);
  karte.append(kopf, meta, statusZeile);
  li.append(karte);
  return li;
}

/**
 * Rendert die Übersicht aller Werkstatt-Fälle (#/werkstatt).
 * @param {HTMLElement} ziel
 */
async function renderUebersicht(ziel) {
  let indexDaten;
  try {
    indexDaten = await ladeJSON("werkstatt/index.json");
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Die Werkstatt-Aufträge konnten nicht geladen werden.",
      () => {
        renderUebersicht(ziel);
      }
    );
    return;
  }

  const faelle = Array.isArray(indexDaten.faelle) ? indexDaten.faelle : [];

  const container = document.createElement("div");
  container.className = "werk-uebersicht";

  const ueberschrift = document.createElement("h2");
  ueberschrift.textContent = "Werkstatt";

  const einleitung = document.createElement("p");
  einleitung.className = "text-gedaempft";
  einleitung.textContent =
    "Hier übst du Kundenaufträge wie in der praktischen Prüfung.";

  container.append(ueberschrift, einleitung);

  const gruppen = [
    {
      titel: "Prüfung Teil 1 – Serviceauftrag",
      eintraege: faelle.filter((f) => f && f.teil === 1)
    },
    {
      titel: "Prüfung Teil 2 – Kundenauftrag",
      eintraege: faelle.filter((f) => f && f.teil === 2)
    }
  ];

  // Eventuelle Fälle ohne Teil 1/2 nicht verlieren
  const sonstige = faelle.filter((f) => f && f.teil !== 1 && f.teil !== 2);
  if (sonstige.length > 0) {
    gruppen.push({ titel: "Weitere Aufträge", eintraege: sonstige });
  }

  let anzahlGesamt = 0;

  for (const gruppe of gruppen) {
    if (gruppe.eintraege.length === 0) {
      continue;
    }
    anzahlGesamt += gruppe.eintraege.length;

    const abschnitt = document.createElement("section");
    abschnitt.className = "werk-gruppe";

    const gruppeTitel = document.createElement("h3");
    gruppeTitel.className = "werk-gruppe-titel";
    gruppeTitel.textContent = gruppe.titel;

    const liste = document.createElement("ul");
    liste.className = "werk-fall-liste";

    for (const fall of gruppe.eintraege) {
      liste.append(erstelleFallKarte(fall));
    }

    abschnitt.append(gruppeTitel, liste);
    container.append(abschnitt);
  }

  if (anzahlGesamt === 0) {
    const leerKarte = document.createElement("section");
    leerKarte.className = "karte";
    const text = document.createElement("p");
    text.textContent = "Für die Werkstatt werden gerade neue Aufträge erstellt.";
    leerKarte.append(text);
    container.append(leerKarte);
  }

  ziel.replaceChildren(container);
  window.scrollTo(0, 0);
}

/**
 * Rendert den Werkstatt-Bereich (Übersicht oder einzelnen Kundenauftrag).
 * @param {HTMLElement} ziel
 * @param {{ fall?: string }} [parameter]
 */
export async function render(ziel, parameter = {}) {
  if (parameter && typeof parameter.fall === "string" && parameter.fall.trim()) {
    await renderFall(ziel, parameter.fall.trim());
  } else {
    await renderUebersicht(ziel);
  }
}
