// app/js/simulationen/index.js

const ERLAUBTE_MODULE = {
  stromkreis: () => import("./stromkreis.js"),
  messschieber: () => import("./messschieber.js"),
  // Funktionsanimationen und Labore (Claude, v0.11)
  viertakt: () => import("./animation/viertakt.js"),
  kaeltekreislauf: () => import("./animation/kaeltekreislauf.js"),
  "abs-regelung": () => import("./animation/abs.js"),
  differenzial: () => import("./animation/differenzial.js"),
  kupplung: () => import("./animation/kupplung.js"),
  bremshydraulik: () => import("./animation/bremshydraulik.js"),
  "labor-spannungsfall": () => import("./labor/spannungsfall.js"),
  "labor-fahrwerk": () => import("./labor/fahrwerk.js"),
  "labor-uebersetzung": () => import("./labor/uebersetzung.js"),
  oszilloskop: () => import("./oszi/oszilloskop.js")
};

/**
 * Zeigt eine verständliche Fehlermeldung im Simulations-Container an.
 * @param {HTMLElement} container
 * @param {string} nachricht
 */
function zeigeHinweis(container, nachricht) {
  const kasten = document.createElement("div");
  kasten.className = "karte sim-hinweis";

  const meldung = document.createElement("p");
  meldung.className = "meldung meldung-fehler";
  meldung.textContent = nachricht;

  kasten.append(meldung);
  container.replaceChildren(kasten);
}

/**
 * Lädt und startet ein erlaubtes Simulationsmodul im angegebenen Container.
 * Liefert immer ein Objekt mit `beenden()` zurück.
 *
 * @param {HTMLElement} container
 * @param {string} modul
 * @param {object} [einstellungen]
 * @returns {Promise<{ beenden: () => void }>}
 */
export async function starteSimulation(container, modul, einstellungen = {}) {
  const leeresHandle = { beenden() {} };

  if (!container) {
    return leeresHandle;
  }

  const modulName = typeof modul === "string" ? modul.trim() : "";

  if (!Object.prototype.hasOwnProperty.call(ERLAUBTE_MODULE, modulName)) {
    zeigeHinweis(
      container,
      `Die Simulation "${modulName || "unbekannt"}" ist leider nicht verfügbar.`
    );
    return leeresHandle;
  }

  try {
    const geladen = await ERLAUBTE_MODULE[modulName]();
    if (!geladen || typeof geladen.starte !== "function") {
      zeigeHinweis(
        container,
        `Die Simulation "${modulName}" konnte nicht gestartet werden.`
      );
      return leeresHandle;
    }

    // await: falls ein Modul starte() als async-Funktion liefert (Claude)
    const instanz = await geladen.starte(container, einstellungen || {});
    return {
      beenden() {
        if (instanz && typeof instanz.beenden === "function") {
          instanz.beenden();
        }
      }
    };
  } catch (fehler) {
    console.warn("Fehler beim Laden der Simulation:", modulName, fehler);
    zeigeHinweis(
      container,
      `Die Simulation "${modulName}" konnte nicht geladen werden. Bitte versuche es später erneut.`
    );
    return leeresHandle;
  }
}
