// app/js/simulationen/oszi/oszilloskop.js – virtuelles Oszilloskop mit Diagnoseaufgaben (Claude, v0.11)
import { ladeJSON } from "../../daten.js";
import { el, text } from "../animation/rahmen.js";
import { SIGNALE, FARBEN, ZEITSTUFEN, SKALENSTUFEN } from "./signale.js";

let laufendeNummer = 0;
const DIV_X = 10, DIV_Y = 8, PX = 40;
const B = DIV_X * PX, H = DIV_Y * PX;

const zahl = (x) => x.toLocaleString("de-DE", { maximumFractionDigits: 3 });
function zeitText(ms) {
  if (ms < 1) return `${zahl(ms * 1000)} µs/Div`;
  return `${zahl(ms)} ms/Div`;
}

function mische(liste) {
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function auswahl(id, label, optionen, wert, beiAenderung) {
  const box = document.createElement("div");
  box.className = "oszi-einstellung";
  const l = document.createElement("label");
  l.htmlFor = id;
  l.textContent = label;
  const s = document.createElement("select");
  s.id = id;
  s.className = "formular-auswahl";
  for (const [w, t] of optionen) {
    const o = document.createElement("option");
    o.value = String(w);
    o.textContent = t;
    s.append(o);
  }
  s.value = String(wert);
  s.addEventListener("change", () => beiAenderung(s.value));
  box.append(l, s);
  return { box, select: s };
}

export async function starte(container, einstellungen = {}) {
  laufendeNummer += 1;
  const nr = laufendeNummer;
  const modus = einstellungen.modus === "aufgabe" ? "aufgabe" : "frei";

  let daten;
  try {
    daten = await ladeJSON("oszi-aufgaben.json");
  } catch (fehler) {
    const p = document.createElement("p");
    p.className = "meldung meldung-fehler";
    p.textContent = fehler.message;
    container.append(p);
    return { beenden() {} };
  }
  let liste = (daten.signale || []).filter((s) => SIGNALE[s.id]);
  if (Array.isArray(einstellungen.signale) && einstellungen.signale.length) {
    const erlaubt = new Set(einstellungen.signale);
    liste = liste.filter((s) => erlaubt.has(s.id));
  }
  if (!liste.length) return { beenden() {} };
  if (modus === "aufgabe") liste = mische(liste);

  // ---------- Grundgerüst ----------
  const karte = document.createElement("section");
  karte.className = "karte oszi-karte";
  karte.setAttribute("aria-label", "Virtuelles Oszilloskop");
  const kopf = document.createElement("h3");
  kopf.className = "anim-titel";
  kopf.textContent = modus === "aufgabe" ? "Oszilloskop-Diagnose: Was ist kaputt?" : "Virtuelles Oszilloskop";
  karte.append(kopf);

  const kopfzeile = document.createElement("div");
  kopfzeile.className = "oszi-kopfzeile";
  karte.append(kopfzeile);

  let index = 0;
  let signalWahl = null;
  if (modus === "frei") {
    signalWahl = auswahl(`oszi-${nr}-signal`, "Messung", liste.map((s, i) => [i, s.titel]), 0, (v) => { index = Number(v); ladeSignal(); });
    kopfzeile.append(signalWahl.box);
  } else {
    const fortschritt = document.createElement("p");
    fortschritt.className = "oszi-fortschritt";
    kopfzeile.append(fortschritt);
  }

  const aufbau = document.createElement("p");
  aufbau.className = "oszi-aufbau";
  karte.append(aufbau);

  // Bildschirm
  const schirm = document.createElement("div");
  schirm.className = "oszi-schirm";
  const svg = el("svg", { viewBox: `0 0 ${B} ${H}`, class: "oszi-svg", role: "img" });
  schirm.append(svg);
  karte.append(schirm);
  el("rect", { x: 0, y: 0, width: B, height: H, fill: "#0b1a14" }, svg);
  for (let i = 1; i < DIV_X; i += 1) el("line", { x1: i * PX, y1: 0, x2: i * PX, y2: H, stroke: i === 5 ? "#2e5a46" : "#1d3a2e", "stroke-width": 1 }, svg);
  for (let j = 1; j < DIV_Y; j += 1) el("line", { x1: 0, y1: j * PX, x2: B, y2: j * PX, stroke: j === 4 ? "#2e5a46" : "#1d3a2e", "stroke-width": 1 }, svg);
  const nullMarken = [0, 1].map((k) => el("path", { fill: FARBEN[k] }, svg));
  const spuren = [0, 1].map((k) => el("path", { fill: "none", stroke: FARBEN[k], "stroke-width": 2, "stroke-linejoin": "round" }, svg));
  const ausserhalb = [0, 1].map((k) => text(B - 6, 0, "", { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: FARBEN[k] }, svg));
  const infoOben = text(6, 16, "", { "font-size": 13, fill: "#b9f6ca" }, svg);
  const infoUnten = text(6, H - 8, "", { "font-size": 13, fill: "#b9f6ca" }, svg);
  const standText = text(B - 6, H - 8, "", { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: "#ff8a80" }, svg);

  // Bedienfeld
  const feld = document.createElement("div");
  feld.className = "oszi-bedienung";
  const zeitWahl = auswahl(`oszi-${nr}-zeit`, "Zeitbasis", ZEITSTUFEN.map((z) => [z, zeitText(z)]), 1, (v) => { zustand.zeit = Number(v); zeichne(); });
  const skalaWahl = auswahl(`oszi-${nr}-skala`, "Empfindlichkeit", SKALENSTUFEN.map((z) => [z, `${zahl(z)} /Div`]), 1, (v) => { zustand.skala = Number(v); zeichne(); });
  const kopplungWahl = auswahl(`oszi-${nr}-kopplung`, "Kopplung", [["DC", "DC"], ["AC", "AC"]], "DC", (v) => { zustand.kopplung = v; zeichne(); });
  const knoepfe = document.createElement("div");
  knoepfe.className = "oszi-knoepfe";
  const laufKnopf = document.createElement("button");
  laufKnopf.type = "button";
  laufKnopf.className = "knopf";
  laufKnopf.textContent = "Standbild";
  const autoKnopf = document.createElement("button");
  autoKnopf.type = "button";
  autoKnopf.className = "knopf";
  autoKnopf.textContent = "Auto-Einstellung";
  knoepfe.append(laufKnopf, autoKnopf);
  feld.append(zeitWahl.box, skalaWahl.box, kopplungWahl.box, knoepfe);
  karte.append(feld);

  const hinweis = document.createElement("p");
  hinweis.className = "oszi-hinweis";
  hinweis.setAttribute("aria-live", "polite");
  karte.append(hinweis);

  // Beschreibung / Aufgabe
  const bereich = document.createElement("div");
  bereich.className = "oszi-bereich";
  karte.append(bereich);
  container.append(karte);

  const zustand = { zeit: 1, skala: 1, null: 4, kopplung: "DC", laeuft: true, t0: 0, saat: 1 };
  let punkte = { richtig: 0, beantwortet: 0 };

  // Gleichanteil für die AC-Kopplung über ein Zeitfenster passend zum Signal
  // (zwei Bildschirmbreiten der Grundeinstellung), nicht starr über 148 ms (v0.14.1)
  function mittelwert(f, dauerMs) {
    const dauer = Number.isFinite(dauerMs) && dauerMs > 0 ? dauerMs : 148;
    const n = 2000;
    let s = 0;
    for (let i = 0; i < n; i += 1) s += f((i / n) * dauer, zustand.saat);
    return s / n;
  }
  let mittel = [0, 0];

  function zeichne() {
    const sig = SIGNALE[liste[index].id];
    const fenster = zustand.zeit * DIV_X;
    const n = 900;
    sig.kanaele.forEach((k, ki) => {
      const versatz = zustand.kopplung === "AC" ? mittel[ki] : 0;
      let d = "";
      let ueber = 0, unter = 0;
      for (let i = 0; i <= n; i += 1) {
        const t = zustand.t0 + (fenster * i) / n;
        const v = k.f(t, zustand.saat) - versatz;
        let y = H - (zustand.null * PX) - (v / zustand.skala) * PX;
        if (y < 0) { ueber += 1; y = -2; }
        if (y > H) { unter += 1; y = H + 2; }
        d += `${i ? "L" : "M"}${((B * i) / n).toFixed(1)} ${y.toFixed(1)}`;
      }
      spuren[ki].setAttribute("d", d);
      spuren[ki].setAttribute("opacity", 1);
      const yNull = H - zustand.null * PX;
      nullMarken[ki].setAttribute("d", `M0 ${yNull - 6 - ki * 3} L9 ${yNull - ki * 3} L0 ${yNull + 6 - ki * 3} Z`);
      nullMarken[ki].setAttribute("opacity", 1);
      const txt = ueber > n * 0.5 ? `${k.name} ↑ oberhalb` : unter > n * 0.5 ? `${k.name} ↓ unterhalb` : "";
      ausserhalb[ki].textContent = txt;
      ausserhalb[ki].setAttribute("y", 40 + ki * 18);
    });
    for (let ki = sig.kanaele.length; ki < 2; ki += 1) {
      spuren[ki].setAttribute("opacity", 0);
      nullMarken[ki].setAttribute("opacity", 0);
      ausserhalb[ki].textContent = "";
    }
    const einheit = sig.kanaele[0].einheit;
    infoOben.textContent = sig.kanaele.map((k) => `${k.name}: ${zahl(zustand.skala)} ${k.einheit}/Div`).join("   ");
    infoUnten.textContent = `${zeitText(zustand.zeit)}  ·  ${zustand.kopplung}`;
    standText.textContent = zustand.laeuft ? "" : "STOP";
    const offen = sig.kanaele.some((_, ki) => ausserhalb[ki].textContent);
    hinweis.textContent = offen
      ? "Ein Signal liegt außerhalb des Bildschirms – stell die Empfindlichkeit gröber ein (größerer Wert pro Div)."
      : "";
    svg.setAttribute("aria-label", `Oszilloskop-Bild, ${infoOben.textContent}, ${infoUnten.textContent}. Einheit ${einheit}.`);
  }

  function autoEinstellung() {
    const sig = SIGNALE[liste[index].id];
    Object.assign(zustand, sig.start);
    zeitWahl.select.value = String(zustand.zeit);
    skalaWahl.select.value = String(zustand.skala);
    kopplungWahl.select.value = zustand.kopplung;
  }

  function zeigeAufgabe(eintrag) {
    bereich.replaceChildren();
    const a = eintrag.aufgabe;
    const frage = document.createElement("p");
    frage.className = "oszi-frage";
    frage.textContent = a.frage;
    const optionen = document.createElement("div");
    optionen.className = "oszi-optionen";
    const rueck = document.createElement("div");
    rueck.className = "oszi-rueckmeldung";
    rueck.setAttribute("aria-live", "polite");
    const knoepfeOpt = a.optionen.map((txt, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "knopf oszi-option";
      b.textContent = txt;
      b.addEventListener("click", () => {
        knoepfeOpt.forEach((k, j) => {
          k.disabled = true;
          if (j === a.richtig) k.classList.add("richtig");
        });
        const ok = i === a.richtig;
        if (!ok) b.classList.add("falsch");
        punkte.beantwortet += 1;
        if (ok) punkte.richtig += 1;
        const kopfR = document.createElement("p");
        kopfR.className = ok ? "meldung meldung-erfolg" : "meldung meldung-fehler";
        kopfR.textContent = ok ? "Richtig!" : "Nicht ganz.";
        const erkl = document.createElement("p");
        erkl.textContent = a.erklaerung;
        const aufl = document.createElement("p");
        aufl.className = "oszi-aufloesung";
        aufl.textContent = `Messung: ${eintrag.titel}. ${eintrag.beschreibung}`;
        rueck.append(kopfR, erkl, aufl);
        if (index < liste.length - 1) {
          const weiter = document.createElement("button");
          weiter.type = "button";
          weiter.className = "knopf knopf-primaer";
          weiter.textContent = "Nächste Messung";
          weiter.addEventListener("click", () => { index += 1; ladeSignal(); kopf.scrollIntoView({ block: "start", behavior: "smooth" }); });
          rueck.append(weiter);
        } else {
          const ende = document.createElement("p");
          ende.className = "oszi-ende";
          ende.textContent = `Geschafft: ${punkte.richtig} von ${punkte.beantwortet} Messungen richtig beurteilt.`;
          rueck.append(ende);
        }
      });
      optionen.append(b);
      return b;
    });
    bereich.append(frage, optionen, rueck);
  }

  function ladeSignal() {
    const eintrag = liste[index];
    zustand.saat = index + 1;
    autoEinstellung();
    const sig = SIGNALE[eintrag.id];
    const fensterMs = Math.max(zustand.zeit * DIV_X, ((sig.start && sig.start.zeit) || zustand.zeit) * DIV_X) * 2;
    mittel = sig.kanaele.map((k) => mittelwert(k.f, fensterMs));
    aufbau.textContent = `Messaufbau: ${eintrag.messaufbau}`;
    if (modus === "frei") {
      bereich.replaceChildren();
      const p = document.createElement("p");
      p.textContent = eintrag.beschreibung;
      bereich.append(p);
    } else {
      kopfzeile.querySelector(".oszi-fortschritt").textContent = `Messung ${index + 1} von ${liste.length}`;
      zeigeAufgabe(eintrag);
    }
    zeichne();
  }

  laufKnopf.addEventListener("click", () => {
    zustand.laeuft = !zustand.laeuft;
    laufKnopf.textContent = zustand.laeuft ? "Standbild" : "Weiterlaufen";
    zeichne();
    if (zustand.laeuft) starteSchleife();
    else stoppeSchleife();
  });
  autoKnopf.addEventListener("click", () => { autoEinstellung(); zeichne(); });

  ladeSignal();

  // Lauf-Effekt: Bild wird etwa 12-mal pro Sekunde neu „getriggert“
  const reduziert = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let beendet = false;
  let letzte = 0;
  let rafId = null;
  function schleife(zeit) {
    rafId = null;
    if (beendet) return;
    if (!karte.isConnected) { beenden(); return; }
    // Im Standbild oder bei verstecktem Tab keine Bildschleife (spart Akku, v0.14.1)
    if (!zustand.laeuft || document.hidden) return;
    const abstand = reduziert ? 600 : 85;
    if (zeit - letzte > abstand) {
      letzte = zeit;
      // langsame Signale (Lambda) laufen durch, schnelle springen wie beim echten Trigger leicht
      const fenster = zustand.zeit * DIV_X;
      zustand.t0 += fenster > 1000 ? abstand : fenster * 0.37 + abstand * 0.001;
      if (fenster <= 0.5) zustand.saat += 1; // neue CAN-Botschaften
      zeichne();
    }
    rafId = requestAnimationFrame(schleife);
  }
  function starteSchleife() {
    if (beendet || rafId !== null || !zustand.laeuft || document.hidden) return;
    rafId = requestAnimationFrame(schleife);
  }
  function stoppeSchleife() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }
  function beiSichtbarkeit() {
    if (document.hidden) stoppeSchleife();
    else starteSchleife();
  }
  document.addEventListener("visibilitychange", beiSichtbarkeit);
  starteSchleife();
  function beenden() {
    beendet = true;
    stoppeSchleife();
    document.removeEventListener("visibilitychange", beiSichtbarkeit);
  }
  return { beenden };
}
