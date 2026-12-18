// app/js/simulationen/labor/fahrwerk.js – Spur und Sturz einstellen (Claude, v0.11)
import { erstelleLabor } from "./rahmen.js";

const SPUR_SOLL = [0, 0.15]; // Beispielwerte je Rad in Grad
const STURZ_SOLL = [-1.2, -0.2];
const UEBERTREIBUNG = 10;

const zahl = (x, n) => (x > 0 ? "+" : "") + x.toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
const imSoll = (x, [a, b]) => x >= a - 1e-9 && x <= b + 1e-9;
const klemme = (x) => Math.max(0, Math.min(1, x));

function verschleiss(spur, sturz) {
  return {
    aussen: klemme(Math.max(0, spur - SPUR_SOLL[1]) / 0.25 + Math.max(0, sturz - STURZ_SOLL[1]) / 1.2),
    innen: klemme(Math.max(0, SPUR_SOLL[0] - spur) / 0.25 + Math.max(0, STURZ_SOLL[0] - sturz) / 1.2)
  };
}

function reifenText(v) {
  const t = [];
  if (v.aussen > 0.15) t.push(v.aussen > 0.6 ? "Außenschulter stark abgefahren" : "Außenschulter abgefahren");
  if (v.innen > 0.15) t.push(v.innen > 0.6 ? "Innenschulter stark abgefahren" : "Innenschulter abgefahren");
  return t.length ? t.join(", ") : "gleichmäßig";
}

function auswerten(w) {
  const gesamt = w.spurL + w.spurR;
  const lenk = (w.spurL - w.spurR) / 2; // > 0: Räder ziehen gemeinsam nach rechts
  const zug = w.sturzL - w.sturzR; // zieht zur Seite mit mehr positivem Sturz
  return {
    gesamt,
    lenk,
    zug,
    vl: verschleiss(w.spurL, w.sturzL),
    vr: verschleiss(w.spurR, w.sturzR),
    alleImSoll: imSoll(w.spurL, SPUR_SOLL) && imSoll(w.spurR, SPUR_SOLL) && imSoll(w.sturzL, STURZ_SOLL) && imSoll(w.sturzR, STURZ_SOLL)
  };
}

export function starte(container) {
  return erstelleLabor(container, {
    titel: "Labor: Spur und Sturz an der Vorderachse",
    einleitung: "Kundenauto mit Beschwerde: Lenkrad steht schief, ein Vorderreifen ist einseitig abgefahren. Stell die Fahrwerkswinkel ein und beobachte, was passiert.",
    viewBox: "0 0 360 300",
    regler: [
      { key: "spurL", label: "Einzelspur vorn links", min: -0.5, max: 0.5, schritt: 0.05, wert: 0.35, einheit: "°", dezimal: 2 },
      { key: "spurR", label: "Einzelspur vorn rechts", min: -0.5, max: 0.5, schritt: 0.05, wert: 0.05, einheit: "°", dezimal: 2 },
      { key: "sturzL", label: "Sturz vorn links", min: -3, max: 1.5, schritt: 0.1, wert: -0.7, einheit: "°", dezimal: 1 },
      { key: "sturzR", label: "Sturz vorn rechts", min: -3, max: 1.5, schritt: 0.1, wert: -0.7, einheit: "°", dezimal: 1 }
    ],
    auftraege: [
      { text: "Bring alle vier Werte in den Sollbereich.", pruefe: (w) => auswerten(w).alleImSoll },
      { text: "Erzeuge starken Verschleiß an der Innenschulter vorn rechts.", pruefe: (w) => auswerten(w).vr.innen > 0.6 },
      { text: "Gesamtspur im Soll (0,00° bis +0,30°), aber das Lenkrad steht schief – stell das ein.", pruefe: (w) => { const a = auswerten(w); return a.gesamt >= -1e-9 && a.gesamt <= 0.3 + 1e-9 && Math.abs(a.lenk) >= 0.1; } }
    ],
    hinweisUnten: "Beispiel-Sollwerte: Einzelspur 0,00° bis +0,15° (Vorspur positiv), Sturz −1,2° bis −0,2°. Echte Sollwerte immer aus den Herstellerdaten. Die Winkel im Bild sind 10-fach übertrieben.",
    aufbau(svg, { el, text }) {
      // ---------- Draufsicht ----------
      text(180, 16, "Draufsicht", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#455a64" }, svg);
      el("path", { d: "M180 30 L180 22", stroke: "#90a4ae", "stroke-width": 2 }, svg);
      text(196, 32, "Fahrtrichtung ↑", { "font-size": 9, fill: "#78909c" }, svg);
      el("rect", { x: 118, y: 44, width: 124, height: 84, rx: 18, fill: "#eceff1", stroke: "#b0bec5" }, svg);
      el("line", { x1: 88, y1: 86, x2: 272, y2: 86, stroke: "#546e7a", "stroke-width": 4 }, svg);
      const lenkrad = el("g", {}, svg);
      el("circle", { cx: 0, cy: 0, r: 15, fill: "none", stroke: "#37474f", "stroke-width": 4 }, lenkrad);
      el("line", { x1: -15, y1: 0, x2: 15, y2: 0, stroke: "#37474f", "stroke-width": 3 }, lenkrad);
      el("line", { x1: 0, y1: 0, x2: 0, y2: 15, stroke: "#37474f", "stroke-width": 3 }, lenkrad);
      el("rect", { x: -3, y: -17, width: 6, height: 6, fill: "#d32f2f" }, lenkrad);
      const lenkText = text(180, 140, "", { "text-anchor": "middle", "font-size": 9.5, "font-weight": 700 }, svg);

      const radOben = (cx, aussenLinks) => {
        const g = el("g", {}, svg);
        el("rect", { x: -10, y: -30, width: 20, height: 60, rx: 4, fill: "#37474f" }, g);
        for (let y = -24; y <= 24; y += 8) el("line", { x1: -6, y1: y, x2: 6, y2: y, stroke: "#607d8b", "stroke-width": 2 }, g);
        const links = el("rect", { x: -10, y: -30, width: 7, height: 60, rx: 3, fill: "#ff7043", opacity: 0 }, g);
        const rechts = el("rect", { x: 3, y: -30, width: 7, height: 60, rx: 3, fill: "#ff7043", opacity: 0 }, g);
        const achse = el("line", { x1: 0, y1: -42, x2: 0, y2: 42, stroke: "#1e88e5", "stroke-width": 1.5, "stroke-dasharray": "4 3" }, g);
        return { g, cx, aussen: aussenLinks ? links : rechts, innen: aussenLinks ? rechts : links, achse };
      };
      const obenL = radOben(80, true);
      const obenR = radOben(280, false);
      text(80, 128, "VL", { "text-anchor": "middle", "font-size": 10, "font-weight": 700 }, svg);
      text(280, 128, "VR", { "text-anchor": "middle", "font-size": 10, "font-weight": 700 }, svg);
      text(80, 140, "", { "text-anchor": "middle", "font-size": 9 }, svg);

      // ---------- Ansicht von vorn ----------
      el("line", { x1: 8, y1: 160, x2: 352, y2: 160, stroke: "#eceff1", "stroke-width": 2 }, svg);
      text(180, 178, "Ansicht von vorn (linkes Rad erscheint rechts)", { "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#455a64" }, svg);
      el("line", { x1: 20, y1: 284, x2: 340, y2: 284, stroke: "#8d6e63", "stroke-width": 3 }, svg);
      el("path", { d: "M120 250 L120 216 Q180 196 240 216 L240 250 Z", fill: "#eceff1", stroke: "#b0bec5" }, svg);
      const radVorn = (fussX) => {
        const g = el("g", {}, svg);
        el("rect", { x: -11, y: -84, width: 22, height: 84, rx: 5, fill: "#37474f" }, g);
        el("rect", { x: -5, y: -60, width: 10, height: 36, rx: 2, fill: "#90a4ae" }, g);
        el("line", { x1: 0, y1: -100, x2: 0, y2: 0, stroke: "#1e88e5", "stroke-width": 1.5, "stroke-dasharray": "4 3" }, g);
        el("line", { x1: fussX, y1: 184, x2: fussX, y2: 284, stroke: "#b0bec5", "stroke-width": 1, "stroke-dasharray": "2 3" }, svg);
        return { g, fussX };
      };
      const vornR = radVorn(80); // VR erscheint links im Bild
      const vornL = radVorn(280);
      text(80, 298, "VR", { "text-anchor": "middle", "font-size": 10, "font-weight": 700 }, svg);
      text(280, 298, "VL", { "text-anchor": "middle", "font-size": 10, "font-weight": 700 }, svg);
      const sturzTextR = text(116, 200, "", { "text-anchor": "start", "font-size": 9.5, fill: "#1e88e5", "font-weight": 700 }, svg);
      const sturzTextL = text(244, 200, "", { "text-anchor": "end", "font-size": 9.5, fill: "#1e88e5", "font-weight": 700 }, svg);
      const spurTextL = text(42, 56, "", { "text-anchor": "middle", "font-size": 9.5, fill: "#1e88e5", "font-weight": 700 }, svg);
      const spurTextR = text(318, 56, "", { "text-anchor": "middle", "font-size": 9.5, fill: "#1e88e5", "font-weight": 700 }, svg);

      return {
        zeichne(w) {
          const a = auswerten(w);
          // Draufsicht: Vorspur = Radvorderseite zeigt nach innen
          obenL.g.setAttribute("transform", `translate(80 86) rotate(${(w.spurL * UEBERTREIBUNG).toFixed(2)})`);
          obenR.g.setAttribute("transform", `translate(280 86) rotate(${(-w.spurR * UEBERTREIBUNG).toFixed(2)})`);
          for (const [rad, v] of [[obenL, a.vl], [obenR, a.vr]]) {
            rad.aussen.setAttribute("opacity", (v.aussen * 0.9).toFixed(2));
            rad.innen.setAttribute("opacity", (v.innen * 0.9).toFixed(2));
          }
          spurTextL.textContent = `${zahl(w.spurL, 2)}°`;
          spurTextR.textContent = `${zahl(w.spurR, 2)}°`;
          // Lenkrad: Fahrer muss gegenlenken
          const lenkWinkel = -a.lenk * 60;
          lenkrad.setAttribute("transform", `translate(180 86) rotate(${lenkWinkel.toFixed(1)})`);
          let lenkMeldung = "Lenkrad gerade";
          if (Math.abs(a.lenk) >= 0.05) lenkMeldung = a.lenk > 0 ? "Lenkrad steht nach links verdreht" : "Lenkrad steht nach rechts verdreht";
          lenkText.textContent = lenkMeldung;
          lenkText.setAttribute("fill", Math.abs(a.lenk) >= 0.05 ? "#c62828" : "#2e7d32");

          // Vorderansicht: negativer Sturz = oben nach innen (zur Bildmitte)
          vornL.g.setAttribute("transform", `translate(280 284) rotate(${(w.sturzL * UEBERTREIBUNG).toFixed(2)})`);
          vornR.g.setAttribute("transform", `translate(80 284) rotate(${(-w.sturzR * UEBERTREIBUNG).toFixed(2)})`);
          sturzTextL.textContent = `Sturz ${zahl(w.sturzL, 1)}°`;
          sturzTextR.textContent = `Sturz ${zahl(w.sturzR, 1)}°`;

          let zug = "fährt geradeaus";
          if (Math.abs(a.zug) >= 0.5) zug = a.zug > 0 ? "zieht nach links" : "zieht nach rechts";
          const gesamtOk = a.gesamt >= -1e-9 && a.gesamt <= 0.3 + 1e-9;
          const st = (ok) => (ok ? "gut" : "warnung");
          return {
            messwerte: [
              { label: "Gesamtspur", wert: `${zahl(a.gesamt, 2)}°`, status: st(gesamtOk) },
              { label: "Lenkrad", wert: lenkMeldung.replace("Lenkrad ", ""), status: st(Math.abs(a.lenk) < 0.05) },
              { label: "Auto", wert: zug, status: st(Math.abs(a.zug) < 0.5) },
              { label: "Reifen VL", wert: reifenText(a.vl), status: st(a.vl.aussen <= 0.15 && a.vl.innen <= 0.15) },
              { label: "Reifen VR", wert: reifenText(a.vr), status: st(a.vr.aussen <= 0.15 && a.vr.innen <= 0.15) }
            ],
            meldung: a.alleImSoll ? "Alle Werte im Sollbereich – Fahrwerk in Ordnung." : "Mindestens ein Wert liegt außerhalb des Sollbereichs.",
            meldungStatus: a.alleImSoll ? "gut" : "warnung"
          };
        }
      };
    }
  });
}
