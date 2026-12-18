// app/js/simulationen/labor/uebersetzung.js – Zahnradübersetzung live (Claude, v0.11)
import { erstelleLabor } from "./rahmen.js";

const MODUL = 3.2; // px pro Zahn (Teilkreisdurchmesser = z · Modul)
const zahl = (x, n) => x.toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });

function zahnradPfad(z) {
  const r = (z * MODUL) / 2;
  const ra = r + MODUL * 0.9;
  const rf = r - MODUL * 1.1;
  const schritt = (Math.PI * 2) / z;
  let d = "";
  for (let i = 0; i < z; i += 1) {
    const a = i * schritt;
    const p = [
      [rf, a - schritt * 0.5], [rf, a - schritt * 0.28], [ra, a - schritt * 0.14],
      [ra, a + schritt * 0.14], [rf, a + schritt * 0.28]
    ];
    p.forEach(([rr, w], k) => {
      d += `${i === 0 && k === 0 ? "M" : "L"}${(rr * Math.cos(w)).toFixed(1)} ${(rr * Math.sin(w)).toFixed(1)}`;
    });
  }
  return `${d}Z`;
}

function rechne(w) {
  const i = w.z2 / w.z1;
  return { i, n2: w.n1 / i, m2: w.m1 * i };
}

export function starte(container) {
  return erstelleLabor(container, {
    titel: "Labor: Zahnradübersetzung",
    einleitung: "Das linke Zahnrad wird angetrieben (z. B. vom Motor), das rechte treibt ab. Ändere die Zähnezahlen und beobachte Drehzahl und Drehmoment.",
    viewBox: "0 0 360 230",
    regler: [
      { key: "z1", label: "Zähne treibendes Rad z₁", min: 10, max: 40, schritt: 1, wert: 15 },
      { key: "z2", label: "Zähne getriebenes Rad z₂", min: 10, max: 50, schritt: 1, wert: 30 },
      { key: "n1", label: "Antriebsdrehzahl n₁", min: 500, max: 3000, schritt: 100, wert: 1500, einheit: "1/min" },
      { key: "m1", label: "Antriebsmoment M₁", min: 50, max: 300, schritt: 10, wert: 100, einheit: "Nm" }
    ],
    auftraege: [
      { text: "Stelle eine Übersetzung von genau i = 3 ein.", pruefe: (w) => Math.abs(rechne(w).i - 3) < 1e-9 },
      { text: "Erreiche bei n₁ = 2000 1/min eine Abtriebsdrehzahl von 1000 1/min.", pruefe: (w) => w.n1 === 2000 && Math.abs(rechne(w).n2 - 1000) < 0.5 },
      { text: "Stelle eine Übersetzung ins Schnelle ein: Das Abtriebsrad dreht schneller als das Antriebsrad.", pruefe: (w) => w.z2 < w.z1 }
    ],
    hinweisUnten: "Formel: {{i = z_2 / z_1 = n_1 / n_2}}. Verluste durch Reibung sind hier nicht berücksichtigt (Wirkungsgrad 100 %). Die Drehung ist stark verlangsamt dargestellt.",
    aufbau(svg, { el, text }) {
      const g1 = el("g", {}, svg);
      const rad1 = el("path", { fill: "#90caf9", stroke: "#1565c0", "stroke-width": 1.5, "stroke-linejoin": "round" }, g1);
      el("circle", { cx: 0, cy: 0, r: 6, fill: "#1565c0" }, g1);
      el("line", { x1: 0, y1: 0, x2: 0, y2: -16, stroke: "#0d47a1", "stroke-width": 3, "stroke-linecap": "round" }, g1);
      const g2 = el("g", {}, svg);
      const rad2 = el("path", { fill: "#ffcc80", stroke: "#e65100", "stroke-width": 1.5, "stroke-linejoin": "round" }, g2);
      el("circle", { cx: 0, cy: 0, r: 6, fill: "#e65100" }, g2);
      el("line", { x1: 0, y1: 0, x2: 0, y2: -16, stroke: "#bf360c", "stroke-width": 3, "stroke-linecap": "round" }, g2);
      const t1 = text(0, 222, "", { "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#1565c0" }, svg);
      const t2 = text(0, 222, "", { "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#e65100" }, svg);
      const iText = text(180, 16, "", { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#263238" }, svg);

      let z1 = 0, z2 = 0, x1 = 0, x2 = 0, winkel1 = 0, n1 = 0;
      const CY = 118;
      function setze() {
        const w2 = -winkel1 * (z1 / z2) + 180 / z2 + 180;
        g1.setAttribute("transform", `translate(${x1.toFixed(1)} ${CY}) rotate(${winkel1.toFixed(2)})`);
        g2.setAttribute("transform", `translate(${x2.toFixed(1)} ${CY}) rotate(${w2.toFixed(2)})`);
      }
      return {
        zeichne(w) {
          if (w.z1 !== z1) rad1.setAttribute("d", zahnradPfad(w.z1));
          if (w.z2 !== z2) rad2.setAttribute("d", zahnradPfad(w.z2));
          z1 = w.z1; z2 = w.z2; n1 = w.n1;
          const r1 = (z1 * MODUL) / 2, r2 = (z2 * MODUL) / 2;
          const mitte = 180 - (r2 - r1) / 2;
          x1 = mitte - (r1 + r2) / 2;
          x2 = mitte + (r1 + r2) / 2;
          setze();
          const r = rechne(w);
          t1.setAttribute("x", x1.toFixed(1));
          t2.setAttribute("x", x2.toFixed(1));
          t1.textContent = `z₁ = ${z1}`;
          t2.textContent = `z₂ = ${z2}`;
          iText.textContent = `Übersetzung i = ${zahl(r.i, 2)}`;
          let art = "keine Übersetzung (i = 1)";
          if (r.i > 1 + 1e-9) art = "Übersetzung ins Langsame: weniger Drehzahl, mehr Drehmoment";
          else if (r.i < 1 - 1e-9) art = "Übersetzung ins Schnelle: mehr Drehzahl, weniger Drehmoment";
          return {
            messwerte: [
              { label: "Übersetzung i", wert: zahl(r.i, 2) },
              { label: "Abtriebsdrehzahl n₂", wert: `${zahl(r.n2, 0)} 1/min` },
              { label: "Abtriebsmoment M₂", wert: `${zahl(r.m2, 0)} Nm` },
              { label: "Drehrichtung", wert: "umgekehrt" }
            ],
            meldung: art
          };
        },
        animiere(dt) {
          winkel1 += dt * (n1 / 60) * 360 * 0.04; // stark verlangsamt
          winkel1 %= 360 * z2;
          setze();
        }
      };
    }
  });
}
