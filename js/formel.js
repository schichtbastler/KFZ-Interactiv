// app/js/formel.js – Formeln wie im Tabellenbuch darstellen (Claude, v0.12)
// Formelzeichen kursiv, Zahlen und Einheiten gerade, Division als Bruchstrich,
// Mal-Punkt statt ×, Indizes tiefgestellt, Ergebnis doppelt unterstrichen.
// Eingabe ist normaler Text, z. B. "R = ρ · l / A", "P = U² : R", "U(Batterie) = 12 V",
// "R_ges = R₁ + R₂", "I = 12 V / 3 Ω = 4 A". Erzeugt nur DOM-Knoten (kein innerHTML).

const SUB_ZIFFERN = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₐ": "a", "ₑ": "e", "ₒ": "o", "ₓ": "x", "ₕ": "h", "ₖ": "k", "ₗ": "l", "ₘ": "m", "ₙ": "n", "ₚ": "p", "ₛ": "s", "ₜ": "t" };
const SUP = { "²": "2", "³": "3", "¹": "1", "⁴": "4", "⁻": "−" };
const BUCHSTABE = /[A-Za-zÄÖÜäöüßΑ-Ωα-ωµ]/;
const VERGLEICH = new Set(["=", "≈", "≠", "≤", "≥", "<", ">", "→", "⇒", "≙"]);
const FUNKTIONEN = new Set(["sin", "cos", "tan", "log", "ln"]);
// mehrbuchstabige Formelzeichen aus dem Tabellenbuch, die kursiv bleiben
const SYMBOL_WOERTER = new Set(["Vh", "Vc", "VH"]);

const SPRECH_OP = { "=": "gleich", "≈": "ungefähr gleich", "≠": "ungleich", "≤": "kleiner gleich", "≥": "größer gleich", "<": "kleiner als", ">": "größer als", "+": "plus", "−": "minus", "·": "mal", "→": "ergibt", "⇒": "daraus folgt", "≙": "entspricht" };

// ---------- Zerlegen ----------
function zerlege(eingabe) {
  const s = String(eingabe).replace(/\*\*/g, "");
  const token = [];
  let i = 0;
  let letztes = null;
  const push = (t) => { token.push(t); letztes = t; };
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i += 1; continue; }

    // Zahl (deutsches Komma, Tausenderpunkt oder -leerzeichen)
    const zahl = /^(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)/.exec(s.slice(i));
    if (zahl && !(letztes && letztes.typ === "id" && s[i - 1] !== " ")) {
      let text = zahl[1];
      i += text.length;
      // Tausender mit Leerzeichen: "1 000"
      let m;
      while ((m = /^[ \u00a0\u202f](\d{3})(?![\d,])/.exec(s.slice(i))) && !/,/.test(text) && text.length <= 3) { text += " " + m[1]; i += m[0].length; }
      const t = { typ: "zahl", text };
      // Einheit direkt danach?
      const rest = s.slice(i);
      const einheit = /^[ \u00a0\u202f]?(1\/min|°C|%|‰|°|€\/h|€|(?:[kMmµμnGc]?(?:Ω|[A-Za-z]{1,4})[²³]?)(?:[·/](?:[kMmµμnGc]?(?:Ω|[A-Za-z]{1,4})[²³]?|h|s|min))*)(?![A-Za-zÄÖÜäöüß_(₀-₉])/.exec(rest);
      if (einheit && !(letztes && letztes.typ === "op" && letztes.text === "^")) {
        const kandidat = einheit[1];
        // "2 R" o. ä. nur als Einheit werten, wenn es eine bekannte Einheit ist
        if (/^(1\/min|°C|%|‰|°|€|€\/h)$/.test(kandidat) || istEinheit(kandidat)) {
          t.einheit = kandidat;
          i += einheit[0].length;
        }
      }
      push(t);
      continue;
    }

    if (BUCHSTABE.test(c)) {
      let w = c;
      i += 1;
      while (i < s.length && BUCHSTABE.test(s[i])) { w += s[i]; i += 1; }
      // Bindestrich-Wörter (z. B. "Ist-Wert") zusammenhalten
      while (s[i] === "-" && BUCHSTABE.test(s[i + 1] || "")) {
        w += "-"; i += 1;
        while (i < s.length && BUCHSTABE.test(s[i])) { w += s[i]; i += 1; }
      }
      const t = { typ: "id", text: w };
      // Index: _x, _{...}, ₁, (Wort)
      if (s[i] === "_") {
        i += 1;
        if (s[i] === "{") {
          const ende = s.indexOf("}", i);
          t.index = s.slice(i + 1, ende < 0 ? s.length : ende);
          i = ende < 0 ? s.length : ende + 1;
        } else {
          let idx = "";
          while (i < s.length && /[A-Za-zÄÖÜäöüß0-9]/.test(s[i])) { idx += s[i]; i += 1; }
          t.index = idx;
        }
      } else if (w.length === 1 && /^[0-9]{1,2}(?![0-9,])/.test(s.slice(i))) {
        // "R1", "n2" → Index
        const m = /^[0-9]{1,2}/.exec(s.slice(i));
        t.index = m[0];
        i += m[0].length;
      } else if (SUB_ZIFFERN[s[i]] !== undefined) {
        let idx = "";
        while (i < s.length && SUB_ZIFFERN[s[i]] !== undefined) { idx += SUB_ZIFFERN[s[i]]; i += 1; }
        t.index = idx;
      } else if (s[i] === "(" && w.length <= 2) {
        const m = /^\(([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß0-9 .-]{1,24})\)/.exec(s.slice(i));
        if (m && !FUNKTIONEN.has(w)) { t.index = m[1]; i += m[0].length; }
      }
      push(t);
      continue;
    }

    if (SUP[c] !== undefined) {
      let e = "";
      while (i < s.length && SUP[s[i]] !== undefined) { e += SUP[s[i]]; i += 1; }
      push({ typ: "hoch", text: e });
      continue;
    }
    if (c === "^") {
      i += 1;
      let e = "";
      if (s[i] === "{") { const ende = s.indexOf("}", i); e = s.slice(i + 1, ende < 0 ? s.length : ende); i = ende < 0 ? s.length : ende + 1; }
      else { while (i < s.length && /[0-9−-]/.test(s[i])) { e += s[i] === "-" ? "−" : s[i]; i += 1; } }
      push({ typ: "hoch", text: e });
      continue;
    }
    if ("×*·⋅".includes(c)) { push({ typ: "op", text: "·" }); i += 1; continue; }
    if (c === "/" || c === ":" || c === "÷") { push({ typ: "op", text: "/" }); i += 1; continue; }
    if (c === "-" || c === "−" || c === "–") { push({ typ: "op", text: "−" }); i += 1; continue; }
    if (c === "+" || c === "±") { push({ typ: "op", text: c }); i += 1; continue; }
    if (c === "√") { push({ typ: "wurzel" }); i += 1; continue; }
    if (c === "(" || c === "[") { push({ typ: "auf", text: c }); i += 1; continue; }
    if (c === ")" || c === "]") { push({ typ: "zu", text: c }); i += 1; continue; }
    if (VERGLEICH.has(c)) { push({ typ: "vgl", text: c }); i += 1; continue; }
    if (c === "π") { push({ typ: "id", text: "π" }); i += 1; continue; }
    // alles andere als Text (z. B. "…", ",", ";")
    push({ typ: "text", text: c });
    i += 1;
  }
  return token;
}

const EINHEITEN = new Set(["V", "mV", "kV", "A", "mA", "kA", "µA", "Ω", "kΩ", "MΩ", "mΩ", "W", "kW", "MW", "mW", "Wh", "kWh", "Ah", "J", "kJ", "N", "kN", "Nm", "m", "mm", "cm", "km", "dm", "µm", "s", "ms", "µs", "min", "h", "g", "kg", "t", "l", "ml", "L", "bar", "mbar", "Pa", "kPa", "MPa", "hPa", "Hz", "kHz", "MHz", "K", "PS", "U", "rad", "cm²", "mm²", "m²", "cm³", "mm³", "m³", "dm³"]);
function istEinheit(e) {
  return e.split(/[·/]/).every((teil) => EINHEITEN.has(teil) || EINHEITEN.has(teil.replace(/[²³]$/, "")) || /^(h|s|min|1)$/.test(teil));
}

// ---------- Baum aufbauen ----------
function parse(token) {
  let pos = 0;
  const sieh = () => token[pos];
  const nimm = () => token[pos++];

  function folge(stopp) {
    // Vergleichskette und lose Texte
    const teile = [];
    while (pos < token.length) {
      const t = sieh();
      if (stopp && t.typ === "zu") break;
      if (t.typ === "vgl") { nimm(); teile.push({ art: "vgl", text: t.text }); continue; }
      if (t.typ === "text") { nimm(); teile.push({ art: "text", text: t.text }); continue; }
      if (t.typ === "zu") { nimm(); teile.push({ art: "text", text: t.text }); continue; }
      const vorher = pos;
      const s = summe(stopp);
      if (!s) { if (pos === vorher) nimm(); continue; }
      teile.push(s);
      if (pos === vorher) nimm(); // Sicherung: jede Runde muss weiterkommen
    }
    return { art: "folge", teile };
  }

  function summe(stopp) {
    const glieder = [];
    let start = true;
    while (pos < token.length) {
      const t = sieh();
      if (t.typ === "op" && (t.text === "+" || t.text === "−" || t.text === "±")) {
        nimm();
        glieder.push({ art: "op", text: t.text });
        start = false;
        continue;
      }
      if (!start && !(glieder.length && glieder[glieder.length - 1].art === "op")) break;
      const p = produkt(stopp);
      if (!p) break;
      glieder.push(p);
      start = false;
    }
    if (!glieder.length) return null;
    return glieder.length === 1 ? glieder[0] : { art: "reihe", teile: glieder };
  }

  function produkt(stopp) {
    let links = potenz(stopp);
    if (!links) return null;
    let faktoren = [links];
    while (pos < token.length) {
      const t = sieh();
      if (t.typ === "op" && t.text === "·") {
        nimm();
        const r = potenz(stopp);
        if (!r) break;
        faktoren.push({ art: "op", text: "·" }, r);
        continue;
      }
      if (t.typ === "op" && t.text === "/") {
        nimm();
        const r = potenz(stopp);
        if (!r) break;
        const zaehler = faktoren.length === 1 ? faktoren[0] : { art: "reihe", teile: faktoren };
        faktoren = [{ art: "bruch", oben: ohneKlammer(zaehler), unten: ohneKlammer(r) }];
        continue;
      }
      // implizites Produkt (z. B. "2 π", "π d²") – nur bei Zahl/Formelzeichen direkt danach
      if ((t.typ === "id" && t.text.length <= 2) || t.typ === "wurzel") {
        const r = potenz(stopp);
        if (!r) break;
        faktoren.push({ art: "luecke" }, r);
        continue;
      }
      break;
    }
    return faktoren.length === 1 ? faktoren[0] : { art: "reihe", teile: faktoren };
  }

  function potenz(stopp) {
    let basis = einfach(stopp);
    if (!basis) return null;
    while (pos < token.length && sieh().typ === "hoch") {
      basis = { art: "hoch", basis, exp: nimm().text };
    }
    return basis;
  }

  function einfach(stopp) {
    const t = sieh();
    if (!t) return null;
    if (t.typ === "zahl") { nimm(); return { art: "zahl", text: t.text, einheit: t.einheit }; }
    if (t.typ === "id") {
      nimm();
      if (FUNKTIONEN.has(t.text)) return { art: "funktion", text: t.text };
      return { art: "id", text: t.text, index: t.index };
    }
    if (t.typ === "wurzel") {
      nimm();
      const inhalt = potenz(stopp);
      return { art: "wurzel", inhalt: ohneKlammer(inhalt || { art: "text", text: "" }) };
    }
    if (t.typ === "auf") {
      nimm();
      const innen = folge(true);
      const zu = sieh() && sieh().typ === "zu" ? nimm().text : ")";
      return { art: "klammer", auf: t.text, zu, inhalt: innen };
    }
    if (t.typ === "op" && t.text === "−") {
      // Vorzeichen
      nimm();
      const r = potenz(stopp);
      return { art: "reihe", teile: [{ art: "vorzeichen", text: "−" }, r || { art: "text", text: "" }] };
    }
    return null;
  }

  function ohneKlammer(knoten) {
    if (knoten && knoten.art === "klammer" && knoten.auf === "(") {
      const innen = knoten.inhalt;
      return innen.teile && innen.teile.length === 1 ? innen.teile[0] : innen;
    }
    return knoten;
  }

  return folge(false);
}

// ---------- Zeichnen ----------
function span(klasse, text) {
  const e = document.createElement("span");
  e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

function istWort(text) {
  return text.length >= 3 && !SYMBOL_WOERTER.has(text) || /-/.test(text);
}

function zeichne(knoten) {
  switch (knoten.art) {
    case "folge": {
      const f = document.createDocumentFragment();
      knoten.teile.forEach((k) => f.append(zeichne(k)));
      return f;
    }
    case "reihe": {
      const f = document.createDocumentFragment();
      knoten.teile.forEach((k) => f.append(zeichne(k)));
      return f;
    }
    case "vgl": return span("f-vgl", knoten.text);
    case "op": return span(knoten.text === "·" ? "f-mal" : "f-op", knoten.text);
    case "vorzeichen": return span("f-vorzeichen", knoten.text);
    case "luecke": return span("f-luecke", " ");
    case "text": return span("f-text", knoten.text);
    case "funktion": return span("f-funktion", knoten.text);
    case "zahl": {
      const g = span("f-groesse");
      g.append(span("f-zahl", knoten.text));
      if (knoten.einheit) g.append(span("f-einheit", knoten.einheit));
      return g;
    }
    case "id": {
      const wort = istWort(knoten.text);
      const g = span(wort ? "f-wort" : "f-zeichen");
      g.append(document.createTextNode(knoten.text));
      if (knoten.index) {
        const sub = document.createElement("sub");
        sub.className = "f-index";
        sub.textContent = knoten.index;
        g.append(sub);
      }
      return g;
    }
    case "hoch": {
      const g = span("f-potenz");
      g.append(zeichne(knoten.basis));
      const sup = document.createElement("sup");
      sup.className = "f-exponent";
      sup.textContent = knoten.exp;
      g.append(sup);
      return g;
    }
    case "bruch": {
      const b = span("f-bruch");
      const oben = span("f-zaehler");
      oben.append(zeichne(knoten.oben));
      const unten = span("f-nenner");
      unten.append(zeichne(knoten.unten));
      b.append(oben, unten);
      return b;
    }
    case "klammer": {
      const g = span(enthaeltBruch(knoten.inhalt) ? "f-klammergruppe f-klammer-gross" : "f-klammergruppe");
      g.append(span("f-klammer", knoten.auf), zeichne(knoten.inhalt), span("f-klammer", knoten.zu));
      return g;
    }
    case "wurzel": {
      const w = span("f-wurzel");
      w.append(span("f-wurzelzeichen", "√"));
      const innen = span("f-wurzelinhalt");
      innen.append(zeichne(knoten.inhalt));
      w.append(innen);
      return w;
    }
    default:
      return document.createTextNode("");
  }
}

function enthaeltBruch(k) {
  if (!k) return false;
  if (k.art === "bruch") return true;
  return Array.isArray(k.teile) && k.teile.some(enthaeltBruch);
}

// ---------- Vorlesetext (VoiceOver) ----------
function sprich(knoten) {
  switch (knoten.art) {
    case "folge":
    case "reihe": return knoten.teile.map(sprich).filter(Boolean).join(" ");
    case "vgl":
    case "op": return SPRECH_OP[knoten.text] || knoten.text;
    case "vorzeichen": return "minus";
    case "luecke": return "mal";
    case "text": return knoten.text === "," ? "," : knoten.text;
    case "funktion": return knoten.text;
    case "zahl": return knoten.einheit ? `${knoten.text} ${knoten.einheit}` : knoten.text;
    case "id": return knoten.index ? `${knoten.text} ${knoten.index}` : knoten.text;
    case "hoch": return `${sprich(knoten.basis)} ${knoten.exp === "2" ? "Quadrat" : `hoch ${knoten.exp}`}`;
    case "bruch": return `${sprich(knoten.oben)} geteilt durch ${sprich(knoten.unten)}`;
    case "klammer": return `Klammer auf ${sprich(knoten.inhalt)} Klammer zu`;
    case "wurzel": return `Wurzel aus ${sprich(knoten.inhalt)}`;
    default: return "";
  }
}

/**
 * Erzeugt eine Formel als Element.
 * @param {string} text
 * @param {{ ergebnis?: boolean, gross?: boolean }} [optionen]
 * @returns {HTMLElement}
 */
export function erstelleFormel(text, optionen = {}) {
  const baum = parse(zerlege(text));
  const e = span(`f${optionen.gross ? " f-gross" : ""}${optionen.ergebnis ? " f-ergebnis" : ""}`);
  e.setAttribute("role", "math");
  e.setAttribute("aria-label", sprich(baum).replace(/\s+/g, " ").trim());
  const innen = span("f-innen");
  innen.setAttribute("aria-hidden", "true");
  innen.append(zeichne(baum));
  e.append(innen);
  return e;
}

/** Vorlesetext einer Formel (z. B. für SVG-Beschriftungen). */
export function formelAlsText(text) {
  return sprich(parse(zerlege(text))).replace(/\s+/g, " ").trim();
}

// Rechenweg-Zeilen, deren Rest automatisch als Formel gesetzt wird
const RECHENWEG = /^(\s*(?:\*\*)?((?:\d+\.\s*)?[A-ZÄÖÜ][^:=*]{0,48}?)(?:\*\*)?\s*:\s*(?:\*\*)?)(.+?)(?:\*\*)?\s*$/;

/**
 * Erkennt eine Rechenweg-Zeile ("Einsetzen: I = 12 V / 3 Ω") und liefert
 * Beschriftung und Formel – oder null, wenn die Zeile normaler Text ist.
 */
export function zerlegeRechenweg(zeile) {
  const m = RECHENWEG.exec(String(zeile || ""));
  if (!m) return null;
  const rest = m[3].trim();
  if (/[{}]/.test(rest)) return null;
  const formelLabel = /(Formel|Umstell|Einsetz|Eingesetzt|Rechn|Ergebnis|Lösung)/.test(m[2]);
  if (!/[=≈]/.test(rest)) {
    // reine Rechnung ohne Gleichheitszeichen ("72 / 3,6", "20 m/s", "580,80 €")
    if (!formelLabel || !/\d/.test(rest)) return null;
    const ohneEinheiten = rest.replace(/\d+(?:[.,]\d+)*\s*(?:1\/min|[A-Za-zΩµ€%°²³/·]+)?/g, "");
    if (/[A-Za-zÄÖÜäöüß]{2,}/.test(ohneEinheiten)) return null;
  }
  const woerter = rest.replace(/\([^)]*\)/g, "").split(/\s+/).filter((w) => /^[A-Za-zÄÖÜäöüß]{4,}$/.test(w) && !/^(mit|und|oder)$/.test(w));
  if (woerter.length > (formelLabel ? 4 : 2)) return null;
  return { label: m[2].trim(), formel: rest, ergebnis: /^(\d+\.\s*)?(Ergebnis|Lösung)\b/.test(m[2]) };
}

/**
 * Zerlegt eine Legendenzeile im Tabellenbuch-Stil
 * ("U = Spannung in Volt (V)" oder "U Spannung in V") in Zeichen, Bedeutung, Einheit.
 */
export function zerlegeLegende(zeile) {
  const s = String(zeile || "").replace(/\*\*/g, "").trim();
  let m = /^([^\s=,]{1,8})\s*=\s*([^=]+?)\s+in\s+(.+)$/.exec(s) || /^([^\s=,]{1,6})\s+([A-ZÄÖÜ][^=]*?)\s+in\s+(.+)$/.exec(s);
  if (!m) return null;
  // Formelzeichen sind kurz (U, R_ges, n₁) – keine normalen Wörter wie "Die"
  const zeichenOhneIndex = m[1].replace(/(_.*|\(.*\)|[₀-₉]+)$/, "");
  if (zeichenOhneIndex.length > 2 && !/^(Vh|Vc|VH)$/.test(zeichenOhneIndex)) return null;
  if (m[3].split(/\s+/).length > 4 || m[2].split(/\s+/).length > 5) return null;
  let einheit = m[3].trim();
  const klammer = /\(([^)]+)\)\s*$/.exec(einheit);
  let zusatz = "";
  if (klammer && /^[A-Za-zΩµ°%/²³·0-9 ]{1,12}$/.test(klammer[1])) {
    einheit = klammer[1];
  } else {
    // Zusatz nach Komma abtrennen ("mm², A = π · d² : 4")
    const k = einheit.indexOf(",");
    if (k > 0) { zusatz = einheit.slice(k + 1).trim(); einheit = einheit.slice(0, k).trim(); }
    const z = /^(\S+)\s+\((.+)\)$/.exec(einheit);
    if (z) { einheit = z[1]; zusatz = zusatz ? `${z[2]}; ${zusatz}` : z[2]; }
  }
  return { zeichen: m[1], bedeutung: m[2].trim(), einheit, zusatz };
}

/**
 * Größentabelle wie im Tabellenbuch: Formelzeichen | Bedeutung | Einheit.
 * @param {Array<{zeichen:string, bedeutung:string, einheit?:string, zusatz?:string}>} zeilen
 */
export function erstelleGroessenTabelle(zeilen) {
  const tabelle = document.createElement("table");
  tabelle.className = "f-tabelle";
  const kopf = document.createElement("thead");
  const kz = document.createElement("tr");
  for (const t of ["Zeichen", "Größe", "Einheit"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = t;
    kz.append(th);
  }
  kopf.append(kz);
  const koerper = document.createElement("tbody");
  for (const z of zeilen) {
    const tr = document.createElement("tr");
    const a = document.createElement("td");
    a.className = "f-tabelle-zeichen";
    a.append(erstelleFormel(z.zeichen));
    const b = document.createElement("td");
    b.textContent = z.bedeutung;
    if (z.zusatz) {
      const zs = document.createElement("span");
      zs.className = "f-tabelle-zusatz";
      zs.append(document.createTextNode(" "), ...formelOderText(z.zusatz));
      b.append(zs);
    }
    const c = document.createElement("td");
    c.className = "f-tabelle-einheit";
    c.textContent = z.einheit || "–";
    tr.append(a, b, c);
    koerper.append(tr);
  }
  tabelle.append(kopf, koerper);
  return tabelle;
}

function formelOderText(text) {
  const t = String(text);
  if (/^[^=]{0,30}=[^=]+$/.test(t) && !/[A-Za-zÄÖÜäöüß]{5,}/.test(t)) return [erstelleFormel(t)];
  return [document.createTextNode(`(${t})`)];
}
