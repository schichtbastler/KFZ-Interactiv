// app/js/simulationen/labor/spannungsfall.js – Spannungsfall an korrodierter Masse (Claude, v0.11)
import { erstelleLabor } from "./rahmen.js";

const U_BATT = 12;
const R_LAMPE = (12 * 12) / 21; // 21-W-Lampe, vereinfacht als fester Widerstand
const R_LEITUNG = 0.05;

const zahl = (x, n) => x.toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });

function rechne(w) {
  const I = w.schalter ? U_BATT / (R_LAMPE + R_LEITUNG + w.rue) : 0;
  return { I, uLampe: I * R_LAMPE, uMasse: I * w.rue, p: I * I * R_LAMPE };
}

export function starte(container) {
  return erstelleLabor(container, {
    titel: "Labor: Spannungsfall an der Masse",
    einleitung: "Eine Bremsleuchte (21 W) hängt an einer korrodierten Masseverbindung. Verändere den Übergangswiderstand und beobachte Lampe und Messgeräte.",
    viewBox: "0 0 360 250",
    regler: [
      { key: "rue", label: "Übergangswiderstand an der Masse", min: 0, max: 5, schritt: 0.05, wert: 0, einheit: "Ω", dezimal: 2 },
      { key: "schalter", label: "Verbraucher eingeschaltet (Bremspedal getreten)", typ: "schalter", wert: true }
    ],
    auftraege: [
      { text: "Stelle den Übergangswiderstand so ein, dass an der Lampe weniger als 10 V anliegen.", pruefe: (w) => w.schalter && rechne(w).uLampe < 10 },
      { text: "Mach die Lampe so dunkel, dass sie höchstens noch die halbe Leistung (10,5 W) hat.", pruefe: (w) => w.schalter && rechne(w).p <= 10.5 },
      { text: "Lass den Übergangswiderstand hoch und schalte den Verbraucher aus. Was zeigt V2 jetzt?", pruefe: (w) => !w.schalter && w.rue >= 1 }
    ],
    hinweisUnten: "Vereinfachung: Der Lampenwiderstand ist hier fest (in Wirklichkeit ist der Glühfaden ein Kaltleiter). Zulässige Spannungsfälle immer nach Herstellervorgabe.",
    aufbau(svg, { el, text }) {
      // Leitungen
      const draht = (d) => el("path", { d, fill: "none", stroke: "#37474f", "stroke-width": 3, "stroke-linejoin": "round" }, svg);
      draht("M40 70 L40 30 L150 30");
      draht("M182 30 L260 30 L260 70");
      draht("M260 130 L260 170");
      draht("M260 206 L260 220 L40 220 L40 120");

      // Batterie
      el("rect", { x: 18, y: 70, width: 44, height: 50, rx: 4, fill: "#eceff1", stroke: "#37474f", "stroke-width": 2 }, svg);
      el("line", { x1: 26, y1: 86, x2: 54, y2: 86, stroke: "#c62828", "stroke-width": 4 }, svg);
      el("line", { x1: 32, y1: 98, x2: 48, y2: 98, stroke: "#37474f", "stroke-width": 4 }, svg);
      text(68, 112, "12 V", { "text-anchor": "start", "font-size": 11, "font-weight": 700 }, svg);
      text(68, 98, "Batterie", { "font-size": 10, fill: "#455a64" }, svg);

      // Schalter
      el("circle", { cx: 150, cy: 30, r: 3.5, fill: "#37474f" }, svg);
      el("circle", { cx: 182, cy: 30, r: 3.5, fill: "#37474f" }, svg);
      const schalterArm = el("line", { x1: 150, y1: 30, stroke: "#37474f", "stroke-width": 3, "stroke-linecap": "round" }, svg);
      text(166, 50, "Schalter", { "text-anchor": "middle", "font-size": 10, fill: "#455a64" }, svg);

      // Lampe
      const schein = el("circle", { cx: 260, cy: 100, r: 30, fill: "#ffeb3b" }, svg);
      el("circle", { cx: 260, cy: 100, r: 18, fill: "#fff", stroke: "#37474f", "stroke-width": 2.5 }, svg);
      el("path", { d: "M247 87 L273 113 M273 87 L247 113", stroke: "#37474f", "stroke-width": 2.5 }, svg);
      el("line", { x1: 260, y1: 70, x2: 260, y2: 82, stroke: "#37474f", "stroke-width": 3 }, svg);
      el("line", { x1: 260, y1: 118, x2: 260, y2: 130, stroke: "#37474f", "stroke-width": 3 }, svg);
      text(226, 74, "21 W", { "text-anchor": "end", "font-size": 10, fill: "#455a64" }, svg);

      // Masseverbindung (korrodiert)
      const masse = el("rect", { x: 246, y: 170, width: 28, height: 36, rx: 3, stroke: "#5d4037", "stroke-width": 2 }, svg);
      const rostPunkte = [];
      for (const [x, y] of [[252, 178], [266, 184], [256, 194], [268, 200], [250, 200]]) rostPunkte.push(el("circle", { cx: x, cy: y, r: 3, fill: "#bf360c" }, svg));
      text(226, 186, "Masse-", { "text-anchor": "end", "font-size": 10, fill: "#455a64" }, svg);
      text(226, 198, "punkt", { "text-anchor": "end", "font-size": 10, fill: "#455a64" }, svg);

      // Spannungsmesser
      const voltmeter = (cx, cy, name, y1, y2) => {
        const linie = { fill: "none", stroke: "#7e57c2", "stroke-width": 1.5, "stroke-dasharray": "4 3" };
        el("path", { d: `M${cx - 26} ${cy - 9} L290 ${cy - 9} L290 ${y1} L263 ${y1}`, ...linie }, svg);
        el("path", { d: `M${cx - 26} ${cy + 9} L294 ${cy + 9} L294 ${y2} L263 ${y2}`, ...linie }, svg);
        el("circle", { cx: 262, cy: y1, r: 2.5, fill: "#7e57c2" }, svg);
        el("circle", { cx: 262, cy: y2, r: 2.5, fill: "#7e57c2" }, svg);
        el("rect", { x: cx - 26, y: cy - 18, width: 52, height: 36, rx: 6, fill: "#ede7f6", stroke: "#7e57c2", "stroke-width": 2 }, svg);
        text(cx, cy - 5, name, { "text-anchor": "middle", "font-size": 9, "font-weight": 700, fill: "#5e35b1" }, svg);
        return text(cx, cy + 10, "", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#263238" }, svg);
      };
      const v1 = voltmeter(328, 100, "V1 Lampe", 70, 130);
      const v2 = voltmeter(328, 188, "V2 Masse", 168, 208);

      // Strompunkte
      const PFAD = [[40, 70], [40, 30], [260, 30], [260, 220], [40, 220], [40, 120]];
      const laengen = [0];
      for (let i = 1; i < PFAD.length; i += 1) laengen.push(laengen[i - 1] + Math.hypot(PFAD[i][0] - PFAD[i - 1][0], PFAD[i][1] - PFAD[i - 1][1]));
      const L = laengen[laengen.length - 1];
      const punkt = (d) => {
        d = ((d % L) + L) % L;
        for (let i = 1; i < PFAD.length; i += 1) if (d <= laengen[i]) {
          const f = (d - laengen[i - 1]) / (laengen[i] - laengen[i - 1]);
          return [PFAD[i - 1][0] + (PFAD[i][0] - PFAD[i - 1][0]) * f, PFAD[i - 1][1] + (PFAD[i][1] - PFAD[i - 1][1]) * f];
        }
        return PFAD[0];
      };
      const punkte = [];
      for (let k = 0; k < 18; k += 1) punkte.push(el("circle", { r: 2.6, fill: "#fbc02d", stroke: "#f57f17" }, svg));
      let weg = 0;
      let strom = 0;
      const setzePunkte = () => punkte.forEach((c, k) => {
        const [x, y] = punkt(weg + (k * L) / punkte.length);
        c.setAttribute("cx", x.toFixed(1));
        c.setAttribute("cy", y.toFixed(1));
        c.setAttribute("opacity", strom > 0 ? 1 : 0);
      });
      setzePunkte();

      return {
        zeichne(w) {
          const r = rechne(w);
          strom = r.I;
          const zu = w.schalter;
          schalterArm.setAttribute("x2", zu ? 182 : 176);
          schalterArm.setAttribute("y2", zu ? 30 : 12);
          schein.setAttribute("opacity", (r.p / 21) * 0.9);
          schein.setAttribute("r", (20 + 14 * (r.p / 21)).toFixed(1));
          const rost = Math.min(1, w.rue / 3);
          masse.setAttribute("fill", `rgb(${Math.round(176 + 40 * rost)}, ${Math.round(190 - 90 * rost)}, ${Math.round(197 - 140 * rost)})`);
          rostPunkte.forEach((p, i) => p.setAttribute("opacity", w.rue > i * 0.6 ? 1 : 0));
          v1.textContent = `${zahl(r.uLampe, 2)} V`;
          v2.textContent = `${zahl(r.uMasse, 2)} V`;
          setzePunkte();

          let meldung = "", status = "gut";
          if (!zu) {
            meldung = w.rue >= 0.5
              ? "Kein Strom – kein Spannungsfall. V2 zeigt 0 V, obwohl die Masse kaputt ist! Darum immer unter Last messen."
              : "Verbraucher aus: Es fließt kein Strom.";
            status = w.rue >= 0.5 ? "warnung" : "gut";
          } else if (r.uMasse >= 1) {
            meldung = "Großer Spannungsfall an der Masse – die Lampe leuchtet deutlich schwächer.";
            status = "schlecht";
          } else if (r.uMasse >= 0.2) {
            meldung = "Spürbarer Spannungsfall an der Masse – Massepunkt reinigen und prüfen.";
            status = "warnung";
          } else {
            meldung = "Masseverbindung in Ordnung – fast die ganze Spannung liegt an der Lampe.";
          }
          return {
            messwerte: [
              { label: "Strom I", wert: `${zahl(r.I, 2)} A` },
              { label: "Spannung an der Lampe (V1)", wert: `${zahl(r.uLampe, 2)} V` },
              { label: "Spannungsfall an der Masse (V2)", wert: `${zahl(r.uMasse, 2)} V`, status: !zu ? (w.rue >= 0.5 ? "warnung" : null) : r.uMasse >= 1 ? "schlecht" : r.uMasse >= 0.2 ? "warnung" : "gut" },
              { label: "Leistung der Lampe", wert: `${zahl(r.p, 1)} W` }
            ],
            meldung,
            meldungStatus: status
          };
        },
        animiere(dt) {
          weg += dt * strom * 26;
          setzePunkte();
        }
      };
    }
  });
}
