// app/js/glossar.js – antippbare Fachbegriffe in Lektionstexten (Claude, v0.11)
import { ladeJSON } from "./daten.js";

const TEILE = ["glossar-teil1.json", "glossar-teil2.json"];

let glossarPromise = null;
let blatt = null;
let rueckFokus = null;
let klickTimer = null;

/** Lädt das Glossar einmalig und baut den Suchausdruck. */
export function ladeGlossar() {
  if (!glossarPromise) {
    glossarPromise = Promise.all(TEILE.map((t) => ladeJSON(t).catch(() => ({ begriffe: [] }))))
      .then((teile) => {
        const begriffe = teile.flatMap((t) => (Array.isArray(t.begriffe) ? t.begriffe : []));
        const formZuBegriff = new Map();
        begriffe.forEach((b, i) => {
          for (const f of Array.isArray(b.formen) ? b.formen : [b.begriff]) {
            if (typeof f === "string" && f.length >= 2 && !formZuBegriff.has(f)) formZuBegriff.set(f, i);
          }
        });
        if (!formZuBegriff.size) return null;
        const formen = [...formZuBegriff.keys()].sort((a, b) => b.length - a.length);
        const escaped = formen.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        // ohne Lookbehind (iOS 14): führendes Nicht-Buchstaben-Zeichen wird mitgefangen
        const ausdruck = new RegExp(`(^|[^\\p{L}\\p{N}])(${escaped.join("|")})(?=[^\\p{L}\\p{N}]|$)`, "gu");
        return { begriffe, formZuBegriff, ausdruck };
      })
      .catch(() => null);
  }
  return glossarPromise;
}

const AUSGESCHLOSSEN = "button, a, svg, select, input, label, h1, h2, h3, h4, .glossar-wort, .anim-karte, .labor-karte, .oszi-karte, .fehlerbild-karte, .lektion-begriffe, .lektion-formel-kasten, .f";

/**
 * Markiert in einem Container das erste Vorkommen jedes Fachbegriffs.
 * @param {HTMLElement} wurzel
 * @param {Set<number>} [bereits] Begriffe, die auf dieser Seite schon markiert sind
 */
export async function markiereBegriffe(wurzel, bereits = new Set()) {
  const g = await ladeGlossar();
  if (!g || !wurzel || !wurzel.isConnected) return;

  const knoten = [];
  const laeufer = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue || n.nodeValue.trim().length < 2) return NodeFilter.FILTER_REJECT;
      const eltern = n.parentElement;
      if (!eltern || eltern.closest(AUSGESCHLOSSEN)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  while (laeufer.nextNode()) knoten.push(laeufer.currentNode);

  for (const start of knoten) {
    let aktuell = start;
    while (aktuell) {
      const text = aktuell.nodeValue;
      g.ausdruck.lastIndex = 0;
      let treffer = null;
      let m;
      while ((m = g.ausdruck.exec(text)) !== null) {
        const idx = g.formZuBegriff.get(m[2]);
        if (idx !== undefined && !bereits.has(idx)) { treffer = { m, idx }; break; }
        if (m[0].length === 0) g.ausdruck.lastIndex += 1;
      }
      if (!treffer) break;
      bereits.add(treffer.idx);
      const anfang = treffer.m.index + treffer.m[1].length;
      const wort = treffer.m[2];
      const rest = aktuell.splitText(anfang);
      const danach = rest.splitText(wort.length);
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "glossar-wort";
      knopf.textContent = wort;
      knopf.setAttribute("aria-haspopup", "dialog");
      knopf.setAttribute("aria-label", `${wort} – Begriff erklären`);
      const begriff = g.begriffe[treffer.idx];
      knopf.addEventListener("click", () => zeigeBegriff(begriff, knopf));
      rest.replaceWith(knopf);
      aktuell = danach;
    }
  }
}

function schliesseBlatt() {
  if (klickTimer !== null) {
    clearTimeout(klickTimer);
    klickTimer = null;
  }
  if (!blatt) return;
  blatt.remove();
  blatt = null;
  document.removeEventListener("keydown", tasteBlatt, true);
  document.removeEventListener("pointerdown", klickAussen, true);
  window.removeEventListener("hashchange", schliesseBlatt);
  if (rueckFokus && rueckFokus.isConnected) rueckFokus.focus();
  rueckFokus = null;
}

function tasteBlatt(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    schliesseBlatt();
    return;
  }
  // Tab aus dem Erklärungsblatt heraus: schließen, Fokus zurück aufs Wort –
  // der Browser springt dann von dort ganz normal weiter (v0.14.1)
  if (e.key === "Tab" && blatt && blatt.contains(document.activeElement)) {
    schliesseBlatt();
  }
}

/** Schließt ein offenes Erklärungsblatt (z. B. beim Umblättern in der Lektion). */
export function schliesseGlossar() {
  schliesseBlatt();
}

/** true, solange ein Erklärungsblatt offen ist. */
export function istGlossarOffen() {
  return blatt !== null;
}

function klickAussen(e) {
  if (blatt && !blatt.contains(e.target) && !(e.target.closest && e.target.closest(".glossar-wort"))) schliesseBlatt();
}

function zeigeBegriff(begriff, ausloeser) {
  schliesseBlatt();
  rueckFokus = ausloeser;
  blatt = document.createElement("div");
  blatt.className = "glossar-blatt";
  blatt.setAttribute("role", "dialog");
  blatt.setAttribute("aria-modal", "false");
  blatt.setAttribute("aria-labelledby", "glossar-blatt-titel");

  const kopf = document.createElement("div");
  kopf.className = "glossar-blatt-kopf";
  const titel = document.createElement("h2");
  titel.id = "glossar-blatt-titel";
  titel.className = "glossar-blatt-titel";
  titel.textContent = begriff.begriff;
  const zu = document.createElement("button");
  zu.type = "button";
  zu.className = "glossar-blatt-zu";
  zu.setAttribute("aria-label", "Erklärung schließen");
  zu.textContent = "✕";
  zu.addEventListener("click", schliesseBlatt);
  kopf.append(titel, zu);

  const text = document.createElement("p");
  text.className = "glossar-blatt-text";
  text.textContent = begriff.erklaerung;
  blatt.append(kopf, text);

  if (begriff.lernfeld) {
    const lf = document.createElement("p");
    lf.className = "glossar-blatt-lf";
    lf.textContent = begriff.lernfeld === "BB" ? "Berufsalltag" : `Lernfeld ${String(begriff.lernfeld).replace(/^LF0?/, "")}`;
    blatt.append(lf);
  }

  document.body.append(blatt);
  document.addEventListener("keydown", tasteBlatt, true);
  klickTimer = setTimeout(() => {
    klickTimer = null;
    if (blatt) document.addEventListener("pointerdown", klickAussen, true);
  }, 0);
  window.addEventListener("hashchange", schliesseBlatt);
  zu.focus();
}
