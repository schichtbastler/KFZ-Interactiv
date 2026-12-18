import { erstelleFormel, formelAlsText, erstelleGroessenTabelle } from "../formel.js";
const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attribute = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [schluessel, wert] of Object.entries(attribute)) {
    el.setAttribute(schluessel, String(wert));
  }
  return el;
}

/**
 * Erstellt ein interaktives Formeldreieck als SVG (rein per createElementNS).
 * Tippen oder Tastatur (Tab + Enter/Leertaste) auf eine der drei Größen
 * deckt diese ab und zeigt darunter die umgestellte Formel an.
 *
 * @param {{ oben: string, links: string, rechts: string }} dreieck
 * @returns {HTMLElement}
 */
/** Klammert zusammengesetzte Ausdrücke wie „p/100“, damit „W / (p/100)“ eindeutig bleibt. */
function klammer(t) {
  const s = String(t).trim();
  if (!/[/·*:+\-−]/.test(s)) return s;
  if (s.startsWith("(") && s.endsWith(")")) {
    let tiefe = 0;
    let ganz = true;
    for (let i = 0; i < s.length; i += 1) {
      if (s[i] === "(") tiefe += 1;
      else if (s[i] === ")") tiefe -= 1;
      if (tiefe === 0 && i < s.length - 1) { ganz = false; break; }
    }
    if (ganz) return s;
  }
  return `(${s})`;
}

export function erstelleFormeldreieck(dreieck) {
  const { oben, links, rechts } = dreieck;
  const vorgabe = dreieck.formeln && typeof dreieck.formeln === "object" ? dreieck.formeln : {};

  const behaelter = document.createElement("div");
  behaelter.className = "rechen-dreieck-box";

  const hinweis = document.createElement("p");
  hinweis.className = "text-gedaempft rechen-dreieck-hinweis";
  hinweis.textContent = "Tippe auf die gesuchte Größe, um sie abzudecken:";

  const svg = svgEl("svg", {
    viewBox: "0 0 260 210",
    class: "rechen-dreieck-svg",
    role: "group",
    "aria-label": `Interaktives Formeldreieck mit ${oben}, ${links} und ${rechts}`
  });

  // Drei anklickbare Bereiche im Dreieck:
  // Spitze (130, 12), links unten (20, 198), rechts unten (240, 198)
  // Horizontale Trennlinie bei y = 105: x geht dort von 75 bis 185
  const felder = [
    {
      id: "oben",
      name: oben,
      punkte: "130,12 185,105 75,105",
      textX: 130,
      textY: 78,
      formel: vorgabe.oben || `${oben} = ${klammer(links)} · ${klammer(rechts)}`
    },
    {
      id: "links",
      name: links,
      punkte: "75,105 130,105 130,198 20,198",
      textX: 84,
      textY: 164,
      formel: vorgabe.links || `${links} = ${klammer(oben)} / ${klammer(rechts)}`
    },
    {
      id: "rechts",
      name: rechts,
      punkte: "130,105 185,105 240,198 130,198",
      textX: 176,
      textY: 164,
      formel: vorgabe.rechts || `${rechts} = ${klammer(oben)} / ${klammer(links)}`
    }
  ];

  const ausgabe = document.createElement("p");
  ausgabe.className = "rechen-dreieck-ausgabe";
  ausgabe.setAttribute("aria-live", "polite");

  let abgedeckt = "oben";
  const gruppenMap = new Map();

  const aktualisiere = () => {
    for (const feld of felder) {
      const eintrag = gruppenMap.get(feld.id);
      const istAbgedeckt = abgedeckt === feld.id;
      eintrag.gruppe.classList.toggle("abgedeckt", istAbgedeckt);
      eintrag.gruppe.setAttribute("aria-pressed", String(istAbgedeckt));
      if (istAbgedeckt) {
        ausgabe.replaceChildren(erstelleFormel(feld.formel, { gross: true }));
      }
    }
  };

  for (const feld of felder) {
    const gruppe = svgEl("g", {
      class: "rechen-dreieck-feld",
      tabindex: "0",
      role: "button",
      "aria-label": `Größe ${feld.name} abdecken, Formel: ${formelAlsText(feld.formel)}`
    });

    const flaeche = svgEl("polygon", {
      points: feld.punkte,
      class: "rechen-dreieck-flaeche"
    });

    const text = svgEl("text", {
      x: feld.textX,
      y: feld.textY,
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      class: "rechen-dreieck-text"
    });
    text.textContent = feld.name;

    const waehlen = () => {
      abgedeckt = feld.id;
      aktualisiere();
    };

    gruppe.addEventListener("click", waehlen);
    gruppe.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        waehlen();
      }
    });

    gruppe.append(flaeche, text);
    svg.append(gruppe);
    gruppenMap.set(feld.id, { gruppe });
  }

  // Dekorative Trennzeichen (Bruchstrich und Malpunkt)
  const bruchstrich = svgEl("line", {
    x1: 75,
    y1: 105,
    x2: 185,
    y2: 105,
    class: "rechen-dreieck-linie",
    "pointer-events": "none"
  });
  const senkrechte = svgEl("line", {
    x1: 130,
    y1: 105,
    x2: 130,
    y2: 198,
    class: "rechen-dreieck-linie",
    "pointer-events": "none"
  });
  const malKreis = svgEl("circle", {
    cx: 130,
    cy: 158,
    r: 10,
    class: "rechen-dreieck-zeichen-bg",
    "pointer-events": "none"
  });
  const malText = svgEl("text", {
    x: 130,
    y: 159,
    "text-anchor": "middle",
    "dominant-baseline": "middle",
    class: "rechen-dreieck-zeichen",
    "pointer-events": "none"
  });
  malText.textContent = "·";

  const rahmenDreieck = svgEl("polygon", {
    points: "130,12 240,198 20,198",
    fill: "none",
    class: "rechen-dreieck-kontur",
    "pointer-events": "none"
  });

  svg.append(bruchstrich, senkrechte, malKreis, malText, rahmenDreieck);

  behaelter.append(hinweis, svg, ausgabe);
  aktualisiere();
  return behaelter;
}

/**
 * Erstellt die komplette Formelkarte (Formelliste + optionales Formeldreieck).
 * @param {{ formeln?: Array<{ formel: string, bedeutung: string }>, dreieck?: object|null }} formelkarte
 * @returns {HTMLElement}
 */
export function erstelleFormelkarte(formelkarte) {
  const kasten = document.createElement("div");
  kasten.className = "rechen-formelkarte";

  if (formelkarte && formelkarte.dreieck) {
    kasten.append(erstelleFormeldreieck(formelkarte.dreieck));
  }

  const formeln = Array.isArray(formelkarte?.formeln) ? formelkarte.formeln : [];
  if (formeln.length > 0) {
    const liste = document.createElement("ul");
    liste.className = "rechen-formelliste";

    for (const eintrag of formeln) {
      const li = document.createElement("li");
      li.className = "rechen-formel-eintrag";

      const formelEl = document.createElement("div");
      formelEl.className = "rechen-formel-ausdruck";
      // mehrere Formeln in einer Zeile ("a · b · c = d" bleibt, "F1 · F2" mit " · " zwischen Gleichungen wird getrennt)
      for (const teil of teileFormeln(String(eintrag.formel || ""))) {
        formelEl.append(erstelleFormel(teil, { gross: true }));
      }

      const bedeutungEl = document.createElement("div");
      bedeutungEl.className = "rechen-formel-bedeutung";
      const zeilen = legendenZeilen(String(eintrag.bedeutung || ""));
      if (zeilen) {
        bedeutungEl.append(erstelleGroessenTabelle(zeilen));
      } else {
        bedeutungEl.classList.add("text-gedaempft");
        bedeutungEl.textContent = String(eintrag.bedeutung || "");
      }

      li.append(formelEl, bedeutungEl);
      liste.append(li);
    }

    kasten.append(liste);
  }

  return kasten;
}

/** Trennt "1 A = 1000 mA · 1 kΩ = 1000 Ω" in zwei Gleichungen (Claude, v0.12). */
function teileFormeln(text) {
  const teile = text.split(" · ");
  const ergebnis = [];
  for (const teil of teile) {
    const letzte = ergebnis.length ? ergebnis[ergebnis.length - 1] : null;
    const neueGleichung = letzte !== null && letzte.includes("=") && /^[^=]{1,10}=/.test(teil);
    if (letzte === null || neueGleichung) ergebnis.push(teil);
    else ergebnis[ergebnis.length - 1] = `${letzte} · ${teil}`;
  }
  return ergebnis;
}

/** "U Spannung in V, R Widerstand in Ω" → Tabellenzeilen, sonst null. */
function legendenZeilen(text) {
  const teile = text.split(/,\s+/);
  const zeilen = [];
  for (const t of teile) {
    const m = /^(\S{1,8})\s+([A-ZÄÖÜ][^,]*?)\s+in\s+(\S+)$/.exec(t.trim());
    if (!m) return null;
    zeilen.push({ zeichen: m[1], bedeutung: m[2], einheit: m[3] });
  }
  return zeilen.length ? zeilen : null;
}
