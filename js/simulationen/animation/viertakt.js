// app/js/simulationen/animation/viertakt.js – Viertakt-Ottomotor (Claude, v0.11)
import { erstelleAnimation, glatt, begrenze } from "./rahmen.js";

const GRAD = Math.PI / 180;

export function starte(container) {
  return erstelleAnimation(container, {
    titel: "Viertaktmotor in Bewegung",
    viewBox: "0 0 360 430",
    dauer: 8,
    legende: [
      { farbe: "#64b5f6", text: "Frisches Gemisch" },
      { farbe: "#ff7043", text: "Verbrennung" },
      { farbe: "#9e9e9e", text: "Abgas" }
    ],
    schritte: [
      { t: 0, titel: "1. Takt – Ansaugen", text: "Der Kolben fährt vom oberen Totpunkt (OT) nach unten. Das Einlassventil ist offen, Kraftstoff-Luft-Gemisch strömt in den Zylinder. Beim Diesel wird nur Luft angesaugt." },
      { t: 0.25, titel: "2. Takt – Verdichten", text: "Beide Ventile sind zu. Der Kolben fährt nach oben und presst das Gemisch auf einen Bruchteil zusammen. Dabei wird es heiß." },
      { t: 0.48, titel: "Zündung", text: "Kurz vor dem oberen Totpunkt springt der Zündfunke über. Beim Diesel wird stattdessen Kraftstoff eingespritzt und entzündet sich an der heißen Luft." },
      { t: 0.54, titel: "3. Takt – Arbeiten", text: "Das verbrennende Gemisch dehnt sich aus und drückt den Kolben kräftig nach unten. Nur in diesem Takt gibt der Motor Kraft an die Kurbelwelle ab." },
      { t: 0.75, titel: "4. Takt – Ausstoßen", text: "Das Auslassventil öffnet. Der Kolben fährt nach oben und schiebt das Abgas hinaus. Danach beginnt alles von vorn." },
      { t: 0.97, titel: "Merke: 2 Umdrehungen", text: "Für alle vier Takte dreht sich die Kurbelwelle zweimal (720°). Die Nockenwelle dreht sich dabei nur einmal – sie läuft halb so schnell." }
    ],
    aufbau(svg, { el, text, pfeilMarker }) {
      const mx = 180, kwY = 345, r = 40, l = 118;
      const kopfUnten = 140;
      const pfeilBlau = pfeilMarker("#1e88e5", "vt-b");
      const pfeilGrau = pfeilMarker("#757575", "vt-g");

      // Kurbelgehäuse
      el("path", { d: `M110 290 L110 300 Q110 400 ${mx} 400 Q250 400 250 300 L250 290`, fill: "#eceff1", stroke: "#78909c", "stroke-width": 2 }, svg);
      // Zylinder
      el("rect", { x: 118, y: kopfUnten, width: 124, height: 150, fill: "#f5f7f8", stroke: "#546e7a", "stroke-width": 3 }, svg);
      const gas = el("rect", { x: 121, y: kopfUnten, width: 118, height: 40, fill: "#64b5f6", opacity: 0.55 }, svg);
      // Zylinderkopf mit Kanälen
      el("path", { d: "M100 140 L100 92 L140 92 L140 60 L60 20 L40 40 L100 72 L100 92", fill: "none", stroke: "none" }, svg);
      el("path", { d: `M98 140 L98 70 L262 70 L262 140 Z`, fill: "#cfd8dc", stroke: "#546e7a", "stroke-width": 2 }, svg);
      // Einlasskanal (links) und Auslasskanal (rechts)
      el("path", { d: "M132 140 L132 118 L60 60 L60 30 L84 30 L84 52 L156 108 L156 140 Z", fill: "#e3f2fd", stroke: "#546e7a", "stroke-width": 1.5 }, svg);
      el("path", { d: "M228 140 L228 118 L300 60 L300 30 L276 30 L276 52 L204 108 L204 140 Z", fill: "#eeeeee", stroke: "#546e7a", "stroke-width": 1.5 }, svg);
      text(72, 24, "Einlass", { "font-size": 11, "font-weight": 700, "text-anchor": "middle", fill: "#1565c0" }, svg);
      text(288, 24, "Auslass", { "font-size": 11, "font-weight": 700, "text-anchor": "middle", fill: "#616161" }, svg);
      // Zündkerze
      el("rect", { x: mx - 6, y: 70, width: 12, height: 62, fill: "#b0bec5", stroke: "#455a64" }, svg);
      el("rect", { x: mx - 9, y: 58, width: 18, height: 16, rx: 3, fill: "#fafafa", stroke: "#455a64" }, svg);
      const funke = el("path", { d: `M${mx} 134 l-7 8 l6 0 l-5 10 l12 -12 l-6 0 l5 -6 z`, fill: "#ffeb3b", stroke: "#f57f17", opacity: 0 }, svg);
      text(mx, 52, "Zündkerze", { "text-anchor": "middle", "font-size": 10, fill: "#455a64" }, svg);
      // Ventile
      const ventil = (x) => {
        const g = el("g", {}, svg);
        el("rect", { x: x - 2.5, y: 92, width: 5, height: 46, fill: "#546e7a" }, g);
        el("path", { d: `M${x - 13} 140 L${x + 13} 140 L${x + 4} 133 L${x - 4} 133 Z`, fill: "#455a64" }, g);
        return g;
      };
      const einlass = ventil(144);
      const auslass = ventil(216);
      // Nocken (drehen halb so schnell)
      const nocke = (x) => {
        const g = el("g", {}, svg);
        el("circle", { cx: 0, cy: 0, r: 9, fill: "#90a4ae", stroke: "#455a64" }, g);
        el("path", { d: "M-7 -5 Q0 -20 7 -5 Z", fill: "#90a4ae", stroke: "#455a64" }, g);
        return g;
      };
      const nockeE = nocke(144), nockeA = nocke(216);
      // Strömungspfeile
      const stromEin = el("path", { d: "M70 44 L118 82 L138 118", stroke: "#1e88e5", "stroke-width": 4, fill: "none", "marker-end": pfeilBlau, opacity: 0 }, svg);
      const stromAus = el("path", { d: "M222 118 L242 82 L290 44", stroke: "#757575", "stroke-width": 4, fill: "none", "marker-end": pfeilGrau, opacity: 0 }, svg);
      // Kolben, Pleuel, Kurbel
      const pleuel = el("line", { stroke: "#607d8b", "stroke-width": 10, "stroke-linecap": "round" }, svg);
      const kolben = el("g", {}, svg);
      el("rect", { x: 122, y: 0, width: 116, height: 48, rx: 4, fill: "#90a4ae", stroke: "#37474f", "stroke-width": 2 }, kolben);
      for (const yy of [8, 15]) el("line", { x1: 122, y1: yy, x2: 238, y2: yy, stroke: "#37474f", "stroke-width": 1.5 }, kolben);
      el("circle", { cx: mx, cy: 24, r: 6, fill: "#eceff1", stroke: "#37474f" }, kolben);
      const kurbel = el("g", {}, svg);
      el("path", { d: "M-30 4 Q0 46 30 4 Z", fill: "#78909c", stroke: "#37474f" }, kurbel); // Gegengewicht
      el("rect", { x: -9, y: -r - 4, width: 18, height: r + 8, rx: 6, fill: "#90a4ae", stroke: "#37474f" }, kurbel);
      el("circle", { cx: 0, cy: 0, r: 9, fill: "#cfd8dc", stroke: "#37474f" }, kurbel);
      const kurbelzapfen = el("circle", { r: 6, fill: "#eceff1", stroke: "#37474f" }, svg);
      // OT / UT
      const otY = kwY - (r + l) - 24, utY = kwY - (l - r) - 24;
      el("line", { x1: 244, y1: otY, x2: 268, y2: otY, stroke: "#c62828", "stroke-dasharray": "3 2" }, svg);
      el("line", { x1: 244, y1: utY, x2: 268, y2: utY, stroke: "#c62828", "stroke-dasharray": "3 2" }, svg);
      text(272, otY + 4, "OT", { "font-size": 11, "font-weight": 700, fill: "#c62828" }, svg);
      text(272, utY + 4, "UT", { "font-size": 11, "font-weight": 700, fill: "#c62828" }, svg);
      text(20, 226, "Kolben", { "font-size": 10, fill: "#455a64" }, svg);
      el("line", { x1: 58, y1: 223, x2: 120, y2: 223, stroke: "#90a4ae" }, svg);
      text(20, 300, "Pleuel", { "font-size": 10, fill: "#455a64" }, svg);
      el("line", { x1: 54, y1: 297, x2: 150, y2: 297, stroke: "#90a4ae" }, svg);
      text(262, 392, "Kurbelwelle", { "font-size": 10, fill: "#455a64" }, svg);
      el("line", { x1: 260, y1: 388, x2: 196, y2: 352, stroke: "#90a4ae" }, svg);
      text(14, 92, "Nocken-", { "font-size": 9, fill: "#455a64" }, svg);
      text(14, 102, "welle", { "font-size": 9, fill: "#455a64" }, svg);
      // Anzeigen
      const taktText = text(mx, 422, "", { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#0d3b66" }, svg);
      const winkelText = text(14, 410, "", { "font-size": 10, fill: "#455a64" }, svg);

      const hub = (phi, start, ende) => {
        // Ventilhub als weiche Glocke zwischen start und ende (Grad)
        if (phi < start || phi > ende) return 0;
        return Math.sin(((phi - start) / (ende - start)) * Math.PI);
      };

      return function zeichne(t) {
        const phi = (t * 720) % 720; // Kurbelwinkel
        const a = phi * GRAD;
        const zx = mx + r * Math.sin(a);
        const zy = kwY - r * Math.cos(a);
        const bolzenY = kwY - (r * Math.cos(a) + Math.sqrt(l * l - (r * Math.sin(a)) ** 2));
        const kolbenOben = bolzenY - 24;
        kolben.setAttribute("transform", `translate(0 ${kolbenOben})`);
        pleuel.setAttribute("x1", mx); pleuel.setAttribute("y1", bolzenY);
        pleuel.setAttribute("x2", zx); pleuel.setAttribute("y2", zy);
        kurbelzapfen.setAttribute("cx", zx); kurbelzapfen.setAttribute("cy", zy);
        kurbel.setAttribute("transform", `translate(${mx} ${kwY}) rotate(${phi})`);
        // Ventile: Einlass ca. 0–200°, Auslass ca. 520–720°
        const hE = hub(phi, -5, 200) * 12;
        const hA = hub(phi, 520, 725) * 12;
        einlass.setAttribute("transform", `translate(0 ${hE})`);
        auslass.setAttribute("transform", `translate(0 ${hA})`);
        nockeE.setAttribute("transform", `translate(144 84) rotate(${phi / 2 + 180})`);
        nockeA.setAttribute("transform", `translate(216 84) rotate(${phi / 2 - 90})`);
        stromEin.setAttribute("opacity", begrenze(hE / 8));
        stromAus.setAttribute("opacity", begrenze(hA / 8));
        // Gasfüllung
        gas.setAttribute("height", Math.max(0, kolbenOben - kopfUnten));
        let farbe = "#64b5f6", deckkraft = 0.5;
        if (phi < 180) { farbe = "#64b5f6"; deckkraft = 0.2 + 0.35 * glatt(phi / 180); }
        else if (phi < 350) { farbe = "#1e88e5"; deckkraft = 0.55 + 0.3 * glatt((phi - 180) / 170); }
        else if (phi < 540) { farbe = phi < 420 ? "#ff5722" : "#ff8a65"; deckkraft = phi < 420 ? 0.9 : 0.85 - 0.45 * ((phi - 420) / 120); }
        else { farbe = "#9e9e9e"; deckkraft = 0.55 - 0.35 * ((phi - 540) / 180); }
        gas.setAttribute("fill", farbe);
        gas.setAttribute("opacity", deckkraft.toFixed(2));
        // Zündfunke um 345–375°
        funke.setAttribute("opacity", phi > 345 && phi < 378 ? 1 : 0);
        const takt = phi < 180 ? "1. Takt: Ansaugen" : phi < 360 ? "2. Takt: Verdichten" : phi < 540 ? "3. Takt: Arbeiten" : "4. Takt: Ausstoßen";
        taktText.textContent = takt;
        winkelText.textContent = `Kurbelwelle ${Math.round(phi)}° · Nockenwelle ${Math.round(phi / 2)}°`;
      };
    }
  });
}
