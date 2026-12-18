// app/js/fehlerbild.js – Lektionsblock „Finde den Fehler“ (Claude, v0.11)
import { el, text } from "./simulationen/animation/rahmen.js";

// ---------- Zeichenhelfer ----------
function person(g, x, y, { farbe = "#1565c0", helm = false, schuhe = "#37474f", brille = false } = {}) {
  el("circle", { cx: x, cy: y, r: 9, fill: "#ffcc80" }, g);
  if (helm) el("path", { d: `M${x - 10} ${y - 2} Q${x} ${y - 16} ${x + 10} ${y - 2} Z`, fill: "#fdd835" }, g);
  if (brille) el("rect", { x: x - 7, y: y - 3, width: 14, height: 5, rx: 2, fill: "#80deea", stroke: "#006064" }, g);
  el("rect", { x: x - 10, y: y + 10, width: 20, height: 30, rx: 5, fill: farbe }, g);
  el("rect", { x: x - 9, y: y + 38, width: 8, height: 26, fill: farbe }, g);
  el("rect", { x: x + 1, y: y + 38, width: 8, height: 26, fill: farbe }, g);
  el("rect", { x: x - 11, y: y + 62, width: 10, height: 6, rx: 2, fill: schuhe }, g);
  el("rect", { x: x + 1, y: y + 62, width: 10, height: 6, rx: 2, fill: schuhe }, g);
}

function auto(g, x, y, farbe = "#90a4ae") {
  el("path", { d: `M${x} ${y + 30} L${x + 14} ${y + 10} L${x + 46} ${y} L${x + 96} ${y} L${x + 122} ${y + 14} L${x + 140} ${y + 18} L${x + 140} ${y + 38} L${x} ${y + 38} Z`, fill: farbe, stroke: "#455a64", "stroke-width": 1.5 }, g);
  el("path", { d: `M${x + 50} ${y + 5} L${x + 92} ${y + 5} L${x + 112} ${y + 16} L${x + 40} ${y + 16} Z`, fill: "#e1f5fe" }, g);
  el("circle", { cx: x + 30, cy: y + 40, r: 12, fill: "#263238" }, g);
  el("circle", { cx: x + 110, cy: y + 40, r: 12, fill: "#263238" }, g);
  el("circle", { cx: x + 30, cy: y + 40, r: 5, fill: "#b0bec5" }, g);
  el("circle", { cx: x + 110, cy: y + 40, r: 5, fill: "#b0bec5" }, g);
}

// ---------- Szenen ----------
const SZENEN = {
  "werkstatt-sicherheit": {
    titel: "Rundgang durch die Werkstatt",
    aufgabe: "Finde die 5 Sicherheitsmängel in dieser Werkstatt. Tippe sie im Bild an.",
    viewBox: "0 0 360 250",
    zeichne(svg) {
      el("rect", { x: 0, y: 0, width: 360, height: 250, fill: "#f5f7fa" }, svg);
      el("rect", { x: 0, y: 196, width: 360, height: 54, fill: "#cfd8dc" }, svg);
      // Hebebühne mit Auto (korrekt)
      el("rect", { x: 14, y: 70, width: 10, height: 126, fill: "#546e7a" }, svg);
      el("rect", { x: 160, y: 70, width: 10, height: 126, fill: "#546e7a" }, svg);
      el("rect", { x: 24, y: 112, width: 136, height: 6, fill: "#ef6c00" }, svg);
      auto(svg, 22, 66, "#90caf9");
      person(svg, 92, 128, { farbe: "#1565c0", brille: true });
      // Erste-Hilfe-Kasten (in Ordnung)
      el("rect", { x: 196, y: 30, width: 30, height: 24, rx: 3, fill: "#2e7d32" }, svg);
      el("path", { d: "M211 34 L211 50 M203 42 L219 42", stroke: "#fff", "stroke-width": 4 }, svg);
      // Feuerlöscher hinter Reifenstapel (Fehler)
      el("rect", { x: 334, y: 138, width: 14, height: 40, rx: 6, fill: "#d32f2f" }, svg);
      el("rect", { x: 337, y: 130, width: 8, height: 9, fill: "#424242" }, svg);
      el("rect", { x: 310, y: 64, width: 48, height: 22, fill: "#fff", stroke: "#d32f2f", "stroke-width": 2 }, svg);
      text(334, 79, "Feuerlöscher", { "text-anchor": "middle", "font-size": 6.5, fill: "#d32f2f", "font-weight": 700 }, svg);
      for (let i = 0; i < 4; i += 1) el("ellipse", { cx: 338, cy: 188 - i * 14, rx: 19, ry: 7, fill: "#212121", stroke: "#424242" }, svg);
      // Ölpfütze (Fehler)
      el("path", { d: "M100 222 Q120 210 150 216 Q180 222 164 234 Q130 244 100 236 Q86 230 100 222 Z", fill: "#4e342e", opacity: 0.85 }, svg);
      // Druckluftschlauch quer über den Weg (Fehler)
      el("path", { d: "M262 214 Q280 244 310 224 Q330 210 360 230", fill: "none", stroke: "#fbc02d", "stroke-width": 4 }, svg);
      el("rect", { x: 248, y: 204, width: 16, height: 16, rx: 3, fill: "#757575" }, svg);
      // Zigarette neben Benzinkanister (Fehler)
      el("rect", { x: 16, y: 204, width: 26, height: 34, rx: 3, fill: "#c62828" }, svg);
      text(29, 225, "Benzin", { "text-anchor": "middle", "font-size": 7, fill: "#fff", "font-weight": 700 }, svg);
      el("rect", { x: 46, y: 233, width: 14, height: 3, fill: "#fafafa", stroke: "#bdbdbd", "stroke-width": 0.5 }, svg);
      el("rect", { x: 58, y: 233, width: 3, height: 3, fill: "#ff5722" }, svg);
      el("path", { d: "M60 230 q-4 -6 0 -12 q4 -6 0 -12", fill: "none", stroke: "#9e9e9e", "stroke-width": 1.5 }, svg);
      // Auto nur auf Rangierwagenheber, Beine schauen heraus (Fehler)
      auto(svg, 176, 140, "#a5d6a7");
      el("path", { d: "M222 186 L244 186 L240 196 L226 196 Z", fill: "#e53935" }, svg);
      el("rect", { x: 186, y: 188, width: 26, height: 6, rx: 2, fill: "#1565c0" }, svg);
      el("rect", { x: 176, y: 188, width: 10, height: 6, rx: 2, fill: "#37474f" }, svg);
    },
    fehler: [
      { x: 338, y: 160, r: 26, titel: "Feuerlöscher zugestellt", text: "Feuerlöscher und Fluchtwege müssen immer frei zugänglich sein. Im Brandfall zählt jede Sekunde." },
      { x: 132, y: 228, r: 30, titel: "Ölpfütze auf dem Boden", text: "Ausgelaufenes Öl sofort mit Bindemittel aufnehmen und richtig entsorgen – Rutschgefahr und Umweltschaden." },
      { x: 308, y: 226, r: 26, titel: "Druckluftschlauch als Stolperfalle", text: "Schläuche und Kabel nicht quer über Laufwege legen. Nach Gebrauch aufrollen." },
      { x: 40, y: 222, r: 24, titel: "Rauchen neben Kraftstoff", text: "Benzindämpfe sind leicht entzündlich. In der Werkstatt gilt Rauchverbot – vor allem in der Nähe von Kraftstoff." },
      { x: 200, y: 186, r: 26, titel: "Unter einem Auto nur auf dem Wagenheber", text: "Ein Wagenheber ist nur zum Anheben da. Bevor du unter ein Fahrzeug gehst, immer geeignete Unterstellböcke setzen." }
    ],
    inOrdnung: [
      { x: 92, y: 140, r: 40, text: "Fahrzeug sicher auf der Hebebühne, Kollege trägt Schutzbrille – in Ordnung." },
      { x: 211, y: 42, r: 20, text: "Erste-Hilfe-Kasten gut sichtbar an der Wand – in Ordnung." }
    ]
  },

  "multimeter-falsch": {
    titel: "Spannung an der Lampe messen",
    aufgabe: "Ein Azubi will die Spannung an der Lampe messen. Finde die 3 Fehler an seinem Messaufbau.",
    viewBox: "0 0 360 250",
    zeichne(svg) {
      el("rect", { x: 0, y: 0, width: 360, height: 250, fill: "#ffffff" }, svg);
      // Stromkreis
      el("path", { d: "M40 60 L40 30 L250 30 L250 70 M250 130 L250 170 L40 170 L40 110", fill: "none", stroke: "#37474f", "stroke-width": 3 }, svg);
      el("rect", { x: 22, y: 60, width: 36, height: 50, rx: 4, fill: "#eceff1", stroke: "#37474f", "stroke-width": 2 }, svg);
      text(40, 92, "12 V", { "text-anchor": "middle", "font-size": 10, "font-weight": 700 }, svg);
      el("circle", { cx: 250, cy: 100, r: 18, fill: "#fff59d", stroke: "#37474f", "stroke-width": 2.5 }, svg);
      el("path", { d: "M237 87 L263 113 M263 87 L237 113", stroke: "#37474f", "stroke-width": 2.5 }, svg);
      el("line", { x1: 250, y1: 70, x2: 250, y2: 82, stroke: "#37474f", "stroke-width": 3 }, svg);
      el("line", { x1: 250, y1: 118, x2: 250, y2: 130, stroke: "#37474f", "stroke-width": 3 }, svg);
      // Multimeter
      el("rect", { x: 96, y: 56, width: 100, height: 160, rx: 10, fill: "#fdd835", stroke: "#f9a825", "stroke-width": 2 }, svg);
      el("rect", { x: 106, y: 66, width: 80, height: 30, rx: 4, fill: "#c5e1a5" }, svg);
      text(180, 88, "0L", { "text-anchor": "end", "font-size": 18, "font-weight": 700, fill: "#263238" }, svg);
      el("circle", { cx: 146, cy: 136, r: 24, fill: "#424242" }, svg);
      const stellungen = [["V⎓", -60], ["V~", -25], ["Ω", 15], ["A", 55]];
      for (const [t, w] of stellungen) {
        const rad = ((w - 90) * Math.PI) / 180;
        text(146 + 34 * Math.cos(rad), 140 + 34 * Math.sin(rad), t, { "text-anchor": "middle", "font-size": 9, "font-weight": 700, fill: "#263238" }, svg);
      }
      el("line", { x1: 146, y1: 136, x2: 146 + 20 * Math.cos(((15 - 90) * Math.PI) / 180), y2: 136 + 20 * Math.sin(((15 - 90) * Math.PI) / 180), stroke: "#fff", "stroke-width": 4, "stroke-linecap": "round" }, svg);
      // Buchsen: 10A | COM | VΩ
      const buchsen = [["10A", 116], ["COM", 146], ["VΩ", 176]];
      for (const [t, x] of buchsen) {
        el("circle", { cx: x, cy: 192, r: 7, fill: "#212121" }, svg);
        text(x, 210, t, { "text-anchor": "middle", "font-size": 8, "font-weight": 700, fill: "#263238" }, svg);
      }
      // Messleitungen: rot in 10A (Fehler), schwarz in COM
      el("path", { d: "M116 192 Q100 240 210 236 Q290 232 286 160 L286 74 L256 74", fill: "none", stroke: "#d32f2f", "stroke-width": 3 }, svg);
      el("path", { d: "M146 192 Q150 236 230 228 Q300 222 300 140 L300 128 L258 128", fill: "none", stroke: "#212121", "stroke-width": 3 }, svg);
      // beschädigte Isolierung (Fehler)
      el("rect", { x: 280, y: 150, width: 12, height: 14, fill: "#ffb74d" }, svg);
      el("path", { d: "M282 152 L290 162 M290 152 L282 162", stroke: "#bf360c", "stroke-width": 1 }, svg);
      text(320, 200, "Messleitungen", { "text-anchor": "middle", "font-size": 8.5, fill: "#455a64" }, svg);
    },
    fehler: [
      { x: 160, y: 118, r: 22, titel: "Drehschalter auf Ω statt auf V⎓", text: "Für eine Gleichspannung im Bordnetz muss V⎓ eingestellt sein. Widerstand misst man nur im spannungsfreien Stromkreis – unter Spannung kann das Messgerät Schaden nehmen." },
      { x: 116, y: 194, r: 14, titel: "Rote Messleitung in der 10-A-Buchse", text: "Für Spannungsmessungen gehört die rote Leitung in die V/Ω-Buchse. In der A-Buchse ist das Messgerät fast ein Kurzschluss – parallel zur Lampe angeschlossen fließt ein sehr hoher Strom." },
      { x: 286, y: 157, r: 16, titel: "Beschädigte Isolierung der Messleitung", text: "Messleitungen mit blanker Stelle sofort aussortieren. Es droht ein Kurzschluss oder – bei höheren Spannungen – ein Stromschlag." }
    ],
    inOrdnung: [
      { x: 146, y: 194, r: 12, text: "Schwarze Leitung in COM – richtig." },
      { x: 270, y: 100, r: 24, text: "Messung parallel zur Lampe – für eine Spannungsmessung richtig." }
    ]
  },

  "airbag-lagerung": {
    titel: "Ausgebautes Airbag-Modul",
    aufgabe: "Ein Lenkrad-Airbag wurde ausgebaut. Finde die 3 Fehler im Umgang damit.",
    viewBox: "0 0 360 250",
    zeichne(svg) {
      el("rect", { x: 0, y: 0, width: 360, height: 250, fill: "#f5f7fa" }, svg);
      el("rect", { x: 0, y: 200, width: 360, height: 50, fill: "#cfd8dc" }, svg);
      // Werkbank
      el("rect", { x: 20, y: 120, width: 220, height: 12, fill: "#8d6e63" }, svg);
      el("rect", { x: 30, y: 132, width: 10, height: 68, fill: "#6d4c41" }, svg);
      el("rect", { x: 220, y: 132, width: 10, height: 68, fill: "#6d4c41" }, svg);
      // Airbag-Modul mit Prallseite nach unten (Fehler): Gehäuse/Stecker oben sichtbar
      el("path", { d: "M60 120 L60 104 Q90 92 120 104 L120 120 Z", fill: "#424242" }, svg);
      el("rect", { x: 84, y: 92, width: 12, height: 8, fill: "#fdd835" }, svg);
      text(90, 88, "Stecker", { "text-anchor": "middle", "font-size": 8, fill: "#455a64" }, svg);
      // Winkelschleifer mit Funken daneben (Fehler)
      el("rect", { x: 160, y: 104, width: 50, height: 12, rx: 4, fill: "#1565c0" }, svg);
      el("circle", { cx: 156, cy: 110, r: 10, fill: "#9e9e9e" }, svg);
      for (const [dx, dy] of [[-14, -8], [-18, 2], [-12, 10], [-22, -2]]) el("line", { x1: 150, y1: 110, x2: 150 + dx, y2: 110 + dy, stroke: "#ff9800", "stroke-width": 2 }, svg);
      // Multimeter misst am Airbag-Stecker (Fehler)
      el("rect", { x: 270, y: 70, width: 56, height: 84, rx: 8, fill: "#fdd835", stroke: "#f9a825", "stroke-width": 2 }, svg);
      el("rect", { x: 278, y: 78, width: 40, height: 20, rx: 3, fill: "#c5e1a5" }, svg);
      text(314, 93, "2,1Ω", { "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#263238" }, svg);
      el("path", { d: "M286 154 Q260 190 200 170 Q140 150 92 100", fill: "none", stroke: "#d32f2f", "stroke-width": 2.5 }, svg);
      el("path", { d: "M306 154 Q290 200 210 182 Q130 164 88 100", fill: "none", stroke: "#212121", "stroke-width": 2.5 }, svg);
      // Warnschild am Schrank (in Ordnung)
      el("rect", { x: 260, y: 170, width: 80, height: 30, fill: "#eceff1", stroke: "#90a4ae" }, svg);
      text(300, 189, "Gefahrstoffschrank", { "text-anchor": "middle", "font-size": 7.5, fill: "#455a64" }, svg);
      el("path", { d: "M300 20 L316 48 L284 48 Z", fill: "#fdd835", stroke: "#212121", "stroke-width": 1.5 }, svg);
      text(300, 44, "!", { "text-anchor": "middle", "font-size": 14, "font-weight": 700 }, svg);
    },
    fehler: [
      { x: 90, y: 112, r: 24, titel: "Prallseite liegt unten", text: "Ausgebaute Airbag-Module immer mit der Prallseite (Polsterseite) nach oben ablegen. Löst das Modul aus, schleudert es sonst wie ein Geschoss hoch." },
      { x: 160, y: 110, r: 24, titel: "Funkenflug direkt daneben", text: "Airbag-Module von Hitze, Funken und offenem Feuer fernhalten. Pyrotechnik kann durch Wärme auslösen." },
      { x: 298, y: 110, r: 30, titel: "Widerstandsmessung am Airbag", text: "An Airbag-Zündkreisen niemals mit dem Multimeter messen – der Messstrom kann den Zünder auslösen. Prüfen nur mit dem Diagnosetester nach Herstellervorgabe." }
    ],
    inOrdnung: [
      { x: 300, y: 185, r: 30, text: "Ein abschließbarer Schrank für pyrotechnische Teile nach Herstellervorgabe – in Ordnung." },
      { x: 300, y: 36, r: 16, text: "Warnzeichen – in Ordnung." }
    ]
  }
};

export const FEHLERBILD_SZENEN = Object.keys(SZENEN);

export function erstelleFehlerbild(block) {
  const szene = SZENEN[block && block.szene];
  if (!szene) return null;

  const karte = document.createElement("section");
  karte.className = "karte fehlerbild-karte";
  karte.setAttribute("aria-label", `Finde den Fehler: ${block.titel || szene.titel}`);
  const kopf = document.createElement("h3");
  kopf.className = "anim-titel";
  kopf.textContent = `Finde den Fehler: ${block.titel || szene.titel}`;
  const aufgabe = document.createElement("p");
  aufgabe.className = "fehlerbild-aufgabe";
  aufgabe.textContent = block.aufgabe || szene.aufgabe;

  const buehne = document.createElement("div");
  buehne.className = "anim-buehne fehlerbild-buehne";
  const svg = el("svg", { viewBox: szene.viewBox, class: "anim-svg fehlerbild-svg", role: "group", "aria-label": `Bild: ${szene.titel}. Tippe auf Stellen, die du für falsch hältst – oder wähle sie mit der Tab-Taste und bestätige mit Enter.` });
  const [, , vbBreite, vbHoehe] = String(szene.viewBox).split(/\s+/).map(Number);
  buehne.append(svg);
  szene.zeichne(svg);
  const markenEbene = el("g", {}, svg);

  const zaehler = document.createElement("p");
  zaehler.className = "fehlerbild-zaehler";
  const meldung = document.createElement("p");
  meldung.className = "fehlerbild-meldung";
  meldung.setAttribute("aria-live", "polite");
  const liste = document.createElement("ol");
  liste.className = "fehlerbild-liste";
  const aufloesen = document.createElement("button");
  aufloesen.type = "button";
  aufloesen.className = "knopf";
  aufloesen.textContent = "Alle Fehler zeigen";

  karte.append(kopf, aufgabe, buehne, zaehler, meldung, liste, aufloesen);

  const gefunden = new Set();
  let fehlversuche = 0;
  const gesamt = szene.fehler.length;

  function aktualisiereZaehler() {
    zaehler.textContent = `${gefunden.size} von ${gesamt} Fehlern gefunden`;
    if (gefunden.size === gesamt) {
      zaehler.textContent += fehlversuche === 0 ? " – perfekt, ohne Fehlgriff!" : " – alle gefunden!";
      aufloesen.style.display = "none";
    }
  }

  function markiere(i, aufgedeckt = false) {
    if (gefunden.has(i)) return;
    gefunden.add(i);
    const f = szene.fehler[i];
    // Kreis und Nummer im Bild halten (nichts am Rand abschneiden, v0.14.1)
    const rand = 11;
    const r = Math.min(f.r, f.x - 2, vbBreite - f.x - 2, f.y - 2, vbHoehe - f.y - 2);
    const radius = Math.max(r, 12);
    const cx = Math.min(Math.max(f.x, radius + 2), vbBreite - radius - 2);
    const cy = Math.min(Math.max(f.y, radius + 2), vbHoehe - radius - 2);
    const bx = Math.min(Math.max(cx + radius * 0.7, rand), vbBreite - rand);
    const by = Math.min(Math.max(cy - radius * 0.7, rand), vbHoehe - rand);
    el("circle", { cx, cy, r: radius, fill: "none", stroke: aufgedeckt ? "#ef6c00" : "#2e7d32", "stroke-width": 3, "stroke-dasharray": aufgedeckt ? "6 4" : null }, markenEbene);
    el("circle", { cx: bx, cy: by, r: 9, fill: aufgedeckt ? "#ef6c00" : "#2e7d32" }, markenEbene);
    text(bx, by + 4, String(gefunden.size), { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#fff" }, markenEbene);
    const li = document.createElement("li");
    const t = document.createElement("strong");
    t.textContent = f.titel;
    const p = document.createElement("span");
    p.textContent = ` – ${f.text}`;
    li.append(t, p);
    if (aufgedeckt) li.classList.add("aufgedeckt");
    liste.append(li);
    aktualisiereZaehler();
  }

  function punktImBild(ereignis) {
    const pt = svg.createSVGPoint();
    pt.x = ereignis.clientX;
    pt.y = ereignis.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    return pt.matrixTransform(ctm.inverse());
  }

  function pruefePunkt(p) {
    const naechster = (zonen) => {
      let best = -1, bestD = Infinity;
      zonen.forEach((z, i) => {
        const d = Math.hypot(p.x - z.x, p.y - z.y);
        if (d <= z.r + 6 && d < bestD) { best = i; bestD = d; }
      });
      return best;
    };
    const i = naechster(szene.fehler);
    if (i >= 0) {
      if (gefunden.has(i)) {
        meldung.textContent = `Schon gefunden: ${szene.fehler[i].titel}.`;
      } else {
        markiere(i);
        meldung.textContent = `Gefunden: ${szene.fehler[i].titel}.`;
      }
      meldung.className = "fehlerbild-meldung labor-status-gut";
      return;
    }
    const k = naechster(szene.inOrdnung || []);
    fehlversuche += 1;
    meldung.textContent = k >= 0 ? szene.inOrdnung[k].text : "Hier ist alles in Ordnung – such weiter.";
    meldung.className = "fehlerbild-meldung";
  }

  svg.addEventListener("click", (ereignis) => {
    const p = punktImBild(ereignis);
    if (p) pruefePunkt(p);
  });

  // Tastatur und Screenreader: alle Bildstellen (Fehler und „in Ordnung“) als
  // Schaltflächen, von links oben nach rechts unten – verrät nicht, welche falsch sind (v0.14.1)
  const stellen = [...szene.fehler, ...(szene.inOrdnung || [])]
    .map((z) => ({ x: z.x, y: z.y, r: z.r }))
    .sort((a, b) => (Math.round(a.y / 60) - Math.round(b.y / 60)) || (a.x - b.x));
  const stellenEbene = el("g", { class: "fehlerbild-stellen" }, svg);
  stellen.forEach((z, n) => {
    const g = el("g", { class: "fehlerbild-stelle", role: "button", tabindex: "0", "aria-label": `Bildstelle ${n + 1} von ${stellen.length} prüfen` }, stellenEbene);
    el("circle", { cx: z.x, cy: z.y, r: Math.max(12, Math.min(z.r, 30)), class: "fehlerbild-stelle-ring" }, g);
    const ausloesen = () => pruefePunkt({ x: z.x, y: z.y });
    g.addEventListener("click", (e) => { e.stopPropagation(); ausloesen(); });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ausloesen(); }
    });
  });

  aufloesen.addEventListener("click", () => {
    szene.fehler.forEach((_, i) => markiere(i, true));
    meldung.textContent = "Alle Fehler sind jetzt markiert.";
  });

  aktualisiereZaehler();
  return karte;
}
