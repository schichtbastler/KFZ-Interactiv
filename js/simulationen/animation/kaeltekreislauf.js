// app/js/simulationen/animation/kaeltekreislauf.js – Klimaanlage (Claude, v0.11)
import { erstelleAnimation, begrenze } from "./rahmen.js";

const ROT = "#d32f2f";
const BLAU = "#1e88e5";

// Rohrverlauf als Polylinie (im Uhrzeigersinn), mit Zonen
const WEG = [
  // [x, y, zone ab diesem Punkt]
  [56, 80, "komp"], [104, 80, "hdgas"], [196, 80, "kond"], [316, 80, "kond"], [316, 96, "kond"],
  [196, 96, "kond"], [196, 112, "kond"], [316, 112, "hdfl"], [336, 112, "hdfl"], [336, 250, "ventil"],
  [336, 268, "ndfl"], [336, 318, "ndfl"], [190, 318, "verd"], [64, 318, "verd"], [64, 334, "verd"],
  [190, 334, "verd"], [190, 350, "verd"], [64, 350, "ndgas"], [24, 350, "ndgas"], [24, 80, "ndgas"], [56, 80, "komp"]
];

const laengen = [0];
for (let i = 1; i < WEG.length; i += 1) {
  laengen.push(laengen[i - 1] + Math.hypot(WEG[i][0] - WEG[i - 1][0], WEG[i][1] - WEG[i - 1][1]));
}
const GESAMT = laengen[laengen.length - 1];

function punktBei(s) {
  s = ((s % GESAMT) + GESAMT) % GESAMT;
  for (let i = 1; i < WEG.length; i += 1) {
    if (s <= laengen[i]) {
      const f = (s - laengen[i - 1]) / (laengen[i] - laengen[i - 1] || 1);
      return {
        x: WEG[i - 1][0] + (WEG[i][0] - WEG[i - 1][0]) * f,
        y: WEG[i - 1][1] + (WEG[i][1] - WEG[i - 1][1]) * f,
        zone: WEG[i - 1][2],
        i
      };
    }
  }
  return { x: WEG[0][0], y: WEG[0][1], zone: "komp", i: 1 };
}

// Anfang/Ende einer Zone auf dem Weg (Anteil 0..1)
function zonenBereich(zone) {
  let a = null, e = null;
  for (let i = 0; i < WEG.length - 1; i += 1) {
    if (WEG[i][2] === zone) {
      if (a === null) a = laengen[i];
      e = laengen[i + 1];
    }
  }
  return [a / GESAMT, e / GESAMT];
}

const Z = {
  komp: zonenBereich("komp"), hdgas: zonenBereich("hdgas"), kond: zonenBereich("kond"),
  hdfl: zonenBereich("hdfl"), ventil: zonenBereich("ventil"), ndfl: zonenBereich("ndfl"),
  verd: zonenBereich("verd"), ndgas: zonenBereich("ndgas")
};

export function starte(container) {
  return erstelleAnimation(container, {
    titel: "Kältemittelkreislauf in Bewegung",
    viewBox: "0 0 360 400",
    dauer: 16,
    legende: [
      { farbe: ROT, text: "Hochdruck, warm" },
      { farbe: BLAU, text: "Niederdruck, kalt" },
      { farbe: "#90a4ae", text: "hohler Punkt = gasförmig, voller Punkt = flüssig" }
    ],
    schritte: [
      { t: 0, titel: "Kompressor", text: "Der Kompressor saugt kaltes, gasförmiges Kältemittel an und verdichtet es. Druck und Temperatur steigen stark – ab hier beginnt die Hochdruckseite (rot). Das heiße Gas strömt zum Kondensator vorn im Fahrtwind." },
      { t: Z.kond[0] + 0.02, titel: "Kondensator: Gas wird flüssig", text: "Fahrtwind und Lüfter kühlen das Gas. Es gibt Wärme an die Außenluft ab und wird dabei flüssig (es kondensiert) – die gefüllten Punkte." },
      { t: Z.hdfl[0], titel: "Trockner / Sammler", text: "Der Trockner filtert Schmutz heraus und bindet Feuchtigkeit. Wasser im Kreislauf würde am Expansionsventil vereisen und Säure bilden." },
      { t: Z.ventil[0] + 0.005, titel: "Expansionsventil", text: "Das flüssige Kältemittel wird durch eine enge Stelle gespritzt. Der Druck fällt schlagartig – ab hier beginnt die Niederdruckseite (blau). Das Kältemittel wird sehr kalt." },
      { t: Z.verd[0] + 0.02, titel: "Verdampfer: flüssig wird Gas", text: "Im Verdampfer im Innenraum verdampft das Kältemittel. Dafür braucht es Wärme – die nimmt es aus der Luft, die das Gebläse durchdrückt. Die Luft kommt kalt und trockener heraus." },
      { t: Z.ndgas[0], titel: "Zurück zum Kompressor", text: "Das kalte Gas strömt zurück zum Kompressor, und der Kreislauf beginnt von vorn. Wichtig: Der Kompressor darf nur Gas ansaugen, niemals Flüssigkeit." }
    ],
    aufbau(svg, { el, text, pfeilMarker }) {
      const pRot = pfeilMarker(ROT, "kk-r");
      const pBlau = pfeilMarker(BLAU, "kk-b");
      // Trennlinie Hoch-/Niederdruck
      el("path", { d: "M8 210 L352 210", stroke: "#b0bec5", "stroke-dasharray": "5 4" }, svg);
      text(180, 203, "Hochdruckseite", { "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: ROT }, svg);
      text(180, 224, "Niederdruckseite", { "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: BLAU }, svg);

      // Rohre: Hochdruck rot, Niederdruck blau
      const rohr = (von, bis, farbe) => {
        const pts = WEG.slice(von, bis + 1).map((p) => `${p[0]},${p[1]}`).join(" ");
        el("polyline", { points: pts, fill: "none", stroke: farbe, "stroke-width": 9, "stroke-linejoin": "round", opacity: 0.22 }, svg);
      };
      rohr(0, 10, ROT);
      rohr(10, WEG.length - 1, BLAU);

      // Bauteile
      // Kondensator
      el("rect", { x: 186, y: 66, width: 140, height: 58, rx: 6, fill: "none", stroke: "#546e7a", "stroke-width": 2 }, svg);
      for (let x = 200; x < 320; x += 10) el("line", { x1: x, y1: 70, x2: x, y2: 120, stroke: "#b0bec5", "stroke-width": 1 }, svg);
      text(256, 58, "Kondensator", { "text-anchor": "middle", "font-size": 11, "font-weight": 700 }, svg);
      const waermeAus = [];
      for (const x of [206, 240, 274]) {
        waermeAus.push(el("path", { d: `M${x} 130 q5 6 0 12 q-5 6 0 12`, stroke: ROT, "stroke-width": 2.5, fill: "none", "marker-end": pRot }, svg));
      }
      text(240, 170, "Wärme an Außenluft", { "text-anchor": "middle", "font-size": 10, fill: ROT }, svg);
      // Kompressor
      el("circle", { cx: 80, cy: 80, r: 26, fill: "#fff", stroke: "#546e7a", "stroke-width": 2.5 }, svg);
      const fluegel = el("g", {}, svg);
      for (const w of [0, 120, 240]) el("path", { d: "M0 0 L18 -5 L18 5 Z", fill: "#90a4ae", transform: `rotate(${w})` }, fluegel);
      text(80, 42, "Kompressor", { "text-anchor": "middle", "font-size": 11, "font-weight": 700 }, svg);
      // Trockner
      el("rect", { x: 326, y: 142, width: 20, height: 46, rx: 8, fill: "#fff", stroke: "#546e7a", "stroke-width": 2 }, svg);
      text(320, 190, "Trockner", { "text-anchor": "end", "font-size": 11, "font-weight": 700 }, svg);
      // Expansionsventil
      el("path", { d: "M324 246 L348 246 L336 262 Z", fill: "#ede7f6", stroke: "#5e35b1", "stroke-width": 2 }, svg);
      el("path", { d: "M324 274 L348 274 L336 258 Z", fill: "#ede7f6", stroke: "#5e35b1", "stroke-width": 2 }, svg);
      text(318, 264, "Expansions-", { "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#5e35b1" }, svg);
      text(318, 277, "ventil", { "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#5e35b1" }, svg);
      // Verdampfer
      el("rect", { x: 52, y: 306, width: 150, height: 56, rx: 6, fill: "none", stroke: "#546e7a", "stroke-width": 2 }, svg);
      for (let x = 66; x < 196; x += 10) el("line", { x1: x, y1: 310, x2: x, y2: 358, stroke: "#b0bec5", "stroke-width": 1 }, svg);
      text(127, 300, "Verdampfer (im Innenraum)", { "text-anchor": "middle", "font-size": 11, "font-weight": 700 }, svg);
      // Gebläseluft durch den Verdampfer
      const luftRein = el("path", { d: "M218 334 L206 334", stroke: "#ef6c00", "stroke-width": 3, "marker-end": pfeilMarker("#ef6c00", "kk-o") }, svg);
      text(222, 338, "warme Luft", { "font-size": 9.5, fill: "#ef6c00" }, svg);
      const luftRaus = [];
      for (const x of [90, 127, 164]) luftRaus.push(el("path", { d: `M${x} 366 L${x} 384`, stroke: BLAU, "stroke-width": 3, "marker-end": pBlau }, svg));
      text(127, 397, "kalte, trockene Luft in den Innenraum", { "text-anchor": "middle", "font-size": 9.5, fill: BLAU }, svg);
      // Serviceanschlüsse
      el("circle", { cx: 150, cy: 80, r: 6, fill: "#fff", stroke: ROT, "stroke-width": 2 }, svg);
      text(150, 70, "HD", { "text-anchor": "middle", "font-size": 8, "font-weight": 700, fill: ROT }, svg);
      el("circle", { cx: 24, cy: 250, r: 6, fill: "#fff", stroke: BLAU, "stroke-width": 2 }, svg);
      text(36, 253, "ND", { "font-size": 8, "font-weight": 700, fill: BLAU }, svg);

      // Teilchen
      const ANZ = 46;
      const teilchen = [];
      for (let k = 0; k < ANZ; k += 1) teilchen.push(el("circle", { r: 3.2, "stroke-width": 1.6 }, svg));
      const spur = el("circle", { r: 7, fill: "none", stroke: "#fbc02d", "stroke-width": 3 }, svg);

      function aussehen(p, s) {
        const f = s / GESAMT;
        const anteil = (z) => begrenze((f - Z[z][0]) / (Z[z][1] - Z[z][0] || 1));
        let farbe = BLAU, fluessig = 0;
        switch (p.zone) {
          case "komp": farbe = anteil("komp") > 0.5 ? ROT : BLAU; fluessig = 0; break;
          case "hdgas": farbe = ROT; fluessig = 0; break;
          case "kond": farbe = ROT; fluessig = anteil("kond"); break;
          case "hdfl": farbe = ROT; fluessig = 1; break;
          case "ventil": farbe = "#7e57c2"; fluessig = 1; break;
          case "ndfl": farbe = BLAU; fluessig = 1; break;
          case "verd": farbe = BLAU; fluessig = 1 - anteil("verd"); break;
          default: farbe = BLAU; fluessig = 0;
        }
        return { farbe, fluessig };
      }

      return function zeichne(t) {
        const basis = t * GESAMT;
        for (let k = 0; k < ANZ; k += 1) {
          const s = basis + (k * GESAMT) / ANZ;
          const p = punktBei(s);
          const a = aussehen(p, ((s % GESAMT) + GESAMT) % GESAMT);
          const c = teilchen[k];
          c.setAttribute("cx", p.x.toFixed(1));
          c.setAttribute("cy", p.y.toFixed(1));
          c.setAttribute("stroke", a.farbe);
          c.setAttribute("fill", a.fluessig > 0.5 ? a.farbe : "#ffffff");
          c.setAttribute("r", a.fluessig > 0.5 ? 3.4 : 3.2);
        }
        const sp = punktBei(basis);
        spur.setAttribute("cx", sp.x.toFixed(1));
        spur.setAttribute("cy", sp.y.toFixed(1));
        fluegel.setAttribute("transform", `translate(80 80) rotate(${(t * 360 * 24) % 360})`);
        const puls = 0.55 + 0.45 * Math.sin(t * Math.PI * 2 * 12);
        waermeAus.forEach((w) => w.setAttribute("opacity", puls.toFixed(2)));
        luftRaus.forEach((w) => w.setAttribute("opacity", (1.1 - puls * 0.6).toFixed(2)));
        luftRein.setAttribute("opacity", (0.5 + puls * 0.5).toFixed(2));
      };
    }
  });
}
