// app/js/simulationen/animation/differenzial.js – Ausgleichsgetriebe (Claude, v0.11)
import { erstelleAnimation, begrenze, glatt, zwischen } from "./rahmen.js";

// Drehzahlen relativ zum Ausgleichskorb (1 = 100 %)
const PHASEN = [
  // [t, links, rechts]
  [0, 1, 1], [0.25, 1, 1], [0.32, 0.8, 1.2], [0.6, 0.8, 1.2], [0.66, 1, 1],
  [0.7, 1, 1], [0.76, 0, 2], [1, 0, 2]
];

function drehzahlen(t) {
  for (let i = 1; i < PHASEN.length; i += 1) {
    if (t <= PHASEN[i][0]) {
      const [t0, l0, r0] = PHASEN[i - 1];
      const [t1, l1, r1] = PHASEN[i];
      const f = glatt(begrenze((t - t0) / (t1 - t0 || 1)));
      const l = zwischen(l0, l1, f), r = zwischen(r0, r1, f);
      return { l, r, k: (l + r) / 2, p: (r - l) / 2 };
    }
  }
  return { l: 0, r: 2, k: 1, p: 1 };
}

// Wege (Drehwinkel) vorab aufsummieren
const N = 1000;
const WEG = { l: new Float64Array(N + 1), r: new Float64Array(N + 1), k: new Float64Array(N + 1), p: new Float64Array(N + 1) };
for (let i = 1; i <= N; i += 1) {
  const d = drehzahlen(i / N);
  for (const s of ["l", "r", "k", "p"]) WEG[s][i] = WEG[s][i - 1] + d[s] / N;
}
const wegBei = (s, t) => WEG[s][Math.round(begrenze(t) * N)];

const LAGE = (t) => (t < 0.28 ? "gerade" : t < 0.63 ? "kurve" : t < 0.72 ? "gerade" : "eis");

export function starte(container) {
  return erstelleAnimation(container, {
    titel: "Differenzial: Geradeaus, Kurve, Glatteis",
    viewBox: "0 0 360 410",
    dauer: 18,
    legende: [
      { farbe: "#1e88e5", text: "Rad links" },
      { farbe: "#43a047", text: "Ausgleichskorb mit Tellerrad" },
      { farbe: "#ef6c00", text: "Rad rechts" },
      { farbe: "#8e24aa", text: "Ausgleichskegelräder" }
    ],
    schritte: [
      { t: 0, titel: "Geradeausfahrt", text: "Beide Räder drehen gleich schnell. Der Ausgleichskorb dreht sich mit dem Tellerrad, und die Ausgleichskegelräder laufen nur mit – um sich selbst drehen sie nicht. Alles läuft wie ein Block." },
      { t: 0.27, titel: "Linkskurve", text: "In der Kurve muss das äußere Rad (rechts) einen längeren Weg fahren als das innere. Ohne Differenzial müsste ein Reifen rutschen – die Reifen würden radieren." },
      { t: 0.42, titel: "Ausgleichskegelräder drehen sich", text: "Jetzt drehen sich die Ausgleichskegelräder um ihren Bolzen. Das innere Rad wird langsamer, das äußere um genau so viel schneller. Der Korb dreht weiter mit 100 % – das ist immer der Mittelwert beider Räder." },
      { t: 0.7, titel: "Ein Rad auf Glatteis", text: "Das rechte Rad steht auf Eis und findet keinen Halt. Das linke Rad steht still, das rechte dreht doppelt so schnell wie der Korb. Das Auto bewegt sich nicht vom Fleck." },
      { t: 0.84, titel: "Warum? Gleiches Moment an beiden Seiten", text: "Das Differenzial verteilt das Drehmoment immer gleich auf beide Seiten. Kann das Eis-Rad kaum Moment abstützen, bekommt auch das Rad mit Grip fast nichts. Abhilfe: Differenzialsperre oder ASR, die das durchdrehende Rad abbremst." }
    ],
    aufbau(svg, { el, text }) {
      // ---------- Fahrsituation (oben links) ----------
      const strasse = el("g", {}, svg);
      el("rect", { x: 8, y: 8, width: 120, height: 128, rx: 8, fill: "#eceff1" }, strasse);
      const gerade = el("g", {}, strasse);
      el("path", { d: "M50 132 L50 14 M90 132 L90 14", stroke: "#90a4ae", "stroke-width": 2, "stroke-dasharray": "6 5" }, gerade);
      const kurve = el("g", {}, strasse);
      el("path", { d: "M50 132 L50 92 Q50 40 14 30", stroke: "#1e88e5", "stroke-width": 3, fill: "none", "stroke-dasharray": "6 4" }, kurve);
      el("path", { d: "M90 132 L90 92 Q90 20 14 6", stroke: "#ef6c00", "stroke-width": 3, fill: "none", "stroke-dasharray": "6 4" }, kurve);
      text(54, 64, "innen", { "font-size": 9, fill: "#1e88e5", "font-weight": 700 }, kurve);
      text(84, 30, "außen", { "font-size": 9, fill: "#ef6c00", "font-weight": 700 }, kurve);
      const eis = el("g", {}, strasse);
      el("ellipse", { cx: 98, cy: 96, rx: 14, ry: 24, fill: "#b3e5fc", stroke: "#4fc3f7" }, eis);
      text(116, 62, "Eis", { "font-size": 11, "font-weight": 700, fill: "#0277bd", "text-anchor": "middle" }, eis);
      // Auto von oben
      el("rect", { x: 52, y: 70, width: 36, height: 56, rx: 9, fill: "#546e7a" }, strasse);
      el("rect", { x: 57, y: 80, width: 26, height: 14, rx: 3, fill: "#b0bec5" }, strasse);
      for (const [x, y] of [[46, 78], [88, 78], [46, 108], [88, 108]]) el("rect", { x, y, width: 6, height: 13, rx: 2, fill: "#263238" }, strasse);
      const lageText = text(68, 150, "", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#263238" }, svg);

      // ---------- Drehzahl-Balken (oben rechts) ----------
      const balken = {};
      const zeile = (y, label, key, farbe) => {
        text(142, y, label, { "font-size": 10.5, fill: "#455a64" }, svg);
        el("rect", { x: 142, y: y + 5, width: 210, height: 12, rx: 6, fill: "#eceff1" }, svg);
        el("line", { x1: 142 + 105, y1: y + 2, x2: 142 + 105, y2: y + 20, stroke: "#90a4ae", "stroke-dasharray": "2 2" }, svg);
        balken[key] = {
          bar: el("rect", { x: 142, y: y + 5, width: 0, height: 12, rx: 6, fill: farbe }, svg),
          wert: text(352, y, "", { "font-size": 10.5, "font-weight": 700, "text-anchor": "end", fill: farbe }, svg)
        };
      };
      zeile(20, "Rad links", "l", "#1e88e5");
      zeile(60, "Korb (vom Motor)", "k", "#43a047");
      zeile(100, "Rad rechts", "r", "#ef6c00");
      text(247, 140, "100 %", { "font-size": 9, fill: "#78909c", "text-anchor": "middle" }, svg);

      // ---------- Schnittbild Differenzial ----------
      const cy = 285;
      // Wellen
      el("rect", { x: 30, y: cy - 7, width: 125, height: 14, fill: "#90caf9", stroke: "#1e88e5" }, svg);
      el("rect", { x: 205, y: cy - 7, width: 125, height: 14, fill: "#ffcc80", stroke: "#ef6c00" }, svg);
      // Räder (von vorn gesehen)
      el("rect", { x: 10, y: cy - 55, width: 22, height: 110, rx: 6, fill: "#37474f" }, svg);
      el("rect", { x: 328, y: cy - 55, width: 22, height: 110, rx: 6, fill: "#37474f" }, svg);
      // Ausgleichskorb
      el("rect", { x: 128, y: cy - 68, width: 104, height: 136, rx: 10, fill: "#e8f5e9", stroke: "#43a047", "stroke-width": 2 }, svg);
      // Tellerrad
      el("path", { d: `M112 ${cy - 92} L128 ${cy - 80} L128 ${cy + 80} L112 ${cy + 92} Z`, fill: "#a5d6a7", stroke: "#2e7d32", "stroke-width": 2 }, svg);
      // Antriebskegelrad (Ritzel) mit Welle
      el("path", { d: `M78 ${cy + 64} L112 ${cy + 64} L112 ${cy + 90} L84 ${cy + 84} Z`, fill: "#cfd8dc", stroke: "#546e7a", "stroke-width": 2 }, svg);
      el("rect", { x: 40, y: cy + 70, width: 40, height: 10, fill: "#cfd8dc", stroke: "#546e7a" }, svg);
      text(40, cy + 98, "vom Getriebe", { "font-size": 9.5, fill: "#455a64" }, svg);
      // Ausgleichsbolzen
      el("rect", { x: 176, y: cy - 62, width: 8, height: 124, fill: "#b0bec5" }, svg);
      // Achswellenräder
      el("path", { d: `M148 ${cy - 36} L162 ${cy - 26} L162 ${cy + 26} L148 ${cy + 36} Z`, fill: "#bbdefb", stroke: "#1e88e5", "stroke-width": 2 }, svg);
      el("path", { d: `M212 ${cy - 36} L198 ${cy - 26} L198 ${cy + 26} L212 ${cy + 36} Z`, fill: "#ffe0b2", stroke: "#ef6c00", "stroke-width": 2 }, svg);
      // Ausgleichskegelräder
      el("path", { d: `M160 ${cy - 58} L200 ${cy - 58} L192 ${cy - 40} L168 ${cy - 40} Z`, fill: "#e1bee7", stroke: "#8e24aa", "stroke-width": 2 }, svg);
      el("path", { d: `M160 ${cy + 58} L200 ${cy + 58} L192 ${cy + 40} L168 ${cy + 40} Z`, fill: "#e1bee7", stroke: "#8e24aa", "stroke-width": 2 }, svg);

      // Beschriftungen
      const label = (x, y, t, anker = "middle", farbe = "#263238") => text(x, y, t, { "font-size": 9.5, "text-anchor": anker, "font-weight": 700, fill: farbe }, svg);
      label(120, cy - 100, "Tellerrad", "middle", "#2e7d32");
      label(232, cy - 76, "Ausgleichskorb", "start", "#2e7d32");
      label(256, cy + 24, "Achswellenrad", "start", "#ef6c00");
      label(180, cy + 82, "Ausgleichskegelräder", "middle", "#8e24aa");
      label(36, cy - 12, "Antriebswelle", "start", "#455a64");

      // Bewegte Streifen (zeigen die Drehung)
      const streifen = [];
      function vertikal(x1, x2, y0, h, anzahl, farbe) {
        // Drehung um waagerechte Achse: Markierungen wandern senkrecht
        const linien = [];
        for (let i = 0; i < anzahl; i += 1) linien.push(el("line", { x1, x2, stroke: farbe, "stroke-width": 2.5, "stroke-linecap": "round" }, svg));
        return (weg) => {
          linien.forEach((ln, i) => {
            const y = y0 + ((((i / anzahl) + weg) % 1) + 1) % 1 * h;
            ln.setAttribute("y1", y.toFixed(1));
            ln.setAttribute("y2", y.toFixed(1));
          });
        };
      }
      function waagerecht(y1, y2, x0, w, anzahl, farbe) {
        // Drehung um senkrechte Achse: Markierungen wandern waagerecht
        const linien = [];
        for (let i = 0; i < anzahl; i += 1) linien.push(el("line", { y1, y2, stroke: farbe, "stroke-width": 2.5, "stroke-linecap": "round" }, svg));
        return (weg) => {
          linien.forEach((ln, i) => {
            const x = x0 + ((((i / anzahl) + weg) % 1) + 1) % 1 * w;
            ln.setAttribute("x1", x.toFixed(1));
            ln.setAttribute("x2", x.toFixed(1));
          });
        };
      }
      streifen.push(["l", vertikal(13, 29, cy - 52, 104, 6, "#90a4ae")]);
      streifen.push(["r", vertikal(331, 347, cy - 52, 104, 6, "#90a4ae")]);
      streifen.push(["k", vertikal(114, 126, cy - 86, 172, 9, "#2e7d32")]);
      streifen.push(["l", vertikal(150, 160, cy - 30, 60, 3, "#1e88e5")]);
      streifen.push(["r", vertikal(200, 210, cy - 30, 60, 3, "#ef6c00")]);
      const planetOben = waagerecht(cy - 56, cy - 42, 166, 28, 3, "#8e24aa");
      const planetUnten = waagerecht(cy + 42, cy + 56, 166, 28, 3, "#8e24aa");
      const pfeilText = text(180, cy + 112, "", { "font-size": 10, "text-anchor": "middle", fill: "#8e24aa", "font-weight": 700 }, svg);

      return function zeichne(t) {
        const d = drehzahlen(t);
        const lage = LAGE(t);
        gerade.setAttribute("opacity", lage === "kurve" ? 0 : 1);
        kurve.setAttribute("opacity", lage === "kurve" ? 1 : 0);
        eis.setAttribute("opacity", lage === "eis" ? 1 : 0);
        lageText.textContent = { gerade: "geradeaus", kurve: "Linkskurve", eis: "rechts auf Eis" }[lage];
        for (const k of ["l", "k", "r"]) {
          balken[k].bar.setAttribute("width", (Math.min(d[k], 2) * 105).toFixed(1));
          balken[k].wert.textContent = `${Math.round(d[k] * 100)} %`;
        }
        const FAKTOR = 14; // Umdrehungen für die Darstellung
        for (const [k, fn] of streifen) fn(wegBei(k, t) * FAKTOR);
        const pw = wegBei("p", t) * FAKTOR * 1.6;
        planetOben(pw);
        planetUnten(-pw);
        pfeilText.textContent = Math.abs(d.p) > 0.02 ? "Ausgleichskegelräder drehen sich" : "Ausgleichskegelräder stehen (relativ zum Korb)";
      };
    }
  });
}
