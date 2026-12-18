// app/js/simulationen/animation/bremshydraulik.js – Pascal in der Bremsanlage (Claude, v0.11)
import { erstelleAnimation, begrenze, glatt, zwischen } from "./rahmen.js";

// Werte (vereinfacht: ein Hauptbremszylinder-Kolben, ein Bremssattelkolben)
const F1 = 1000; // N am HBZ-Kolben (Fußkraft × Pedalhebel × Verstärker)
const D1 = 20, D2 = 48; // mm
const A1 = Math.PI * (D1 / 20) ** 2; // cm²
const A2 = Math.PI * (D2 / 20) ** 2; // cm²
const P_MAX = F1 / A1 / 10; // bar (1 bar = 10 N/cm²)
const WEG1 = 20; // mm Kolbenweg HBZ

function zustand(t) {
  // s = Pedalweg (1 = normaler Weg), luft = Anteil Luftphase
  let s = 0, luft = false;
  if (t < 0.08) s = 0;
  else if (t < 0.3) s = glatt((t - 0.08) / 0.22);
  else if (t < 0.55) s = 1;
  else if (t < 0.62) s = 1 - glatt((t - 0.55) / 0.07);
  else if (t < 0.84) { s = 1.8 * glatt(begrenze((t - 0.64) / 0.18)); luft = true; }
  else if (t < 0.92) { s = 1.8 * (1 - glatt((t - 0.84) / 0.08)); luft = true; }
  let p, kompression = 0;
  if (!luft) p = P_MAX * s;
  else {
    kompression = Math.min(s, 1.3) / 1.3; // Luftblasen werden zusammengedrückt
    p = s > 1.3 ? (P_MAX * 0.35 * (s - 1.3)) / 0.5 : 0;
  }
  const fluss = luft ? Math.max(0, s - 1.3) * 0.6 : s; // was wirklich am Sattel ankommt
  return { s, p, luft, kompression, fluss };
}

const zahl = (x, n = 1) => x.toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });

export function starte(container) {
  return erstelleAnimation(container, {
    titel: "Bremshydraulik: Druck überall gleich",
    viewBox: "0 0 360 390",
    dauer: 18,
    legende: [
      { farbe: "#1e88e5", text: "Bremsflüssigkeit" },
      { farbe: "#ffffff", text: "Luftblasen (Fehlerfall)" }
    ],
    schritte: [
      { t: 0, titel: "Ruhestellung", text: "Die ganze Anlage ist mit Bremsflüssigkeit gefüllt. Flüssigkeit lässt sich praktisch nicht zusammendrücken – das ist die Grundlage jeder hydraulischen Bremse." },
      { t: 0.08, titel: "Pedal treten", text: "Pedalhebel und Bremskraftverstärker drücken mit 1000 N auf den kleinen Kolben im Hauptbremszylinder (Ø 20 mm, Fläche 3,14 cm²)." },
      { t: 0.3, titel: "Der Druck ist überall gleich", text: "{{p = F / A = 1000 N / 3,14 cm² ≈ 318 N/cm²}} ≈ 32 bar. Dieser Druck wirkt in jeder Leitung und an jedem Kolben gleich stark (Gesetz von Pascal)." },
      { t: 0.42, titel: "Großer Kolben – große Kraft", text: "Der Bremssattelkolben ist größer (Ø 48 mm, 18,1 cm²): {{F_2 = p · A_2 = 318 N/cm² · 18,1 cm² ≈ 5,8 kN}}. Dafür bewegt er sich nur ein kleines Stück: {{s_2 = 20 mm · 3,14 cm² / 18,1 cm² ≈ 3,5 mm}}." },
      { t: 0.62, titel: "Fehler: Luft im System", text: "Luft lässt sich zusammendrücken. Beim Treten werden zuerst die Blasen gequetscht – das Pedal geht weit durch und fühlt sich schwammig an, am Sattel kommt kaum Druck an." },
      { t: 0.92, titel: "Merke", text: "Gleicher Druck überall, Kraft wächst mit der Kolbenfläche. Luft im System ist lebensgefährlich – nach jedem Öffnen der Anlage nach Herstellervorgabe entlüften." }
    ],
    aufbau(svg, { el, text }) {
      // ---------- Pedal ----------
      el("circle", { cx: 24, cy: 24, r: 4, fill: "#546e7a" }, svg);
      const pedal = el("g", {}, svg);
      el("rect", { x: -3, y: 0, width: 6, height: 104, rx: 2, fill: "#78909c" }, pedal);
      el("rect", { x: -14, y: 100, width: 28, height: 10, rx: 3, fill: "#37474f" }, pedal);
      const stange = el("line", { stroke: "#546e7a", "stroke-width": 4 }, svg);
      const fussPfeil = el("path", { d: "M-34 120 L-12 108", stroke: "#d32f2f", "stroke-width": 3 }, svg);
      fussPfeil.setAttribute("opacity", 0);
      text(6, 160, "Pedal", { "font-size": 9.5, fill: "#455a64" }, svg);

      // ---------- Hauptbremszylinder ----------
      el("rect", { x: 118, y: 36, width: 40, height: 18, rx: 3, fill: "#e3f2fd", stroke: "#78909c" }, svg);
      el("rect", { x: 134, y: 54, width: 8, height: 12, fill: "#90caf9" }, svg);
      text(138, 30, "Behälter", { "font-size": 9, "text-anchor": "middle", fill: "#455a64" }, svg);
      el("rect", { x: 90, y: 66, width: 120, height: 30, rx: 3, fill: "#eceff1", stroke: "#546e7a", "stroke-width": 2 }, svg);
      const fluidHBZ = el("rect", { y: 69, height: 24, fill: "#90caf9" }, svg);
      const kolben1 = el("rect", { y: 68, width: 12, height: 26, rx: 2, fill: "#78909c", stroke: "#37474f" }, svg);
      text(150, 112, "Hauptbremszylinder Ø 20 mm", { "font-size": 9.5, "text-anchor": "middle", "font-weight": 700, fill: "#455a64" }, svg);

      // ---------- Leitung ----------
      const PFAD = [[210, 81], [338, 81], [338, 300], [322, 300]];
      el("polyline", { points: PFAD.map((q) => q.join(",")).join(" "), fill: "none", stroke: "#90caf9", "stroke-width": 8, "stroke-linejoin": "round" }, svg);
      const laengen = [0];
      for (let i = 1; i < PFAD.length; i += 1) laengen.push(laengen[i - 1] + Math.hypot(PFAD[i][0] - PFAD[i - 1][0], PFAD[i][1] - PFAD[i - 1][1]));
      const L = laengen[laengen.length - 1];
      const punkt = (d) => {
        d = ((d % L) + L) % L;
        for (let i = 1; i < PFAD.length; i += 1) if (d <= laengen[i]) {
          const f = (d - laengen[i - 1]) / (laengen[i] - laengen[i - 1]);
          return [zwischen(PFAD[i - 1][0], PFAD[i][0], f), zwischen(PFAD[i - 1][1], PFAD[i][1], f)];
        }
        return PFAD[PFAD.length - 1];
      };
      const teilchen = [];
      for (let k = 0; k < 14; k += 1) teilchen.push(el("circle", { r: 2.2, fill: "#1565c0" }, svg));
      const blasen = [];
      for (const d of [40, 110, 190]) {
        const [x, y] = punkt(d);
        blasen.push(el("circle", { cx: x, cy: y, r: 5, fill: "#ffffff", stroke: "#78909c", "stroke-width": 1.2 }, svg));
      }

      // Manometer
      el("line", { x1: 268, y1: 81, x2: 268, y2: 62, stroke: "#90caf9", "stroke-width": 5 }, svg);
      el("circle", { cx: 268, cy: 40, r: 24, fill: "#fff", stroke: "#546e7a", "stroke-width": 2 }, svg);
      for (let b = 0; b <= 40; b += 10) {
        const w = (-210 + (b / 40) * 240) * Math.PI / 180;
        el("line", { x1: 268 + 18 * Math.cos(w), y1: 40 + 18 * Math.sin(w), x2: 268 + 22 * Math.cos(w), y2: 40 + 22 * Math.sin(w), stroke: "#546e7a" }, svg);
      }
      const nadel = el("line", { x1: 268, y1: 40, stroke: "#d32f2f", "stroke-width": 2.5, "stroke-linecap": "round" }, svg);
      const druckText = text(268, 56, "", { "font-size": 8.5, "text-anchor": "middle", "font-weight": 700, fill: "#263238" }, svg);
      text(300, 22, "Druck", { "font-size": 9, fill: "#455a64" }, svg);

      // ---------- Bremssattel ----------
      el("rect", { x: 196, y: 226, width: 12, height: 150, rx: 3, fill: "#9e9e9e", stroke: "#616161" }, svg);
      text(196, 220, "Bremsscheibe", { "font-size": 9, "text-anchor": "start", fill: "#455a64" }, svg);
      el("rect", { x: 222, y: 262, width: 100, height: 76, rx: 4, fill: "#eceff1", stroke: "#546e7a", "stroke-width": 2 }, svg);
      const fluidSattel = el("rect", { y: 266, height: 68, fill: "#90caf9" }, svg);
      const kolben2 = el("g", {}, svg);
      el("rect", { x: 0, y: 265, width: 22, height: 70, rx: 2, fill: "#78909c", stroke: "#37474f" }, kolben2);
      el("rect", { x: -10, y: 268, width: 8, height: 64, rx: 2, fill: "#8d6e63" }, kolben2);
      text(272, 354, "Bremssattelkolben Ø 48 mm", { "font-size": 9.5, "text-anchor": "middle", "font-weight": 700, fill: "#455a64" }, svg);

      // ---------- Rechnung ----------
      el("rect", { x: 8, y: 186, width: 176, height: 140, rx: 8, fill: "#f5f7fa", stroke: "#cfd8dc" }, svg);
      const zeilen = [];
      for (let i = 0; i < 6; i += 1) zeilen.push(text(16, 208 + i * 21, "", { "font-size": 9.8, fill: "#263238" }, svg));
      const warnung = text(96, 344, "", { "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", fill: "#c62828" }, svg);

      return function zeichne(t) {
        const z = zustand(t);
        pedal.setAttribute("transform", `translate(24 24) rotate(${(-z.s * 14).toFixed(1)})`);
        const fuss = z.s > 0.02;
        const ang = (-z.s * 14) * Math.PI / 180;
        const px = 24 + 70 * Math.sin(-ang), py = 24 + 70 * Math.cos(ang);
        const k1x = 96 + z.s * 22; // HBZ-Kolben (s = 1,8 → weit durchgetreten)
        stange.setAttribute("x1", px.toFixed(1));
        stange.setAttribute("y1", py.toFixed(1));
        stange.setAttribute("x2", k1x.toFixed(1));
        stange.setAttribute("y2", 81);
        fussPfeil.setAttribute("opacity", fuss ? 1 : 0);
        fussPfeil.setAttribute("transform", `translate(${(24 + 112 * Math.sin(-ang)).toFixed(1)} ${(24 + 112 * Math.cos(ang) - 112).toFixed(1)})`);
        kolben1.setAttribute("x", k1x.toFixed(1));
        fluidHBZ.setAttribute("x", (k1x + 12).toFixed(1));
        fluidHBZ.setAttribute("width", Math.max(0, 207 - k1x - 12).toFixed(1));

        const versatz = z.fluss * 26;
        teilchen.forEach((c, k) => {
          const [x, y] = punkt(k * (L / 14) + versatz);
          c.setAttribute("cx", x.toFixed(1));
          c.setAttribute("cy", y.toFixed(1));
        });
        blasen.forEach((b) => {
          b.setAttribute("opacity", z.luft || (t > 0.6 && t < 0.92) ? 1 : 0);
          b.setAttribute("r", (5 * (1 - 0.65 * z.kompression)).toFixed(1));
        });

        const w = (-210 + Math.min(z.p, 40) / 40 * 240) * Math.PI / 180;
        nadel.setAttribute("x2", (268 + 16 * Math.cos(w)).toFixed(1));
        nadel.setAttribute("y2", (40 + 16 * Math.sin(w)).toFixed(1));
        druckText.textContent = `${zahl(z.p, 0)} bar`;

        const k2x = 222 - 6 * (z.p / P_MAX);
        kolben2.setAttribute("transform", `translate(${k2x.toFixed(1)} 0)`);
        fluidSattel.setAttribute("x", (k2x + 22).toFixed(1));
        fluidSattel.setAttribute("width", Math.max(0, 318 - k2x - 22).toFixed(1));

        const pNcm = z.p * 10;
        const f1 = z.luft ? (z.s > 0.02 ? F1 : 0) : F1 * z.s;
        zeilen[0].textContent = `Kraft am HBZ-Kolben: ${zahl(f1, 0)} N`;
        zeilen[1].textContent = `Fläche A₁ = ${zahl(A1, 2)} cm²`;
        zeilen[2].textContent = `Druck p = ${zahl(pNcm, 0)} N/cm² = ${zahl(z.p, 1)} bar`;
        zeilen[3].textContent = `Fläche A₂ = ${zahl(A2, 1)} cm²`;
        zeilen[4].textContent = `Spannkraft F₂ = ${zahl((pNcm * A2) / 1000, 1)} kN`;
        const weg2 = z.luft ? 0 : (WEG1 * z.s * A1) / A2;
        zeilen[5].textContent = `Weg: HBZ ${zahl(WEG1 * z.s, 0)} mm → Sattel ${zahl(weg2, 1)} mm`;
        zeilen[2].setAttribute("font-weight", 700);
        zeilen[4].setAttribute("font-weight", 700);
        warnung.textContent = z.luft && z.s > 0.3 ? "Pedal schwammig, kaum Druck!" : "";
      };
    }
  });
}
