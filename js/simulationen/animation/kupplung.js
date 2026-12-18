// app/js/simulationen/animation/kupplung.js – Einscheiben-Trockenkupplung (Claude, v0.11)
import { erstelleAnimation, begrenze, glatt } from "./rahmen.js";

const N_MOTOR = 2000;

function pedal(t) {
  if (t < 0.15) return 0;
  if (t < 0.25) return glatt((t - 0.15) / 0.1);
  if (t < 0.58) return 1;
  if (t < 0.78) return 1 - (t - 0.58) / 0.2;
  return 0;
}
// Anpresskraft 0..1 (Schleifpunkt bei Pedal ≈ 0,55)
const kraft = (p) => begrenze((0.55 - p) / 0.5);

// Getriebewellendrehzahl und Drehwinkel vorab berechnen
const N = 1000;
const NG = new Float64Array(N + 1);
const WM = new Float64Array(N + 1);
const WG = new Float64Array(N + 1);
NG[0] = N_MOTOR;
for (let i = 1; i <= N; i += 1) {
  const t = i / N;
  const f = kraft(pedal(t));
  let n = NG[i - 1];
  if (f >= 0.98) n = N_MOTOR;
  else if (f > 0) n += (N_MOTOR - n) * f * 0.06;
  else if (t > 0.3 && t < 0.5) n += (1250 - n) * 0.05; // Synchronisierung beim Hochschalten
  NG[i] = n;
  WM[i] = WM[i - 1] + N_MOTOR / N;
  WG[i] = WG[i - 1] + n / N;
}
const idx = (t) => Math.round(begrenze(t) * N);

export function starte(container) {
  return erstelleAnimation(container, {
    titel: "Kupplung: trennen, schalten, einkuppeln",
    viewBox: "0 0 360 400",
    dauer: 16,
    legende: [
      { farbe: "#546e7a", text: "dreht mit dem Motor" },
      { farbe: "#1e88e5", text: "dreht mit der Getriebewelle" },
      { farbe: "#8d6e63", text: "Reibbeläge" }
    ],
    schritte: [
      { t: 0, titel: "Eingekuppelt", text: "Die Tellerfeder drückt die Druckplatte kräftig gegen die Mitnehmerscheibe und diese gegen das Schwungrad. Durch Reibung drehen Motor und Getriebewelle gleich schnell – der Kraftfluss ist geschlossen." },
      { t: 0.15, titel: "Pedal treten", text: "Über die Hydraulik schiebt das Ausrücklager die Zungen der Tellerfeder Richtung Motor. Die Feder kippt wie ein Hebel um ihre Auflage und zieht die Druckplatte zurück – ein Spalt entsteht." },
      { t: 0.3, titel: "Ausgekuppelt: schalten", text: "Die Mitnehmerscheibe dreht frei. Jetzt kann der Gang gewechselt werden. Beim Hochschalten bremst die Synchronisierung die Getriebewelle auf die passende, niedrigere Drehzahl ab." },
      { t: 0.6, titel: "Langsam kommen lassen", text: "Ab dem Schleifpunkt berühren sich die Beläge wieder. Die Kupplung rutscht kurz und gleicht die Drehzahlen sanft an. Dabei entsteht Wärme in den Belägen – darum nicht unnötig lange schleifen lassen." },
      { t: 0.8, titel: "Wieder eingekuppelt", text: "Die Drehzahlen sind gleich, die Kupplung haftet. Motor und Getriebewelle drehen wieder gemeinsam." },
      { t: 0.92, titel: "Merke: rutschende Kupplung", text: "Ist der Belag verschlissen oder verölt, rutscht die Kupplung unter Last: Die Motordrehzahl steigt beim Beschleunigen, das Auto wird aber kaum schneller." }
    ],
    aufbau(svg, { el, text }) {
      // ---------- Pedal ----------
      el("circle", { cx: 30, cy: 14, r: 4, fill: "#546e7a" }, svg);
      const pedalArm = el("g", {}, svg);
      el("rect", { x: -3, y: 0, width: 6, height: 60, rx: 2, fill: "#78909c" }, pedalArm);
      el("rect", { x: -12, y: 58, width: 26, height: 9, rx: 3, fill: "#37474f" }, pedalArm);
      text(4, 98, "Kupplungspedal", { "text-anchor": "start", "font-size": 9.5, fill: "#455a64" }, svg);

      // ---------- Drehzahlen ----------
      const zeile = (y, label, farbe) => {
        text(110, y, label, { "font-size": 10.5, fill: "#455a64" }, svg);
        el("rect", { x: 110, y: y + 5, width: 242, height: 11, rx: 5, fill: "#eceff1" }, svg);
        return {
          bar: el("rect", { x: 110, y: y + 5, width: 0, height: 11, rx: 5, fill: farbe }, svg),
          wert: text(352, y, "", { "font-size": 10.5, "font-weight": 700, "text-anchor": "end", fill: farbe }, svg)
        };
      };
      const bMotor = zeile(18, "Motor", "#546e7a");
      const bGetr = zeile(54, "Getriebewelle", "#1e88e5");
      const gangText = text(231, 96, "", { "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", fill: "#455a64" }, svg);
      const statusBox = el("rect", { x: 8, y: 108, width: 344, height: 26, rx: 6 }, svg);
      const statusText = text(180, 126, "", { "text-anchor": "middle", "font-size": 12.5, "font-weight": 700 }, svg);

      // ---------- Schnittbild ----------
      const cy = 268;
      // Kurbelwelle und Getriebewelle
      el("rect", { x: 10, y: cy - 9, width: 64, height: 18, fill: "#b0bec5", stroke: "#546e7a" }, svg);
      el("rect", { x: 100, y: cy - 7, width: 250, height: 14, fill: "#bbdefb", stroke: "#1e88e5" }, svg);
      // Schwungrad
      el("rect", { x: 72, y: cy - 112, width: 28, height: 224, rx: 3, fill: "#cfd8dc", stroke: "#546e7a", "stroke-width": 2 }, svg);
      // Mitnehmerscheibe (Nabe + Scheibe + Beläge)
      el("rect", { x: 104, y: cy - 20, width: 28, height: 40, rx: 3, fill: "#bbdefb", stroke: "#1e88e5", "stroke-width": 2 }, svg);
      const belagWaerme = [];
      for (const s of [-1, 1]) {
        const y0 = s < 0 ? cy - 98 : cy + 30;
        el("rect", { x: 106, y: y0, width: 5, height: 68, fill: "#90caf9", stroke: "#1e88e5" }, svg);
        el("rect", { x: 101, y: y0 + 4, width: 5, height: 60, fill: "#8d6e63" }, svg);
        el("rect", { x: 111, y: y0 + 4, width: 5, height: 60, fill: "#8d6e63" }, svg);
        belagWaerme.push(el("rect", { x: 99, y: y0 + 2, width: 19, height: 64, rx: 3, fill: "#ff7043", opacity: 0 }, svg));
      }
      // Druckplatte (beweglich)
      const druckplatte = el("g", {}, svg);
      el("rect", { x: 0, y: cy - 100, width: 16, height: 70, rx: 2, fill: "#cfd8dc", stroke: "#546e7a", "stroke-width": 2 }, druckplatte);
      el("rect", { x: 0, y: cy + 30, width: 16, height: 70, rx: 2, fill: "#cfd8dc", stroke: "#546e7a", "stroke-width": 2 }, druckplatte);
      // Gehäuse (am Schwungrad verschraubt)
      el("path", { d: `M100 ${cy - 112} L158 ${cy - 112} L158 ${cy - 72}`, fill: "none", stroke: "#546e7a", "stroke-width": 4 }, svg);
      el("path", { d: `M100 ${cy + 112} L158 ${cy + 112} L158 ${cy + 72}`, fill: "none", stroke: "#546e7a", "stroke-width": 4 }, svg);
      el("circle", { cx: 158, cy: cy - 72, r: 3.5, fill: "#263238" }, svg);
      el("circle", { cx: 158, cy: cy + 72, r: 3.5, fill: "#263238" }, svg);
      // Tellerfeder (zwei Hebel)
      const federO = el("polyline", { fill: "none", stroke: "#c62828", "stroke-width": 4, "stroke-linejoin": "round" }, svg);
      const federU = el("polyline", { fill: "none", stroke: "#c62828", "stroke-width": 4, "stroke-linejoin": "round" }, svg);
      // Ausrücklager
      const lager = el("rect", { y: cy - 24, width: 16, height: 48, rx: 3, fill: "#ffe082", stroke: "#f9a825", "stroke-width": 2 }, svg);
      const gabel = el("path", { fill: "none", stroke: "#6d4c41", "stroke-width": 4, "stroke-linecap": "round" }, svg);
      el("circle", { cx: 214, cy: cy + 60, r: 4, fill: "#6d4c41" }, svg);

      // Beschriftung
      const lb = (x, y, t, anker = "start", farbe = "#263238") => text(x, y, t, { "font-size": 9.5, "font-weight": 700, "text-anchor": anker, fill: farbe }, svg);
      lb(86, cy - 120, "Schwungrad", "middle", "#455a64");
      lb(10, cy + 26, "Kurbelwelle", "start", "#455a64");
      lb(236, cy - 12, "Getriebewelle", "start", "#1e88e5");
      lb(164, cy - 96, "Tellerfeder", "start", "#c62828");
      lb(164, cy - 112, "Kupplungsgehäuse", "start", "#455a64");
      lb(236, cy + 30, "Ausrücklager", "start", "#f57f17");
      lb(246, cy + 72, "Ausrückgabel", "start", "#6d4c41");
      lb(10, cy + 128, "Mitnehmerscheibe", "start", "#1e88e5");
      el("path", { d: `M60 ${cy + 120} L104 ${cy + 92}`, stroke: "#1e88e5", "stroke-width": 1 }, svg);
      lb(160, cy + 128, "Druckplatte", "start", "#455a64");
      el("path", { d: `M172 ${cy + 120} L128 ${cy + 96}`, stroke: "#455a64", "stroke-width": 1 }, svg);

      // Drehbewegung als wandernde Markierungen
      function marken(x1, x2, y0, h, anzahl, farbe, luecke = 0) {
        const linien = [];
        for (let i = 0; i < anzahl; i += 1) linien.push(el("line", { x1, x2, stroke: farbe, "stroke-width": 2.5, "stroke-linecap": "round" }, svg));
        return (weg, dx = 0) => linien.forEach((ln, i) => {
          const y = y0 + ((((i / anzahl) + weg) % 1) + 1) % 1 * h;
          ln.setAttribute("y1", y.toFixed(1));
          ln.setAttribute("y2", y.toFixed(1));
          ln.setAttribute("x1", (x1 + dx).toFixed(1));
          ln.setAttribute("x2", (x2 + dx).toFixed(1));
          ln.setAttribute("opacity", Math.abs(y - cy) < luecke ? 0 : 1);
        });
      }
      const mSchwung = marken(76, 96, cy - 108, 216, 10, "#78909c");
      const mNabe = marken(108, 128, cy - 18, 36, 3, "#1e88e5");
      const mDruck = marken(3, 13, cy - 96, 192, 8, "#78909c", 32);

      return function zeichne(t) {
        const p = pedal(t);
        const f = kraft(p);
        const i = idx(t);
        const nG = NG[i];
        pedalArm.setAttribute("transform", `translate(30 14) rotate(${(-p * 28).toFixed(1)})`);
        bMotor.bar.setAttribute("width", ((N_MOTOR / 2500) * 242).toFixed(1));
        bMotor.wert.textContent = `${N_MOTOR} 1/min`;
        bGetr.bar.setAttribute("width", ((nG / 2500) * 242).toFixed(1));
        bGetr.wert.textContent = `${Math.round(nG / 10) * 10} 1/min`;
        gangText.textContent = t > 0.28 && t < 0.55 ? "Gangwechsel 2 → 3" : t >= 0.55 ? "3. Gang" : "2. Gang";

        const schleift = f > 0 && f < 0.98 && Math.abs(N_MOTOR - nG) > 30;
        let farbe, txt, box;
        if (f >= 0.98) { txt = "Eingekuppelt – Kraftfluss geschlossen"; farbe = "#1b5e20"; box = "#e8f5e9"; }
        else if (schleift) { txt = "Kupplung schleift – Wärme in den Belägen"; farbe = "#bf360c"; box = "#fbe9e7"; }
        else { txt = "Ausgekuppelt – Kraftfluss getrennt"; farbe = "#0d47a1"; box = "#e3f2fd"; }
        statusText.textContent = txt;
        statusText.setAttribute("fill", farbe);
        statusBox.setAttribute("fill", box);
        belagWaerme.forEach((b) => b.setAttribute("opacity", schleift ? (0.25 + 0.5 * f).toFixed(2) : 0));

        // Mechanik: Spalt bis 6 px, Ausrücklager-Weg 14 px
        const spalt = 10 * (1 - f);
        const dpX = 116 + spalt;
        druckplatte.setAttribute("transform", `translate(${dpX.toFixed(1)} 0)`);
        const tipX = 188 - 14 * p;
        federO.setAttribute("points", `${dpX + 16},${cy - 86} 158,${cy - 72} ${tipX},${cy - 22}`);
        federU.setAttribute("points", `${dpX + 16},${cy + 86} 158,${cy + 72} ${tipX},${cy + 22}`);
        lager.setAttribute("x", tipX.toFixed(1));
        gabel.setAttribute("d", `M${(tipX + 16).toFixed(1)} ${cy + 18} L214 ${cy + 60} L236 ${cy + 100 - p * 10}`);

        const FAKTOR = 7 / N_MOTOR;
        mSchwung(WM[i] * FAKTOR);
        mDruck(WM[i] * FAKTOR, dpX);
        mNabe(WG[i] * FAKTOR);
      };
    }
  });
}
