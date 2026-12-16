// app/js/simulationen/stromkreis-svg.js

import { MESSPUNKTE } from "./stromkreis-modell.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// Koordinaten der 7 Messpunkte im ViewBox-System (380 × 275)
const PUNKT_KOORDINATEN = {
  M1: { x: 36, y: 64, labelDx: 16, labelDy: 4, anchor: "start" },
  M2: { x: 162, y: 46, labelDx: 0, labelDy: -14, anchor: "middle" },
  M3: { x: 266, y: 46, labelDx: 0, labelDy: -14, anchor: "middle" },
  M4: { x: 336, y: 80, labelDx: -16, labelDy: 4, anchor: "end" },
  M5: { x: 336, y: 194, labelDx: -16, labelDy: 4, anchor: "end" },
  M6: { x: 174, y: 224, labelDx: 0, labelDy: -14, anchor: "middle" },
  M7: { x: 36, y: 224, labelDx: 16, labelDy: -10, anchor: "start" }
};

// Geschlossener Pfad für die Stromfluss-Punkte (von Batterie+ im Uhrzeigersinn zu Batterie-)
const STROM_PFAD = [
  { x: 36, y: 112 },
  { x: 36, y: 46 },
  { x: 336, y: 46 },
  { x: 336, y: 224 },
  { x: 36, y: 224 },
  { x: 36, y: 164 }
];

const ANZAHL_STROMPUNKTE = 12;

/**
 * Hilfsfunktion zum Erstellen von SVG-Elementen mit Attributen.
 */
function svgEl(tag, attribute = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [schluessel, wert] of Object.entries(attribute)) {
    el.setAttribute(schluessel, String(wert));
  }
  return el;
}

/**
 * Berechnet Segmentlängen entlang des Strompfads.
 */
function berechnePfadSegmente(punkte) {
  const segmente = [];
  let gesamt = 0;
  for (let i = 0; i < punkte.length - 1; i += 1) {
    const dx = punkte[i + 1].x - punkte[i].x;
    const dy = punkte[i + 1].y - punkte[i].y;
    const laenge = Math.hypot(dx, dy);
    segmente.push({
      start: punkte[i],
      ende: punkte[i + 1],
      laenge,
      ab: gesamt
    });
    gesamt += laenge;
  }
  return { segmente, gesamt };
}

/**
 * Ermittelt die (x, y)-Position auf dem Pfad für einen normierten Wert t in [0, 1).
 */
function punktAufPfad(pfadInfo, t) {
  const ziel = ((t % 1) + 1) % 1 * pfadInfo.gesamt;
  for (const seg of pfadInfo.segmente) {
    if (ziel <= seg.ab + seg.laenge) {
      const anteil = seg.laenge > 0 ? (ziel - seg.ab) / seg.laenge : 0;
      return {
        x: seg.start.x + (seg.ende.x - seg.start.x) * anteil,
        y: seg.start.y + (seg.ende.y - seg.start.y) * anteil
      };
    }
  }
  return pfadInfo.segmente[0].start;
}

/**
 * Erstellt die interaktive Schaltplan-SVG der Bremsleuchte.
 * @param {(punktId: string) => void} onMesspunktKlick
 */
export function erstelleStromkreisSVG(onMesspunktKlick) {
  const pfadInfo = berechnePfadSegmente(STROM_PFAD);

  const svg = svgEl("svg", {
    viewBox: "0 0 380 275",
    class: "sim-stromkreis-svg",
    role: "group", // "group" statt "img": enthält antippbare Messpunkte (Claude, v0.10)
    "aria-label":
      "Interaktiver Stromkreis Bremsleuchte mit sieben antippbaren Messpunkten M1 bis M7"
  });

  // Weißer Hintergrund (auch im Dunkelmodus für eindeutige Leitungsfarben)
  svg.append(svgEl("rect", { x: 0, y: 0, width: 380, height: 275, fill: "#ffffff" }));

  // === Leitungen ===
  // Plusleitungen (rot)
  const plusLeitung = svgEl("g", {
    stroke: "#c81e1e",
    "stroke-width": 4,
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  plusLeitung.append(
    svgEl("path", { d: "M 36 112 L 36 46 L 94 46" }),
    svgEl("path", { d: "M 136 46 L 194 46" }),
    svgEl("path", { d: "M 238 46 L 336 46 L 336 112" })
  );
  svg.append(plusLeitung);

  // Masseleitungen (braun)
  const masseLeitung = svgEl("g", {
    stroke: "#78350f",
    "stroke-width": 4,
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  masseLeitung.append(
    svgEl("path", { d: "M 336 164 L 336 224 L 36 224 L 36 164" })
  );
  svg.append(masseLeitung);

  // === Stromfluss-Punkte ===
  const stromGruppe = svgEl("g", { class: "sim-strom-gruppe", "aria-hidden": "true" });
  const stromPunkte = [];
  for (let i = 0; i < ANZAHL_STROMPUNKTE; i += 1) {
    const kreis = svgEl("circle", {
      r: 3.5,
      fill: "#f59e0b",
      stroke: "#111827",
      "stroke-width": 1,
      opacity: 0
    });
    stromPunkte.push(kreis);
    stromGruppe.append(kreis);
  }
  svg.append(stromGruppe);

  // === Batterie (links) ===
  const batterie = svgEl("g", { "aria-hidden": "true" });
  batterie.append(
    svgEl("line", { x1: 20, y1: 112, x2: 52, y2: 112, stroke: "#111827", "stroke-width": 3 }),
    svgEl("line", { x1: 27, y1: 124, x2: 45, y2: 124, stroke: "#111827", "stroke-width": 5 }),
    svgEl("line", { x1: 20, y1: 140, x2: 52, y2: 140, stroke: "#111827", "stroke-width": 3 }),
    svgEl("line", { x1: 27, y1: 152, x2: 45, y2: 152, stroke: "#111827", "stroke-width": 5 }),
    svgEl("line", { x1: 36, y1: 152, x2: 36, y2: 164, stroke: "#78350f", "stroke-width": 4 })
  );

  const plusZeichen = svgEl("text", { x: 56, y: 116, fill: "#c81e1e", "font-size": 14, "font-weight": 700 });
  plusZeichen.textContent = "+";
  const minusZeichen = svgEl("text", { x: 56, y: 164, fill: "#78350f", "font-size": 16, "font-weight": 700 });
  minusZeichen.textContent = "−";
  const batLabel = svgEl("text", { x: 70, y: 142, fill: "#111827", "font-size": 11, "font-weight": 700 });
  batLabel.textContent = "Batterie";
  batterie.append(plusZeichen, minusZeichen, batLabel);
  svg.append(batterie);

  // === Sicherung 10 A ===
  const sicherungGruppe = svgEl("g", { "aria-hidden": "true" });
  const sicherungGehaeuse = svgEl("rect", {
    x: 94,
    y: 34,
    width: 42,
    height: 24,
    rx: 4,
    fill: "#f8fafc",
    stroke: "#111827",
    "stroke-width": 2
  });
  const sicherungIntakt = svgEl("line", {
    x1: 94,
    y1: 46,
    x2: 136,
    y2: 46,
    stroke: "#c81e1e",
    "stroke-width": 3
  });
  const sicherungDefekt = svgEl("g", { display: "none" });
  sicherungDefekt.append(
    svgEl("path", { d: "M 94 46 L 108 46 L 111 40", stroke: "#b91c1c", "stroke-width": 2.5, fill: "none" }),
    svgEl("path", { d: "M 119 52 L 122 46 L 136 46", stroke: "#b91c1c", "stroke-width": 2.5, fill: "none" }),
    svgEl("line", { x1: 110, y1: 39, x2: 120, y2: 53, stroke: "#b91c1c", "stroke-width": 2 })
  );
  const sicherungLabel = svgEl("text", {
    x: 115,
    y: 73,
    "text-anchor": "middle",
    fill: "#111827",
    "font-size": 10.5,
    "font-weight": 700
  });
  sicherungLabel.textContent = "10 A";
  const sicherungDefektText = svgEl("text", {
    x: 115,
    y: 25,
    "text-anchor": "middle",
    fill: "#b91c1c",
    "font-size": 10,
    "font-weight": 700,
    display: "none"
  });
  sicherungDefektText.textContent = "durchgebrannt";
  sicherungGruppe.append(
    sicherungGehaeuse,
    sicherungIntakt,
    sicherungDefekt,
    sicherungLabel,
    sicherungDefektText
  );
  svg.append(sicherungGruppe);

  // === Bremslichtschalter ===
  const schalterGruppe = svgEl("g", { "aria-hidden": "true" });
  const schalterKontakt1 = svgEl("circle", { cx: 196, cy: 46, r: 4, fill: "#111827" });
  const schalterKontakt2 = svgEl("circle", { cx: 236, cy: 46, r: 4, fill: "#111827" });
  const schalterHebel = svgEl("line", {
    x1: 196,
    y1: 46,
    x2: 234,
    y2: 28,
    stroke: "#111827",
    "stroke-width": 3.5,
    "stroke-linecap": "round"
  });
  const schalterLabel = svgEl("text", {
    x: 216,
    y: 73,
    "text-anchor": "middle",
    fill: "#111827",
    "font-size": 10.5,
    "font-weight": 700
  });
  schalterLabel.textContent = "Schalter";
  schalterGruppe.append(schalterKontakt1, schalterKontakt2, schalterHebel, schalterLabel);
  svg.append(schalterGruppe);

  // === Bremsleuchte 12 V / 21 W ===
  const lampeGruppe = svgEl("g", { "aria-hidden": "true" });
  const lampeSchein = svgEl("circle", {
    cx: 336,
    cy: 138,
    r: 36,
    fill: "#ef4444",
    opacity: 0
  });
  const lampeKreis = svgEl("circle", {
    cx: 336,
    cy: 138,
    r: 22,
    fill: "#f8fafc",
    stroke: "#111827",
    "stroke-width": 2.5
  });
  const lampeKreuz1 = svgEl("line", {
    x1: 320,
    y1: 122,
    x2: 352,
    y2: 154,
    stroke: "#111827",
    "stroke-width": 2.2
  });
  const lampeKreuz2 = svgEl("line", {
    x1: 352,
    y1: 122,
    x2: 320,
    y2: 154,
    stroke: "#111827",
    "stroke-width": 2.2
  });
  const lampeLabel1 = svgEl("text", {
    x: 304,
    y: 135,
    "text-anchor": "end",
    fill: "#111827",
    "font-size": 10.5,
    "font-weight": 700
  });
  lampeLabel1.textContent = "Bremsleuchte";
  const lampeLabel2 = svgEl("text", {
    x: 304,
    y: 149,
    "text-anchor": "end",
    fill: "#4b5563",
    "font-size": 10
  });
  lampeLabel2.textContent = "12 V / 21 W";
  lampeGruppe.append(
    lampeSchein,
    lampeKreis,
    lampeKreuz1,
    lampeKreuz2,
    lampeLabel1,
    lampeLabel2
  );
  svg.append(lampeGruppe);

  // === Karosserie-Masse Symbol bei M6 ===
  const masseSymbol = svgEl("g", { stroke: "#78350f", "stroke-width": 2.5, "aria-hidden": "true" });
  masseSymbol.append(
    svgEl("line", { x1: 174, y1: 224, x2: 174, y2: 240 }),
    svgEl("line", { x1: 158, y1: 240, x2: 190, y2: 240 }),
    svgEl("line", { x1: 163, y1: 246, x2: 185, y2: 246 }),
    svgEl("line", { x1: 168, y1: 252, x2: 180, y2: 252 })
  );
  const masseLabel = svgEl("text", {
    x: 174,
    y: 266,
    "text-anchor": "middle",
    fill: "#78350f",
    "font-size": 10.5,
    "font-weight": 700
  });
  masseLabel.textContent = "Karosserie-Masse";
  svg.append(masseSymbol, masseLabel);

  // === Antippbare Messpunkte M1–M7 (mind. 44 px Tippfläche) ===
  const punktElemente = new Map();

  for (const punkt of MESSPUNKTE) {
    const pos = PUNKT_KOORDINATEN[punkt.id];
    const gruppe = svgEl("g", {
      class: "sim-messpunkt",
      tabindex: "0",
      role: "button",
      "aria-label": `Messpunkt ${punkt.id}: ${punkt.bezeichnung}`
    });

    // Unsichtbare große Tippfläche (Durchmesser 48 in 380er ViewBox -> >= 44 px auf iPhone)
    const hitKreis = svgEl("circle", {
      cx: pos.x,
      cy: pos.y,
      r: 24,
      fill: "transparent"
    });

    // Markierungsringe für rote und schwarze Messspitze
    const ringRot = svgEl("circle", {
      cx: pos.x,
      cy: pos.y,
      r: 12,
      fill: "none",
      stroke: "#dc2626",
      "stroke-width": 3,
      display: "none"
    });
    const ringSchwarz = svgEl("circle", {
      cx: pos.x,
      cy: pos.y,
      r: 16,
      fill: "none",
      stroke: "#111827",
      "stroke-width": 3,
      "stroke-dasharray": "4 2",
      display: "none"
    });

    // Sichtbarer Messpunkt
    const kern = svgEl("circle", {
      cx: pos.x,
      cy: pos.y,
      r: 7,
      fill: "#ffffff",
      stroke: "#0d3b66",
      "stroke-width": 2.5
    });

    const beschriftung = svgEl("text", {
      x: pos.x + pos.labelDx,
      y: pos.y + pos.labelDy,
      "text-anchor": pos.anchor,
      fill: "#0d3b66",
      "font-size": 11.5,
      "font-weight": 700
    });
    beschriftung.textContent = punkt.id;

    // Kleine Spitzen-Badges (+ rot / - schwarz)
    const badgeRot = svgEl("text", {
      x: pos.x - 13,
      y: pos.y - 10,
      "text-anchor": "middle",
      fill: "#dc2626",
      "font-size": 12,
      "font-weight": 800,
      display: "none"
    });
    badgeRot.textContent = "+";

    const badgeSchwarz = svgEl("text", {
      x: pos.x + 13,
      y: pos.y - 10,
      "text-anchor": "middle",
      fill: "#111827",
      "font-size": 13,
      "font-weight": 800,
      display: "none"
    });
    badgeSchwarz.textContent = "−";

    const ausloesen = () => onMesspunktKlick(punkt.id);
    gruppe.addEventListener("click", ausloesen);
    gruppe.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        ausloesen();
      }
    });

    gruppe.append(
      hitKreis,
      ringSchwarz,
      ringRot,
      kern,
      beschriftung,
      badgeRot,
      badgeSchwarz
    );
    svg.append(gruppe);

    punktElemente.set(punkt.id, {
      ringRot,
      ringSchwarz,
      kern,
      badgeRot,
      badgeSchwarz
    });
  }

  /**
   * Aktualisiert Symbole, Lampenhelligkeit und Messspitzen-Markierungen.
   */
  function aktualisiere(ergebnis, anzeigeOptionen) {
    // Sicherung
    const durchgebrannt = Boolean(ergebnis.sicherungDurchgebrannt);
    sicherungIntakt.setAttribute("display", durchgebrannt ? "none" : "inline");
    sicherungDefekt.setAttribute("display", durchgebrannt ? "inline" : "none");
    sicherungDefektText.setAttribute("display", durchgebrannt ? "inline" : "none");
    sicherungGehaeuse.setAttribute("fill", durchgebrannt ? "#fee2e2" : "#f8fafc");

    // Schalterstellung (im Fehlersuche-Modus mechanische Pedalstellung zeigen, um defekten Schalter nicht zu verraten)
    const hebelZu = anzeigeOptionen.schalterVisuellZu;
    schalterHebel.setAttribute("x2", hebelZu ? "236" : "232");
    schalterHebel.setAttribute("y2", hebelZu ? "46" : "26");

    // Lampenhelligkeit (0–100 %)
    const anteil = Math.max(0, Math.min(1, ergebnis.helligkeit / 100));
    lampeSchein.setAttribute("opacity", (anteil * 0.55).toFixed(2));
    if (anteil > 0.02) {
      // Farbübergang von dunklem Orange (schwach) zu hellem Bremslicht-Rot/Gelb
      const gruen = Math.round(68 + anteil * 155);
      const blau = Math.round(20 + anteil * 40);
      lampeKreis.setAttribute("fill", `rgb(255, ${gruen}, ${blau})`);
    } else {
      lampeKreis.setAttribute("fill", "#f8fafc");
    }

    // Messspitzen-Markierungen
    for (const [id, teile] of punktElemente.entries()) {
      const hatRot = anzeigeOptionen.spitzeRot === id;
      const hatSchwarz = anzeigeOptionen.spitzeSchwarz === id;

      teile.ringRot.setAttribute("display", hatRot ? "inline" : "none");
      teile.ringSchwarz.setAttribute("display", hatSchwarz ? "inline" : "none");
      teile.badgeRot.setAttribute("display", hatRot ? "inline" : "none");
      teile.badgeSchwarz.setAttribute("display", hatSchwarz ? "inline" : "none");

      if (hatRot) {
        teile.kern.setAttribute("fill", "#fee2e2");
      } else if (hatSchwarz) {
        teile.kern.setAttribute("fill", "#e5e7eb");
      } else {
        teile.kern.setAttribute("fill", "#ffffff");
      }
    }
  }

  /**
   * Positioniert die Stromfluss-Punkte entlang des Pfads.
   * @param {number} phase Wert in [0, 1)
   * @param {number} strom Stromstärke in A
   */
  function aktualisiereStromPunkte(phase, strom) {
    const aktiv = strom > 0.001;
    for (let i = 0; i < stromPunkte.length; i += 1) {
      const punkt = stromPunkte[i];
      if (!aktiv) {
        punkt.setAttribute("opacity", "0");
        continue;
      }
      const pos = punktAufPfad(pfadInfo, phase + i / ANZAHL_STROMPUNKTE);
      punkt.setAttribute("cx", pos.x.toFixed(1));
      punkt.setAttribute("cy", pos.y.toFixed(1));
      punkt.setAttribute("opacity", "0.95");
    }
  }

  return {
    svg,
    aktualisiere,
    aktualisiereStromPunkte
  };
}
