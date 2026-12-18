// app/js/app.js
import {
  registriereServiceWorker,
  fordereDauerhaftenSpeicherAn
} from "./pwa.js";
import { render as renderStart } from "./ansichten/start.js";
import { render as renderLernen } from "./ansichten/lernen.js";
import { render as renderWerkstatt } from "./ansichten/werkstatt.js";
import { render as renderRechnen } from "./ansichten/rechnen.js";
import { render as renderPruefung } from "./ansichten/pruefung.js";
import { render as renderLektion } from "./ansichten/lektion.js";
import { render as renderFachgespraech } from "./ansichten/fachgespraech.js";

// Routen: "#/<bereich>" oder "#/<bereich>/<parameter>".
// navReiter = welcher Reiter unten hervorgehoben wird.
const ROUTEN = {
  start: { render: renderStart, navReiter: "#/start" },
  lernen: { render: renderLernen, navReiter: "#/lernen", parameter: "lernfeld" },
  lektion: { render: renderLektion, navReiter: "#/lernen", parameter: "lektion", pflichtParameter: true },
  werkstatt: { render: renderWerkstatt, navReiter: "#/werkstatt", parameter: "fall" },
  rechnen: { render: renderRechnen, navReiter: "#/rechnen", parameter: "thema" },
  pruefung: { render: renderPruefung, navReiter: "#/pruefung" },
  fachgespraech: { render: renderFachgespraech, navReiter: "#/pruefung", parameter: "szenario" }
};

const ERLAUBTER_PARAMETER = /^[A-Za-z0-9-]{1,40}$/;

/**
 * Zerlegt den Hash in Route und Parameter.
 * @param {string} hash z. B. "#/lektion/LF03-01"
 * @returns {{ route: object, parameter: object } | null}
 */
function leseRoute(hash) {
  const teile = String(hash || "").replace(/^#\/?/, "").split("/");
  const name = teile[0];
  const wert = teile[1];
  if (!Object.prototype.hasOwnProperty.call(ROUTEN, name) || teile.length > 2) {
    return null;
  }
  const route = ROUTEN[name];
  const parameter = {};
  if (wert !== undefined && wert !== "") {
    if (!route.parameter || !ERLAUBTER_PARAMETER.test(wert)) {
      return null;
    }
    parameter[route.parameter] = wert;
  } else if (route.pflichtParameter) {
    return null;
  }
  return { route, parameter };
}

const STANDARD_ROUTE = "#/start";

let renderZaehler = 0;

/**
 * Zeigt den Aktualisierungshinweis an, sobald ein neuer Service Worker wartet.
 * @param {() => void} aktualisieren
 */
function zeigeUpdateHinweis(aktualisieren) {
  const bereich = document.getElementById("update-banner-bereich");
  if (!bereich) {
    return;
  }

  bereich.replaceChildren();

  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "update-hinweis";
  knopf.textContent = "Neue Version verfügbar – Tippen zum Aktualisieren";
  knopf.addEventListener("click", () => {
    knopf.disabled = true;
    knopf.textContent = "Wird aktualisiert …";
    aktualisieren();
  });

  bereich.append(knopf);
}

/**
 * Hebt den aktiven Reiter in der unteren Navigationsleiste hervor.
 * @param {string} aktiveRoute
 */
function aktualisiereNavigation(aktiveRoute) {
  const reiter = document.querySelectorAll(".nav-reiter");
  for (const link of reiter) {
    const istAktiv = link.dataset.route === aktiveRoute;
    link.classList.toggle("aktiv", istAktiv);
    if (istAktiv) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

/**
 * Wertet den aktuellen Hash aus und rendert die passende Ansicht.
 */
async function navigiere() {
  const ziel = document.getElementById("ansicht");
  if (!ziel) {
    return;
  }

  const treffer = leseRoute(window.location.hash);
  if (!treffer) {
    window.location.replace(STANDARD_ROUTE);
    return;
  }

  const laufendeNummer = ++renderZaehler;
  aktualisiereNavigation(treffer.route.navReiter);

  const renderFunktion = (behaelterZiel) => treffer.route.render(behaelterZiel, treffer.parameter);

  // Zwischencontainer verhindert Darstellungsfehler bei schnellem Reiterwechsel.
  // Der Container selbst wird eingehängt (nicht nur seine Kinder), damit Ansichten,
  // die sich nach einer Eingabe neu in "ziel" zeichnen, sichtbar bleiben.
  const behaelter = document.createElement("div");
  behaelter.className = "ansicht-behaelter";
  try {
    await renderFunktion(behaelter);
  } catch (fehler) {
    behaelter.replaceChildren();
    const fehlerKarte = document.createElement("section");
    fehlerKarte.className = "karte";
    const meldung = document.createElement("p");
    meldung.className = "meldung meldung-fehler";
    meldung.textContent =
      fehler instanceof Error
        ? fehler.message
        : "Die Ansicht konnte nicht geladen werden.";
    fehlerKarte.append(meldung);
    behaelter.append(fehlerKarte);
  }

  if (laufendeNummer !== renderZaehler) {
    return;
  }

  ziel.replaceChildren(behaelter);
  window.scrollTo(0, 0);
}

function starteApp() {
  registriereServiceWorker(zeigeUpdateHinweis);
  fordereDauerhaftenSpeicherAn();

  window.addEventListener("hashchange", navigiere);

  if (!leseRoute(window.location.hash)) {
    window.location.replace(STANDARD_ROUTE);
  } else {
    navigiere();
  }
}

starteApp();
