// app/js/simulationen/animation/abs.js – ABS-Regelzyklus mit Druckkurve (Claude, v0.11)
import { erstelleAnimation, begrenze } from "./rahmen.js";

const BREMS_START = 0.1;
const ERSTER_ZYKLUS = 0.6; // langsam erklärt
const ZYKLUS = 0.075; // danach schnell wie im echten Auto

// Phasenanteile innerhalb eines Zyklus
const P_HALTEN = 0.35, P_ABBAU = 0.5, P_ANLAUF = 0.75;

function zustand(t) {
  const vAuto = t < BREMS_START ? 100 : 100 - 85 * ((t - BREMS_START) / (1 - BREMS_START));
  if (t < BREMS_START) return { vAuto, vRad: vAuto, druck: 0, phase: "frei", schlupf: 0 };
  let u, ersterZyklus;
  if (t < BREMS_START + ERSTER_ZYKLUS) {
    u = (t - BREMS_START) / ERSTER_ZYKLUS;
    ersterZyklus = true;
  } else {
    u = ((t - BREMS_START - ERSTER_ZYKLUS) / ZYKLUS) % 1;
    ersterZyklus = false;
  }
  const pBasis = ersterZyklus ? 0 : 45;
  const pMax = 82;
  let druck, schlupf, phase;
  if (u < P_HALTEN) {
    const f = u / P_HALTEN;
    druck = pBasis + (pMax - pBasis) * f;
    schlupf = (ersterZyklus ? 0 : 0.06) + (0.3 - (ersterZyklus ? 0 : 0.06)) * f * f;
    phase = "aufbau";
  } else if (u < P_ABBAU) {
    const f = (u - P_HALTEN) / (P_ABBAU - P_HALTEN);
    druck = pMax;
    schlupf = 0.3 + 0.07 * f;
    phase = "halten";
  } else if (u < P_ANLAUF) {
    const f = (u - P_ABBAU) / (P_ANLAUF - P_ABBAU);
    druck = pMax - (pMax - 45) * f;
    schlupf = 0.37 - 0.22 * f;
    phase = "abbau";
  } else {
    const f = (u - P_ANLAUF) / (1 - P_ANLAUF);
    druck = 45;
    schlupf = 0.15 - 0.09 * f;
    phase = "anlauf";
  }
  return { vAuto, vRad: vAuto * (1 - schlupf), druck, phase, schlupf };
}

// Drehwinkel des Rades vorab aufsummieren
const N = 1200;
const WINKEL = new Float64Array(N + 1);
for (let i = 1; i <= N; i += 1) WINKEL[i] = WINKEL[i - 1] + zustand(i / N).vRad;
const winkelBei = (t) => WINKEL[Math.round(begrenze(t) * N)] * (360 * 25) / (N * 100);

const VENTILE = {
  frei: ["offen", "zu", "aus", "Rad rollt frei – noch keine Bremsung"],
  aufbau: ["offen", "zu", "aus", "Druck aufbauen"],
  halten: ["zu", "zu", "aus", "Druck halten"],
  abbau: ["zu", "offen", "an", "Druck abbauen"],
  anlauf: ["zu", "zu", "an", "Rad läuft wieder an – Druck halten"]
};

export function starte(container) {
  const s0 = BREMS_START, z = ERSTER_ZYKLUS;
  return erstelleAnimation(container, {
    titel: "ABS-Regelung: ein Rad bei der Vollbremsung",
    viewBox: "0 0 360 400",
    dauer: 14,
    legende: [
      { farbe: "#757575", text: "Fahrzeuggeschwindigkeit" },
      { farbe: "#1e88e5", text: "Radgeschwindigkeit" },
      { farbe: "#d32f2f", text: "Bremsdruck am Rad" }
    ],
    schritte: [
      { t: 0, titel: "Vor der Bremsung", text: "Das Rad rollt frei. Radgeschwindigkeit und Fahrzeuggeschwindigkeit sind gleich – der Schlupf ist 0 %." },
      { t: s0, titel: "1. Druck aufbauen", text: "Der Fahrer tritt voll auf die Bremse. Das Einlassventil ist offen, der Druck am Rad steigt. Das Rad wird langsamer als das Auto – der Schlupf wächst." },
      { t: s0 + z * P_HALTEN, titel: "2. Druck halten", text: "Der Raddrehzahlsensor meldet: Das Rad verzögert zu stark und droht zu blockieren. Das Steuergerät schließt das Einlassventil – der Druck bleibt gleich." },
      { t: s0 + z * P_ABBAU, titel: "3. Druck abbauen", text: "Der Schlupf ist immer noch zu groß. Das Auslassventil öffnet, Bremsflüssigkeit fließt ab, und die Rückförderpumpe drückt sie zurück Richtung Hauptbremszylinder. Das Rad wird wieder schneller." },
      { t: s0 + z * P_ANLAUF, titel: "4. Rad läuft wieder an", text: "Beide Ventile sind zu, der Druck wird gehalten. Das Rad hat wieder Haftung und kann Seitenführung übertragen – das Auto bleibt lenkbar." },
      { t: s0 + z, titel: "Der Zyklus wiederholt sich", text: "Aufbauen – halten – abbauen läuft jetzt mehrmals pro Sekunde ab. Der Schlupf pendelt um etwa 10 bis 30 %, also im Bereich der besten Bremswirkung. Das Pulsieren spürt der Fahrer im Pedal." },
      { t: 0.92, titel: "Merke", text: "ABS verhindert das Blockieren, damit das Auto lenkbar bleibt. Der Bremsweg wird dabei nicht automatisch kürzer – auf Schotter oder Neuschnee kann er sogar länger sein." }
    ],
    aufbau(svg, { el, text }) {
      // ---------- Oben: Rad und Ventilzustand ----------
      const rad = el("g", {}, svg);
      el("circle", { cx: 0, cy: 0, r: 44, fill: "#37474f" }, rad);
      el("circle", { cx: 0, cy: 0, r: 30, fill: "#cfd8dc", stroke: "#90a4ae", "stroke-width": 2 }, rad);
      for (const w of [0, 120, 240]) el("rect", { x: -3, y: -29, width: 6, height: 24, fill: "#78909c", transform: `rotate(${w})` }, rad);
      el("circle", { cx: 0, cy: 0, r: 6, fill: "#546e7a" }, rad);
      el("circle", { cx: 0, cy: -38, r: 4, fill: "#fbc02d" }, rad);
      el("path", { d: "M6 94 L134 94", stroke: "#8d6e63", "stroke-width": 4 }, svg);
      const blockiert = text(70, 112, "", { "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "#d32f2f" }, svg);

      const werte = {};
      const zeile = (y, label, key) => {
        text(150, y, label, { "font-size": 11, fill: "#455a64" }, svg);
        werte[key] = text(352, y, "", { "font-size": 11.5, "font-weight": 700, "text-anchor": "end" }, svg);
      };
      zeile(22, "Auto", "auto");
      zeile(38, "Rad", "rad");
      zeile(54, "Schlupf", "schlupf");
      el("line", { x1: 150, y1: 62, x2: 352, y2: 62, stroke: "#cfd8dc" }, svg);
      zeile(78, "Einlassventil", "ev");
      zeile(94, "Auslassventil", "av");
      zeile(110, "Rückförderpumpe", "pumpe");
      const phaseBox = el("rect", { x: 8, y: 126, width: 344, height: 26, rx: 6, fill: "#e3f2fd" }, svg);
      const phaseText = text(180, 144, "", { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#0d47a1" }, svg);

      // ---------- Unten: Diagramm ----------
      const X0 = 40, X1 = 330, Y0 = 370, Y1 = 180;
      const px = (t) => X0 + (X1 - X0) * t;
      const py = (v) => Y0 - (Y0 - Y1) * (v / 100);
      for (const v of [0, 50, 100]) {
        el("line", { x1: X0, y1: py(v), x2: X1, y2: py(v), stroke: "#eceff1" }, svg);
        text(X0 - 4, py(v) + 4, String(v), { "text-anchor": "end", "font-size": 9, fill: "#78909c" }, svg);
      }
      text(X0 - 4, Y1 - 8, "km/h · %", { "text-anchor": "start", "font-size": 9, fill: "#78909c" }, svg);
      text(X1, Y0 + 16, "Zeit →", { "text-anchor": "end", "font-size": 9, fill: "#78909c" }, svg);
      el("line", { x1: X0, y1: Y0, x2: X1, y2: Y0, stroke: "#90a4ae" }, svg);
      el("line", { x1: X0, y1: Y0, x2: X0, y2: Y1, stroke: "#90a4ae" }, svg);

      const pfad = (fn) => {
        let d = "";
        for (let i = 0; i <= 600; i += 1) {
          const t = i / 600;
          d += `${i ? "L" : "M"}${px(t).toFixed(1)} ${py(fn(zustand(t))).toFixed(1)}`;
        }
        return d;
      };
      const kurven = [
        [(z) => z.vAuto, "#757575", "5 3"],
        [(z) => z.vRad, "#1e88e5", null],
        [(z) => z.druck, "#d32f2f", null]
      ];
      const clipId = `abs-clip-${Math.random().toString(36).slice(2, 8)}`;
      const defs = el("defs", {}, svg);
      const clip = el("clipPath", { id: clipId }, defs);
      const clipRect = el("rect", { x: 0, y: 0, width: X0, height: 400 }, clip);
      for (const [fn, farbe, strich] of kurven) {
        const d = pfad(fn);
        el("path", { d, fill: "none", stroke: farbe, "stroke-width": 1.2, opacity: 0.18 }, svg);
        const attr = { d, fill: "none", stroke: farbe, "stroke-width": 2.4, "clip-path": `url(#${clipId})`, "stroke-linejoin": "round" };
        if (strich) attr["stroke-dasharray"] = strich;
        el("path", attr, svg);
      }
      const cursor = el("line", { y1: Y1, y2: Y0, stroke: "#263238", "stroke-width": 1.2 }, svg);

      return function zeichne(t) {
        const z = zustand(t);
        rad.setAttribute("transform", `translate(70 50) rotate(${(winkelBei(t) % 360).toFixed(1)})`);
        werte.auto.textContent = `${Math.round(z.vAuto)} km/h`;
        werte.rad.textContent = `${Math.round(z.vRad)} km/h`;
        const sp = Math.round(z.schlupf * 100);
        werte.schlupf.textContent = `${sp} %`;
        werte.schlupf.setAttribute("fill", sp > 30 ? "#d32f2f" : sp >= 10 ? "#2e7d32" : "#263238");
        const [ev, av, pumpe, titel] = VENTILE[z.phase];
        werte.ev.textContent = ev;
        werte.av.textContent = av;
        werte.pumpe.textContent = pumpe;
        werte.ev.setAttribute("fill", ev === "offen" ? "#2e7d32" : "#d32f2f");
        werte.av.setAttribute("fill", av === "offen" ? "#2e7d32" : "#d32f2f");
        werte.pumpe.setAttribute("fill", pumpe === "an" ? "#2e7d32" : "#78909c");
        phaseText.textContent = titel;
        const farbe = { frei: "#eceff1", aufbau: "#ffebee", halten: "#fff8e1", abbau: "#e3f2fd", anlauf: "#e8f5e9" }[z.phase];
        phaseBox.setAttribute("fill", farbe);
        blockiert.textContent = sp > 30 ? "Rad droht zu blockieren!" : "";
        clipRect.setAttribute("width", px(t).toFixed(1));
        cursor.setAttribute("x1", px(t).toFixed(1));
        cursor.setAttribute("x2", px(t).toFixed(1));
      };
    }
  });
}
