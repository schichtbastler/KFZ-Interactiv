// app/js/simulationen/messschieber-svg.js

const SVG_NS = "http://www.w3.org/2000/svg";

export const MAX_MM = 150;
export const HAUPT_BREITE = 380;
export const HAUPT_HOEHE = 150;
export const HAUPT_PX_PRO_MM = 6;
export const HAUPT_RAND_LINKS = 28;
export const SICHTBARE_MM = (HAUPT_BREITE - HAUPT_RAND_LINKS - 14) / HAUPT_PX_PRO_MM;
export const MAX_ANSICHT_START_MM = Math.max(0, MAX_MM + 12 - SICHTBARE_MM);

const LUPE_BREITE = 380;
const LUPE_HOEHE = 124;
const LUPE_PX_PRO_MM = 28;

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
 * Berechnet aus einem Wert in Zehntelmillimetern (0..1500)
 * die ganzen Millimeter und den deckungsgleichen Nonius-Strich (0..9).
 * @param {number} zehntel
 */
export function zerlegeMesswert(zehntel) {
  const begrenzt = Math.max(0, Math.min(MAX_MM * 10, Math.round(zehntel)));
  const ganzeMm = Math.floor(begrenzt / 10);
  const noniusStrich = begrenzt % 10;
  return {
    zehntel: begrenzt,
    wertMm: begrenzt / 10,
    ganzeMm,
    noniusStrich,
    hauptStrichDeckung: ganzeMm + noniusStrich
  };
}

/**
 * Erstellt die beiden SVGs für den Messschieber:
 * 1. Hauptansicht (0–150 mm, verschiebbarer Ausschnitt, greifbarer Schieber)
 * 2. Vergrößerte Lupen-Ansicht des Nonius-Bereichs (10 Teilstriche auf 9 mm)
 */
export function erstelleMessschieberSVGs() {
  // === 1. Hauptansicht ===
  const hauptSvg = svgEl("svg", {
    viewBox: `0 0 ${HAUPT_BREITE} ${HAUPT_HOEHE}`,
    class: "messschieber-svg messschieber-haupt-svg",
    role: "img",
    "aria-label": "Messschieber mit Hauptskala von 0 bis 150 Millimetern und verschiebbarem Nonius"
  });

  // Hintergrund
  hauptSvg.append(
    svgEl("rect", {
      x: 0,
      y: 0,
      width: HAUPT_BREITE,
      height: HAUPT_HOEHE,
      fill: "#f8fafc"
    })
  );

  // Welt-Gruppe (wird per translateX für den sichtbaren Ausschnitt verschoben)
  const weltGruppe = svgEl("g");

  // Fester Messschnabel links (bei 0 mm)
  const festerSchnabel = svgEl("path", {
    d: "M -24 24 L 0 24 L 0 132 L -14 132 L -24 96 Z",
    fill: "#cbd5e1",
    stroke: "#334155",
    "stroke-width": 1.6
  });

  // Messschiene (0..162 mm)
  const schieneBreite = (MAX_MM + 16) * HAUPT_PX_PRO_MM;
  const schiene = svgEl("rect", {
    x: 0,
    y: 24,
    width: schieneBreite,
    height: 44,
    fill: "#e2e8f0",
    stroke: "#334155",
    "stroke-width": 1.6
  });

  // Hauptskala-Striche (0..150 mm)
  const skalaGruppe = svgEl("g", { stroke: "#0f172a" });
  for (let mm = 0; mm <= MAX_MM; mm += 1) {
    const x = mm * HAUPT_PX_PRO_MM;
    const istZehn = mm % 10 === 0;
    const istFuenf = mm % 5 === 0;
    const laenge = istZehn ? 18 : istFuenf ? 13 : 8;

    skalaGruppe.append(
      svgEl("line", {
        x1: x,
        y1: 68,
        x2: x,
        y2: 68 - laenge,
        "stroke-width": istZehn ? 1.5 : 1
      })
    );

    if (istZehn) {
      const zahl = svgEl("text", {
        x,
        y: 44,
        "text-anchor": "middle",
        fill: "#0f172a",
        "font-size": 10,
        "font-weight": 700
      });
      zahl.textContent = String(mm);
      skalaGruppe.append(zahl);
    }
  }

  // Messobjekt-Spalt (visualisiert das gemessene Maß zwischen den Messschnäbeln)
  const spaltBalken = svgEl("rect", {
    x: 0,
    y: 96,
    width: 0,
    height: 22,
    rx: 2,
    fill: "#fbbf24",
    "fill-opacity": 0.45,
    stroke: "#b45309",
    "stroke-width": 1.2
  });

  // Beweglicher Schieber mit Nonius-Fenster
  const schieberGruppe = svgEl("g", {
    class: "messschieber-schieber",
    "data-griff": "schieber"
  });

  // Unsichtbare große Greiffläche für den Finger (mind. 44 px)
  const griffFlaeche = svgEl("rect", {
    x: -10,
    y: 66,
    width: 96,
    height: 78,
    fill: "transparent"
  });

  // Beweglicher Messschnabel + Schieberkörper
  const schieberKoerper = svgEl("path", {
    d: "M 0 68 L 76 68 L 76 102 L 16 102 L 14 132 L 0 132 Z",
    fill: "#94a3b8",
    stroke: "#1e293b",
    "stroke-width": 1.6
  });

  // Oberer Führungsrahmen des Schiebers
  const oberRahmen = svgEl("rect", {
    x: -2,
    y: 16,
    width: 78,
    height: 9,
    rx: 2,
    fill: "#94a3b8",
    stroke: "#1e293b",
    "stroke-width": 1.4
  });

  // Nonius-Skala auf dem Schieber (10 Teilstriche auf 9 mm -> Abstand 0,9 mm)
  const noniusFenster = svgEl("rect", {
    x: -1,
    y: 68,
    width: 66,
    height: 28,
    fill: "#f1f5f9",
    stroke: "#334155",
    "stroke-width": 1
  });

  const noniusHauptStriche = svgEl("g", { stroke: "#0f172a" });
  for (let k = 0; k <= 10; k += 1) {
    const x = k * 0.9 * HAUPT_PX_PRO_MM;
    const lang = k === 0 || k === 5 || k === 10;
    noniusHauptStriche.append(
      svgEl("line", {
        x1: x,
        y1: 68,
        x2: x,
        y2: 68 + (lang ? 14 : 9),
        "stroke-width": k === 0 ? 1.8 : 1.1,
        stroke: k === 0 ? "#0d3b66" : "#0f172a"
      })
    );
    if (k === 0 || k === 5 || k === 10) {
      const label = svgEl("text", {
        x,
        y: 92,
        "text-anchor": "middle",
        fill: k === 0 ? "#0d3b66" : "#0f172a",
        "font-size": 8.5,
        "font-weight": 700
      });
      label.textContent = String(k);
      noniusHauptStriche.append(label);
    }
  }

  // Daumenrad-Griffmarkierung
  const griffRillen = svgEl("g", { stroke: "#334155", "stroke-width": 1.4 });
  for (let r = 0; r < 3; r += 1) {
    griffRillen.append(
      svgEl("line", {
        x1: 30 + r * 7,
        y1: 108,
        x2: 30 + r * 7,
        y2: 124
      })
    );
  }

  schieberGruppe.append(
    griffFlaeche,
    oberRahmen,
    schieberKoerper,
    noniusFenster,
    noniusHauptStriche,
    griffRillen
  );

  weltGruppe.append(festerSchnabel, schiene, skalaGruppe, spaltBalken, schieberGruppe);
  hauptSvg.append(weltGruppe);

  // === 2. Lupen-Ansicht ===
  const lupeSvg = svgEl("svg", {
    viewBox: `0 0 ${LUPE_BREITE} ${LUPE_HOEHE}`,
    class: "messschieber-svg messschieber-lupe-svg",
    role: "img",
    "aria-label": "Vergrößerte Lupen-Ansicht von Hauptskala und 1/10-Millimeter-Nonius"
  });

  // Hintergrund-Bänder für Hauptskala (oben) und Nonius (unten)
  lupeSvg.append(
    svgEl("rect", { x: 0, y: 0, width: LUPE_BREITE, height: 60, fill: "#ffffff" }),
    svgEl("rect", { x: 0, y: 60, width: LUPE_BREITE, height: 64, fill: "#eef2f6" }),
    svgEl("line", {
      x1: 0,
      y1: 60,
      x2: LUPE_BREITE,
      y2: 60,
      stroke: "#0f172a",
      "stroke-width": 1.6
    })
  );

  const lupeInhalt = svgEl("g");
  lupeSvg.append(lupeInhalt);

  /**
   * Aktualisiert Hauptansicht und Lupen-Ansicht.
   * @param {number} zehntel Wert in 0,1-mm-Schritten (0..1500)
   * @param {number} ansichtStartMm Linker Rand des sichtbaren Ausschnitts in mm
   * @param {boolean} zeigeHilfe Hervorhebung im Lernmodus aktivieren
   */
  function aktualisiere(zehntel, ansichtStartMm, zeigeHilfe) {
    const info = zerlegeMesswert(zehntel);

    // Hauptansicht verschieben
    const offsetX = HAUPT_RAND_LINKS - ansichtStartMm * HAUPT_PX_PRO_MM;
    weltGruppe.setAttribute("transform", `translate(${offsetX.toFixed(2)}, 0)`);

    const schieberX = info.wertMm * HAUPT_PX_PRO_MM;
    schieberGruppe.setAttribute("transform", `translate(${schieberX.toFixed(2)}, 0)`);
    spaltBalken.setAttribute("width", Math.max(0, schieberX).toFixed(2));

    // Lupen-Ansicht neu aufbauen (zeigt ca. 13,5 mm um den Nonius)
    lupeInhalt.replaceChildren();

    const lupeStartMm = info.wertMm - 1.8;
    const mmZuX = (mm) => (mm - lupeStartMm) * LUPE_PX_PRO_MM;

    const minMm = Math.max(0, Math.floor(lupeStartMm) - 1);
    const maxMm = Math.min(MAX_MM, Math.ceil(lupeStartMm + LUPE_BREITE / LUPE_PX_PRO_MM) + 1);

    // Hauptskala in der Lupe (oben, Striche enden bei y = 60)
    for (let mm = minMm; mm <= maxMm; mm += 1) {
      const x = mmZuX(mm);
      if (x < -10 || x > LUPE_BREITE + 10) {
        continue;
      }

      const istZehn = mm % 10 === 0;
      const istFuenf = mm % 5 === 0;
      const laenge = istZehn ? 28 : istFuenf ? 22 : 16;

      const istDeckung = zeigeHilfe && mm === info.hauptStrichDeckung;
      const istGanzeMm = zeigeHilfe && mm === info.ganzeMm && info.noniusStrich !== 0;

      const farbe = istDeckung
        ? "#15803d"
        : istGanzeMm
          ? "#0d3b66"
          : "#0f172a";

      lupeInhalt.append(
        svgEl("line", {
          x1: x.toFixed(2),
          y1: 60,
          x2: x.toFixed(2),
          y2: 60 - laenge,
          stroke: farbe,
          "stroke-width": istDeckung ? 3.2 : istZehn ? 2 : 1.4
        })
      );

      if (istZehn || istFuenf || istGanzeMm) {
        const label = svgEl("text", {
          x: x.toFixed(2),
          y: istZehn ? 22 : 26,
          "text-anchor": "middle",
          fill: farbe,
          "font-size": istZehn ? 13 : 10.5,
          "font-weight": 700
        });
        label.textContent = String(mm);
        lupeInhalt.append(label);
      }
    }

    // Beschriftung links oben / links unten
    const hauptHint = svgEl("text", {
      x: 8,
      y: 11,
      fill: "#475569",
      "font-size": 9.5,
      "font-weight": 700,
      // weißer Rand: bleibt lesbar, wenn eine Skalenzahl darunter liegt (Claude, v0.10.1)
      stroke: "#ffffff",
      "stroke-width": 3,
      "paint-order": "stroke"
    });
    hauptHint.textContent = "Hauptskala (mm)";
    lupeInhalt.append(hauptHint);

    const noniusHint = svgEl("text", {
      x: 8,
      y: 116,
      fill: "#475569",
      "font-size": 10,
      "font-weight": 700
    });
    noniusHint.textContent = "Nonius (1/10 mm)";
    lupeInhalt.append(noniusHint);

    // Nonius-Striche (k = 0..10, Position = wertMm + k * 0,9 mm)
    for (let k = 0; k <= 10; k += 1) {
      const mmPos = info.wertMm + k * 0.9;
      const x = mmZuX(mmPos);
      const istLang = k === 0 || k === 5 || k === 10;
      const istDeckung = zeigeHilfe && k === info.noniusStrich;
      const istNull = zeigeHilfe && k === 0;

      const farbe = istDeckung
        ? "#15803d"
        : istNull
          ? "#0d3b66"
          : "#0f172a";

      lupeInhalt.append(
        svgEl("line", {
          x1: x.toFixed(2),
          y1: 60,
          x2: x.toFixed(2),
          y2: 60 + (istLang ? 24 : 17),
          stroke: farbe,
          "stroke-width": istDeckung ? 3.2 : istNull ? 2.4 : 1.5
        })
      );

      const ziffer = svgEl("text", {
        x: x.toFixed(2),
        y: 99,
        "text-anchor": "middle",
        fill: farbe,
        "font-size": istDeckung || istNull ? 13 : 11.5,
        "font-weight": 700
      });
      ziffer.textContent = String(k);
      lupeInhalt.append(ziffer);

      // Markierungspfeil am deckungsgleichen Strich im Lernmodus
      if (istDeckung) {
        lupeInhalt.append(
          svgEl("rect", {
            x: (x - 8).toFixed(2),
            y: 44,
            width: 16,
            height: 32,
            rx: 4,
            fill: "#15803d",
            "fill-opacity": 0.16,
            stroke: "#15803d",
            "stroke-width": 1.5
          })
        );
      }
    }
  }

  return {
    hauptSvg,
    lupeSvg,
    schieberGruppe,
    aktualisiere
  };
}
