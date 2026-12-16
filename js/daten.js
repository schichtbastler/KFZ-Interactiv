// app/js/daten.js

const zwischenspeicher = new Map();

/**
 * Normalisiert den Dateinamen und verhindert Pfadausbrüche.
 * @param {string} name
 * @returns {string}
 */
function bereinigeDateiname(name) {
  const bereinigt = String(name || "").trim().replace(/^\/+/, "");
  if (!bereinigt || bereinigt.includes("..")) {
    throw new Error("Ungültiger Dateiname für Inhaltsdaten.");
  }
  return bereinigt.endsWith(".json") ? bereinigt : `${bereinigt}.json`;
}

/**
 * Lädt eine JSON-Datei aus ./inhalte/ mit In-Memory-Zwischenspeicher.
 * Wirft bei Fehlern eine verständliche Meldung auf Deutsch.
 *
 * @param {string} name Dateiname unter ./inhalte/ (z. B. "lernfelder.json")
 * @returns {Promise<any>}
 */
export async function ladeJSON(name) {
  const dateiname = bereinigeDateiname(name);

  if (zwischenspeicher.has(dateiname)) {
    return zwischenspeicher.get(dateiname);
  }

  const pfad = `./inhalte/${dateiname}`;

  let antwort;
  try {
    antwort = await fetch(pfad, {
      headers: { Accept: "application/json" }
    });
  } catch {
    throw new Error(
      `Die Inhaltsdatei "${dateiname}" konnte nicht geladen werden. Bitte prüfe deine Internetverbindung oder versuche es erneut.`
    );
  }

  if (!antwort.ok) {
    throw new Error(
      `Die Inhaltsdatei "${dateiname}" ist derzeit nicht erreichbar (Fehler ${antwort.status}).`
    );
  }

  let daten;
  try {
    daten = await antwort.json();
  } catch {
    throw new Error(
      `Die Inhaltsdatei "${dateiname}" konnte nicht verarbeitet werden.`
    );
  }

  zwischenspeicher.set(dateiname, daten);
  return daten;
}

/**
 * Stellt eine verständliche Fehlermeldung in einer Ansicht dar,
 * optional mit einem Knopf zum erneuten Laden.
 *
 * @param {HTMLElement} ziel
 * @param {string} meldung
 * @param {() => void} [erneutLaden]
 */
export function zeigeLadefehler(ziel, meldung, erneutLaden) {
  const karte = document.createElement("section");
  karte.className = "karte";

  const titel = document.createElement("h2");
  titel.textContent = "Inhalte konnten nicht geladen werden";

  const text = document.createElement("p");
  text.className = "meldung meldung-fehler";
  text.textContent =
    meldung || "Beim Laden der Daten ist ein Fehler aufgetreten.";

  karte.append(titel, text);

  if (typeof erneutLaden === "function") {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "knopf knopf-primaer";
    knopf.textContent = "Erneut versuchen";
    knopf.addEventListener("click", erneutLaden);
    karte.append(knopf);
  }

  ziel.append(karte);
}
