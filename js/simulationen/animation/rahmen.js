// app/js/simulationen/animation/rahmen.js
// Gemeinsamer Abspieler für Funktionsanimationen (Claude, v0.11)
// Play/Pause, Schritt vor/zurück, Tempo, Fortschrittsleiste mit Schrittmarken,
// Untertitel je Schritt. Startet bewusst pausiert (Lernen im eigenen Tempo).

import { formatiereText } from "../../text.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/** SVG-Element erzeugen und optional anhängen. */
export function el(tag, attribute = {}, eltern = null) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attribute)) {
    if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  }
  if (eltern) eltern.append(e);
  return e;
}

/** Text-Element (SVG) mit Inhalt. */
export function text(x, y, inhalt, attribute = {}, eltern = null) {
  const t = el("text", { x, y, "font-family": "system-ui, -apple-system, sans-serif", "font-size": 11, fill: "#263238", ...attribute }, eltern);
  t.textContent = inhalt;
  return t;
}

/** Pfeilspitzen-Marker in einer Farbe anlegen, liefert die url(#…). */
export function pfeilMarker(svg, farbe, id) {
  let defs = svg.querySelector("defs");
  if (!defs) defs = el("defs", {}, svg);
  const m = el("marker", { id, viewBox: "0 0 10 10", refX: 6, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto" }, defs);
  el("path", { d: "M0 0 L10 5 L0 10 z", fill: farbe }, m);
  return `url(#${id})`;
}

export const glatt = (x) => x * x * (3 - 2 * x); // weicher Übergang 0..1
export const zwischen = (a, b, x) => a + (b - a) * x;
export const begrenze = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

let laufendeNummer = 0;

/**
 * Baut den Abspieler.
 * @param {HTMLElement} container
 * @param {object} def
 *   titel, viewBox, hoehe (optional), dauer (Sekunden pro Durchlauf),
 *   aufbau(svg, hilfe) -> zeichne(t) (t = 0..1), schritte: [{ t, titel, text }]
 *   legende: [{ farbe, text }] (optional), zusatz(steuerung) optional
 */
export function erstelleAnimation(container, def) {
  laufendeNummer += 1;
  const nr = laufendeNummer;
  const reduziert = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const karte = document.createElement("section");
  karte.className = "karte anim-karte";
  karte.setAttribute("aria-label", `Animation: ${def.titel}`);

  const kopf = document.createElement("h3");
  kopf.className = "anim-titel";
  kopf.textContent = def.titel;

  const buehne = document.createElement("div");
  buehne.className = "anim-buehne";
  const svg = el("svg", { viewBox: def.viewBox, role: "img", "aria-label": def.titel, class: "anim-svg" });
  buehne.append(svg);

  let legende = null;
  if (Array.isArray(def.legende) && def.legende.length) {
    legende = document.createElement("ul");
    legende.className = "anim-legende";
    for (const eintrag of def.legende) {
      const li = document.createElement("li");
      const punkt = document.createElement("span");
      punkt.className = "anim-legende-punkt";
      punkt.style.backgroundColor = eintrag.farbe;
      li.append(punkt, document.createTextNode(eintrag.text));
      legende.append(li);
    }
  }

  // Untertitel
  const untertitel = document.createElement("div");
  untertitel.className = "anim-untertitel";
  untertitel.setAttribute("aria-live", "polite");
  const utTitel = document.createElement("p");
  utTitel.className = "anim-untertitel-titel";
  const utText = document.createElement("p");
  utText.className = "anim-untertitel-text";
  untertitel.append(utTitel, utText);

  // Fortschrittsleiste mit Schrittmarken
  const leiste = document.createElement("div");
  leiste.className = "anim-leiste";
  const fuellung = document.createElement("div");
  fuellung.className = "anim-leiste-fuellung";
  leiste.append(fuellung);
  const schritte = (def.schritte || []).slice().sort((a, b) => a.t - b.t);
  const marken = schritte.map((s, i) => {
    const m = document.createElement("button");
    m.type = "button";
    m.className = "anim-marke";
    m.style.left = `${s.t * 100}%`;
    m.setAttribute("aria-label", `Schritt ${i + 1}: ${s.titel}`);
    m.addEventListener("click", () => springeZuSchritt(i));
    leiste.append(m);
    return m;
  });

  // Steuerung
  const steuerung = document.createElement("div");
  steuerung.className = "anim-steuerung";
  const knopf = (zeichen, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "knopf anim-knopf";
    b.textContent = zeichen;
    b.setAttribute("aria-label", label);
    b.title = label;
    return b;
  };
  const zurueck = knopf("⏮", "Vorheriger Schritt");
  const spielen = knopf("▶", "Abspielen");
  spielen.classList.add("knopf-primaer");
  const vor = knopf("⏭", "Nächster Schritt");
  const tempoWahl = document.createElement("select");
  tempoWahl.className = "formular-auswahl anim-tempo";
  tempoWahl.id = `anim-tempo-${nr}`;
  tempoWahl.setAttribute("aria-label", "Tempo");
  for (const [w, l] of [["0.25", "¼ Tempo"], ["0.5", "½ Tempo"], ["1", "Normal"]]) {
    const o = document.createElement("option");
    o.value = w;
    o.textContent = l;
    if (w === String(def.starttempo || "0.5")) o.selected = true;
    tempoWahl.append(o);
  }
  steuerung.append(zurueck, spielen, vor, tempoWahl);

  karte.append(kopf, buehne);
  if (legende) karte.append(legende);
  karte.append(untertitel, leiste, steuerung);
  container.append(karte);

  // Zeichnen vorbereiten
  const zeichne = def.aufbau(svg, { el, text, pfeilMarker: (f, id) => pfeilMarker(svg, f, `${id}-${nr}`) });

  let t = 0;
  let laeuft = false;
  let letzteZeit = null;
  let rafId = null;
  let beendet = false;
  let aktuellerSchritt = -1;

  function schrittIndex(zeit) {
    let idx = 0;
    for (let i = 0; i < schritte.length; i += 1) {
      if (zeit + 1e-6 >= schritte[i].t) idx = i;
    }
    return idx;
  }

  function aktualisiereAnzeige() {
    zeichne(t);
    fuellung.style.width = `${t * 100}%`;
    const idx = schrittIndex(t);
    if (idx !== aktuellerSchritt && schritte[idx]) {
      aktuellerSchritt = idx;
      utTitel.textContent = `${idx + 1}/${schritte.length} · ${schritte[idx].titel}`;
      utText.replaceChildren(formatiereText(schritte[idx].text));
      marken.forEach((m, i) => m.classList.toggle("aktiv", i === idx));
    }
  }

  function setzeLaeuft(an) {
    laeuft = an;
    spielen.textContent = an ? "⏸" : "▶";
    spielen.setAttribute("aria-label", an ? "Pause" : "Abspielen");
    spielen.title = spielen.getAttribute("aria-label");
    letzteZeit = null;
    if (an && rafId === null) rafId = requestAnimationFrame(schleife);
  }

  function schleife(jetzt) {
    rafId = null;
    if (beendet) return;
    if (!karte.isConnected) {
      beenden();
      return;
    }
    if (laeuft && !document.hidden) {
      if (letzteZeit !== null) {
        const dt = Math.min(0.1, (jetzt - letzteZeit) / 1000);
        t += (dt * Number(tempoWahl.value)) / (def.dauer || 8);
        if (t >= 1) t = def.schleife === false ? 1 : t - 1;
        if (t >= 1 && def.schleife === false) setzeLaeuft(false);
      }
      letzteZeit = jetzt;
      aktualisiereAnzeige();
    } else {
      letzteZeit = null;
    }
    if (laeuft) rafId = requestAnimationFrame(schleife);
  }

  function springeZuSchritt(i) {
    const n = schritte.length;
    const ziel = ((i % n) + n) % n;
    setzeLaeuft(false);
    t = schritte[ziel].t;
    aktuellerSchritt = -1;
    aktualisiereAnzeige();
  }

  spielen.addEventListener("click", () => setzeLaeuft(!laeuft));
  vor.addEventListener("click", () => springeZuSchritt(schrittIndex(t) + 1));
  zurueck.addEventListener("click", () => {
    const idx = schrittIndex(t);
    // Liegt man mitten im Schritt, erst an seinen Anfang springen
    if (t - schritte[idx].t > 0.02) springeZuSchritt(idx);
    else springeZuSchritt(idx - 1);
  });
  leiste.addEventListener("click", (e) => {
    if (e.target !== leiste && e.target !== fuellung) return;
    const r = leiste.getBoundingClientRect();
    setzeLaeuft(false);
    t = begrenze((e.clientX - r.left) / r.width, 0, 0.999);
    aktualisiereAnzeige();
  });

  const zusatz = typeof def.zusatz === "function" ? def.zusatz({ karte, neuZeichnen: aktualisiereAnzeige }) : null;
  if (zusatz) karte.insertBefore(zusatz, untertitel);

  aktualisiereAnzeige();
  if (reduziert) {
    // Bei „Bewegung reduzieren“ nur Schritt für Schritt
    tempoWahl.value = "0.25";
  }

  function beenden() {
    beendet = true;
    laeuft = false;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  return { beenden };
}
