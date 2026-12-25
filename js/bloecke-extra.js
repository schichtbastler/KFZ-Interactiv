// app/js/bloecke-extra.js

const SVG_NS = "http://www.w3.org/2000/svg";
const AUTOPLAY_INTERVALL_MS = 3500;

/**
 * Erstellt einen sicheren relativen Pfad unter ./inhalte/grafiken/.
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
 * Wandelt Text mithilfe der übergebenen Funktion sicher in DOM-Knoten um.
 */
function fuegeFormatiertEin(ziel, text, formatiereText) {
  if (typeof formatiereText === "function") {
    ziel.append(formatiereText(text || ""));
  } else {
    ziel.append(document.createTextNode(String(text || "")));
  }
}

/**
 * Erstellt ein kleines Stern-/Werkzeug-Symbol für Vertiefungskästen (rein per DOM-API).
 */
function erstelleProfiSymbol() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "vertiefung-symbol");
  svg.setAttribute("aria-hidden", "true");

  const pfad = document.createElementNS(SVG_NS, "path");
  pfad.setAttribute(
    "d",
    "M12 2l2.4 6.6L21 9.5l-5.2 4.3 1.7 6.7L12 16.8l-5.5 3.7 1.7-6.7L3 9.5l6.6-.9L12 2z"
  );
  pfad.setAttribute("fill", "none");
  pfad.setAttribute("stroke", "currentColor");
  pfad.setAttribute("stroke-width", "2");
  pfad.setAttribute("stroke-linejoin", "round");

  svg.append(pfad);
  return svg;
}

/**
 * Erstellt eine interaktive Schrittfolge mit Bildern, Texten, Punkte-Anzeige,
 * Autoplay (3,5 s) und Wischgesten.
 *
 * @param {{ titel?: string, schritte?: Array<{ datei?: string, text?: string, alt?: string }> }} block
 * @param {(text: string) => DocumentFragment} [formatiereText]
 * @returns {HTMLElement}
 */
export function erstelleSchrittfolge(block, formatiereText) {
  const schritte = Array.isArray(block && block.schritte) ? block.schritte : [];

  const kasten = document.createElement("section");
  kasten.className = "schrittfolge-kasten";

  if (block && block.titel) {
    const titel = document.createElement("h3");
    titel.className = "schrittfolge-titel";
    titel.textContent = String(block.titel);
    kasten.append(titel);
  }

  if (schritte.length === 0) {
    return kasten;
  }

  // Alle Schritt-Bilder vorab laden
  const bildPfade = schritte.map((s) => baueGrafikPfad(s && s.datei));
  for (const pfad of bildPfade) {
    if (pfad) {
      const preload = new Image();
      preload.src = pfad;
    }
  }

  let aktiverIndex = 0;
  let autoplayTimer = null;

  const buehne = document.createElement("div");
  buehne.className = "schrittfolge-buehne";

  const bildRahmen = document.createElement("div");
  bildRahmen.className = "schrittfolge-bildrahmen";

  const bild = document.createElement("img");
  bild.className = "schrittfolge-bild";
  bildRahmen.append(bild);

  const zaehler = document.createElement("p");
  zaehler.className = "schrittfolge-zaehler text-gedaempft";

  const textBereich = document.createElement("p");
  textBereich.className = "schrittfolge-text";
  textBereich.setAttribute("aria-live", "polite");

  buehne.append(bildRahmen, zaehler, textBereich);

  // Punkte-Anzeige
  const punkteLeiste = document.createElement("div");
  punkteLeiste.className = "schrittfolge-punkte";
  punkteLeiste.setAttribute("role", "tablist");
  punkteLeiste.setAttribute("aria-label", "Schritte auswählen");

  const punktKnoepfe = [];
  for (let i = 0; i < schritte.length; i += 1) {
    const punkt = document.createElement("button");
    punkt.type = "button";
    punkt.className = "schrittfolge-punkt";
    punkt.setAttribute("role", "tab");
    punkt.setAttribute("aria-label", `Schritt ${i + 1} von ${schritte.length}`);
    punkt.addEventListener("click", () => {
      stoppeAutoplay();
      aktiverIndex = i;
      aktualisiere();
    });
    punktKnoepfe.push(punkt);
    punkteLeiste.append(punkt);
  }

  // Steuerleiste: Zurück, Abspielen/Pause, Weiter
  const steuerung = document.createElement("div");
  steuerung.className = "schrittfolge-steuerung";

  const zurueckKnopf = document.createElement("button");
  zurueckKnopf.type = "button";
  zurueckKnopf.className = "knopf schrittfolge-nav-knopf";
  zurueckKnopf.textContent = "‹ Zurück";
  zurueckKnopf.addEventListener("click", () => {
    stoppeAutoplay();
    if (aktiverIndex > 0) {
      aktiverIndex -= 1;
      aktualisiere();
    }
  });

  const autoplayKnopf = document.createElement("button");
  autoplayKnopf.type = "button";
  autoplayKnopf.className = "knopf schrittfolge-play-knopf";

  const weiterKnopf = document.createElement("button");
  weiterKnopf.type = "button";
  weiterKnopf.className = "knopf knopf-primaer schrittfolge-nav-knopf";
  weiterKnopf.textContent = "Weiter ›";
  weiterKnopf.addEventListener("click", () => {
    stoppeAutoplay();
    if (aktiverIndex < schritte.length - 1) {
      aktiverIndex += 1;
      aktualisiere();
    }
  });

  function stoppeAutoplay() {
    if (autoplayTimer !== null) {
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    aktualisiereAutoplayKnopf();
  }

  function starteAutoplay() {
    if (schritte.length <= 1) {
      return;
    }
    if (aktiverIndex >= schritte.length - 1) {
      aktiverIndex = 0;
      aktualisiere();
    }
    stoppeAutoplay();
    autoplayTimer = window.setInterval(() => {
      // Sicherstellen, dass der Timer stoppt, wenn die Ansicht verlassen wurde
      if (!kasten.isConnected) {
        stoppeAutoplay();
        return;
      }
      if (aktiverIndex < schritte.length - 1) {
        aktiverIndex += 1;
        aktualisiere();
        if (aktiverIndex >= schritte.length - 1) {
          stoppeAutoplay();
        }
      } else {
        stoppeAutoplay();
      }
    }, AUTOPLAY_INTERVALL_MS);
    aktualisiereAutoplayKnopf();
  }

  function aktualisiereAutoplayKnopf() {
    const laeuft = autoplayTimer !== null;
    autoplayKnopf.textContent = laeuft ? "⏸ Pause" : "▶ Abspielen";
    autoplayKnopf.setAttribute("aria-pressed", String(laeuft));
  }

  autoplayKnopf.addEventListener("click", () => {
    if (autoplayTimer !== null) {
      stoppeAutoplay();
    } else {
      starteAutoplay();
    }
  });

  steuerung.append(zurueckKnopf, autoplayKnopf, weiterKnopf);

  // Wischen links/rechts auf der Bühne
  let touchStartX = 0;
  let touchStartY = 0;
  let touchAktiv = false;

  buehne.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) {
        touchAktiv = false;
        return;
      }
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchAktiv = true;
    },
    { passive: true }
  );

  buehne.addEventListener(
    "touchend",
    (event) => {
      if (!touchAktiv || event.changedTouches.length !== 1) {
        return;
      }
      touchAktiv = false;
      const deltaX = event.changedTouches[0].clientX - touchStartX;
      const deltaY = event.changedTouches[0].clientY - touchStartY;

      if (Math.abs(deltaX) >= 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        stoppeAutoplay();
        if (deltaX < 0 && aktiverIndex < schritte.length - 1) {
          aktiverIndex += 1;
          aktualisiere();
        } else if (deltaX > 0 && aktiverIndex > 0) {
          aktiverIndex -= 1;
          aktualisiere();
        }
      }
    },
    { passive: true }
  );

  function aktualisiere() {
    const schritt = schritte[aktiverIndex] || {};
    const pfad = bildPfade[aktiverIndex];

    if (pfad) {
      bildRahmen.hidden = false;
      bild.src = pfad;
      bild.alt =
        String(schritt.alt || "") ||
        `Schritt ${aktiverIndex + 1} von ${schritte.length}`;
    } else {
      bildRahmen.hidden = true;
      bild.removeAttribute("src");
    }

    zaehler.textContent = `Schritt ${aktiverIndex + 1} von ${schritte.length}`;

    textBereich.replaceChildren();
    fuegeFormatiertEin(textBereich, schritt.text || "", formatiereText);

    zurueckKnopf.disabled = aktiverIndex === 0;
    weiterKnopf.disabled = aktiverIndex === schritte.length - 1;
    autoplayKnopf.disabled = schritte.length <= 1;

    for (let i = 0; i < punktKnoepfe.length; i += 1) {
      const aktiv = i === aktiverIndex;
      punktKnoepfe[i].classList.toggle("aktiv", aktiv);
      punktKnoepfe[i].setAttribute("aria-selected", String(aktiv));
    }

    aktualisiereAutoplayKnopf();
  }

  kasten.append(buehne, punkteLeiste, steuerung);
  aktualisiere();
  return kasten;
}

/**
 * Erstellt einen standardmäßig zugeklappten Vertiefungskasten ("Für Profis: ...").
 *
 * @param {{ titel?: string, bloecke?: object[] }} block
 * @param {(unterblock: object) => Node|null} erstelleBlock
 * @returns {HTMLElement}
 */
export function erstelleVertiefung(block, erstelleBlock) {
  const details = document.createElement("details");
  details.className = "vertiefung-kasten";

  const summary = document.createElement("summary");
  summary.className = "vertiefung-kopf";

  // art: "anleitung" = Hilfe zum Aufklappen für alle (z. B. Messschema), kein Profi-Stern (v0.14.2)
  const istAnleitung = block && block.art === "anleitung";
  if (istAnleitung) details.classList.add("vertiefung-anleitung");
  // art: "fehler" = typischer Anfängerfehler, Titel ohne Vorsatz (v0.15.0)
  const istFehler = block && block.art === "fehler";
  if (istFehler) details.classList.add("vertiefung-fehler");

  const titelGruppe = document.createElement("span");
  titelGruppe.className = "vertiefung-titel-gruppe";
  if (!istAnleitung && !istFehler) titelGruppe.append(erstelleProfiSymbol());

  const titelText = document.createElement("span");
  titelText.className = "vertiefung-titel";
  const zusatz = block && block.titel ? String(block.titel) : "Vertiefung";
  if (istFehler) titelText.textContent = zusatz;
  else titelText.textContent = istAnleitung ? `Zeig mir, wie: ${zusatz}` : `Für Profis: ${zusatz}`;
  titelGruppe.append(titelText);

  const pfeil = document.createElement("span");
  pfeil.className = "vertiefung-pfeil";
  pfeil.setAttribute("aria-hidden", "true");
  pfeil.textContent = "▾";

  summary.append(titelGruppe, pfeil);

  const inhalt = document.createElement("div");
  inhalt.className = "vertiefung-inhalt";

  const unterbloecke = Array.isArray(block && block.bloecke) ? block.bloecke : [];
  if (typeof erstelleBlock === "function") {
    for (const unterblock of unterbloecke) {
      const element = erstelleBlock(unterblock);
      if (element) {
        inhalt.append(element);
      }
    }
  }

  details.append(summary, inhalt);
  return details;
}
