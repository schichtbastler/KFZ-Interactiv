// app/js/rechnen/gefuehrt.js – Rechnen Schritt für Schritt (Claude, v0.13)
// Für Azubis, denen Rechnen schwerfällt: erst die passende Formel wählen,
// dann die richtig eingesetzte Rechnung wählen, erst danach selbst ausrechnen.
import { erstelleFormel, zerlegeRechenweg } from "../formel.js";
import { mischeFisherYates } from "../pruefung/helfer.js";

/** Teilt "A · B / C" auf oberster Ebene (außerhalb von Klammern) an einem Operator. */
function teileOben(text, op) {
  const teile = [];
  let tiefe = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === "(") tiefe += 1;
    else if (c === ")") tiefe -= 1;
    else if (tiefe === 0 && text.startsWith(` ${op} `, i - 1) && c === op) {
      teile.push(text.slice(start, i - 1).trim());
      start = i + 2;
    }
  }
  teile.push(text.slice(start).trim());
  return teile;
}

const klammer = (t) => (/[+−-]/.test(t) && !/^\(.*\)$/.test(t) ? `(${t})` : t);

/** Falsch umgestellte Varianten einer Formel "X = …" (typische Fehler). */
function falscheVarianten(formel) {
  const m = /^\s*([^=]+?)\s*=\s*(.+)$/.exec(formel);
  if (!m) return [];
  const links = m[1];
  const rechts = m[2].replace(/:/g, "/").replace(/×/g, "·");
  const varianten = new Set();
  const durch = teileOben(rechts, "/");
  if (durch.length === 2) {
    const [a, b] = durch;
    varianten.add(`${links} = ${klammer(b)} / ${klammer(a)}`);
    varianten.add(`${links} = ${klammer(a)} · ${klammer(b)}`);
  }
  const mal = teileOben(rechts, "·");
  if (durch.length === 1 && mal.length === 2) {
    const [a, b] = mal;
    varianten.add(`${links} = ${klammer(a)} / ${klammer(b)}`);
    varianten.add(`${links} = ${klammer(b)} / ${klammer(a)}`);
  }
  if (durch.length === 1 && mal.length >= 3) {
    varianten.add(`${links} = ${mal.slice(0, -1).map(klammer).join(" · ")} / ${klammer(mal[mal.length - 1])}`);
  }
  const plus = teileOben(rechts, "+");
  if (plus.length === 2 && durch.length === 1 && mal.length === 1) {
    varianten.add(`${links} = ${plus[0]} − ${plus[1]}`);
    varianten.add(`${links} = ${plus[0]} · ${plus[1]}`);
  }
  varianten.delete(`${links} = ${rechts}`);
  return [...varianten];
}

/** Rechnet die rechte Seite einer eingesetzten Rechnung aus (Einheiten werden ignoriert). */
/**
 * Rechnet die rechte Seite einer Einsetz-Zeile aus („12 V / 6 Ω“ → 2).
 * Eigener kleiner Parser statt Function(): + − · / ^ ( ) π (Claude, v0.14.1).
 */
function rechneAus(zeile) {
  const rechts = String(zeile).split(/\s[=≈]\s/)[1];
  if (!rechts) return null;
  const ausdruck = rechts
    .replace(/(\d)[\u202f\u00a0 ](?=\d{3}(?!\d))/g, "$1") // Tausender-Leerzeichen: 1 000 → 1000
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1") // Tausender-Punkt: 1.000 → 1000
    .replace(/(\d+(?:,\d+)?)[\s\u202f\u00a0]*(?:1\/min|[A-Za-zΩµ€%°][A-Za-zΩµ€%°²³/·]*)/g, (m, z) => z)
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/[·×*]/g, "*")
    .replace(/[−–]/g, "-")
    .replace(/:/g, "/");
  if (!/^[\d\s.+\-*/()^π]+$/.test(ausdruck)) return null;
  const stuecke = ausdruck.match(/\d+(?:\.\d+)?|[-+*/()^π]/g) || [];
  let pos = 0;
  const sieh = () => stuecke[pos];
  const faktor = () => {
    const t = stuecke[pos++];
    if (t === undefined) throw new Error("Ende");
    if (t === "-") return -potenz();
    if (t === "+") return potenz();
    if (t === "π") return Math.PI;
    if (t === "(") {
      const w = summe();
      if (stuecke[pos++] !== ")") throw new Error("Klammer");
      return w;
    }
    const z = Number(t);
    if (!Number.isFinite(z)) throw new Error("Zahl");
    return z;
  };
  const potenz = () => {
    const basis = faktor();
    if (sieh() === "^") { pos += 1; return basis ** potenz(); }
    return basis;
  };
  const produkt = () => {
    let w = potenz();
    while (sieh() === "*" || sieh() === "/" || sieh() === "(" || sieh() === "π") {
      const op = sieh();
      if (op === "*" || op === "/") pos += 1;
      const r = potenz();
      w = op === "/" ? w / r : w * r; // "(" und "π" ohne Zeichen: implizites Mal (2 π d)
    }
    return w;
  };
  function summe() {
    let w = produkt();
    while (sieh() === "+" || sieh() === "-") {
      const op = stuecke[pos++];
      const r = produkt();
      w = op === "+" ? w + r : w - r;
    }
    return w;
  }
  try {
    const wert = summe();
    if (pos !== stuecke.length) return null;
    return Number.isFinite(wert) ? wert : null;
  } catch {
    return null;
  }
}

/**
 * Vertauscht die ersten beiden Größen nur auf der rechten Seite – an ihren genauen
 * Stellen, damit z. B. „2“ in „12 V“ oder ein Index links nicht getroffen wird.
 */
function tauscheErsteGroessen(ziel, nurMitEinheit) {
  const gleich = ziel.search(/\s[=≈]\s/);
  if (gleich < 0) return null;
  const start = gleich + 3;
  const rechts = ziel.slice(start);
  const muster = /\d+(?:[.,]\d+)?(?:[\s\u202f\u00a0](?:1\/min|[A-Za-zΩµ€%°][A-Za-zΩµ€%°²³/·]*))?/g;
  let treffer = [...rechts.matchAll(muster)].filter((m) => m.index === 0 || !/[\w,.]/.test(rechts[m.index - 1]));
  const mitEinheit = treffer.filter((m) => /[A-Za-zΩµ€%°]/.test(m[0]));
  if (nurMitEinheit && mitEinheit.length >= 2) treffer = mitEinheit;
  if (treffer.length < 2 || treffer[0][0] === treffer[1][0]) return null;
  const [a, b] = treffer;
  return (
    ziel.slice(0, start) +
    rechts.slice(0, a.index) + b[0] +
    rechts.slice(a.index + a[0].length, b.index) + a[0] +
    rechts.slice(b.index + b[0].length)
  );
}

const normal = (t) => String(t).replace(/\s+/g, "").replace(/[×*]/g, "·").replace(/:/g, "/");

/**
 * Baut aus einer generierten Rechenaufgabe die geführten Schritte.
 * @returns {Array<{frage:string, optionen:Array<{text:string, richtig:boolean}>, hilfe:string}> | null}
 */
export function baueGefuehrteSchritte(aufgabe, thema) {
  if (!aufgabe || !Array.isArray(aufgabe.schritte) || !aufgabe.gesucht) return null;
  const gesucht = String(aufgabe.gesucht.zeichen || "").trim();
  const zeilen = aufgabe.schritte
    .map((s) => zerlegeRechenweg(String(s).replace(/^\s*\d+\.\s+/, "")))
    .filter(Boolean)
    .map((z) => ({ ...z, formel: z.formel.replace(/\*\*/g, "").trim() }));
  const linksVon = (f) => (/^\s*([^=≈]+?)\s*[=≈]/.exec(f) || [])[1] || "";
  const passt = (f) => normal(linksVon(f)) === normal(gesucht);

  // Formel: letzte Formel-/Umstellen-Zeile für die gesuchte Größe, ohne Zahlen
  const formelZeilen = zeilen.filter((z) => /Formel|Umstell/.test(z.label) && passt(z.formel));
  let formel = formelZeilen.length ? formelZeilen[formelZeilen.length - 1].formel : null;
  if (formel) {
    // nur "Gesucht = Formel", ohne angehängte Zahlenrechnung (Zahlen mit Einheit)
    const teile = formel.split(/\s[=≈]\s/);
    formel = teile.length >= 2 && !/\d[\s\u202f\u00a0]?[A-Za-zΩµ€°]/.test(teile[1]) ? `${teile[0]} = ${teile[1]}` : null;
  }
  if (!formel) return null;

  const schritte = [];
  let falsche = falscheVarianten(formel);
  if (falsche.length < 2 && thema && thema.formelkarte && Array.isArray(thema.formelkarte.formeln)) {
    for (const f of thema.formelkarte.formeln) {
      const teil = String(f.formel);
      if ((teil.match(/=/g) || []).length === 1 && !teil.includes("…") && normal(teil) !== normal(formel) && !/\d/.test(teil)) falsche.push(teil.trim());
    }
  }
  falsche = [...new Set(falsche.filter((f) => normal(f) !== normal(formel)))].slice(0, 2);
  if (falsche.length < 1) return null;
  schritte.push({
    frage: `Schritt 1: Welche Formel brauchst du, um ${gesucht} auszurechnen?`,
    optionen: mischeFisherYates([{ text: formel, richtig: true }, ...falsche.map((t) => ({ text: t, richtig: false }))]),
    hilfe: `Die gesuchte Größe ${gesucht} muss allein links vom Gleichheitszeichen stehen. Prüfe: Was kommt in den Zähler (oben), was in den Nenner (unten)?`
  });

  // Einsetzen: Zeile für die gesuchte Größe mit Zahlen
  const einsetzZeilen = zeilen.filter((z) => /Einsetz|Eingesetzt/.test(z.label) || (passt(z.formel) && /\d/.test(z.formel) && !z.ergebnis));
  const einsetzen = einsetzZeilen.length ? einsetzZeilen[einsetzZeilen.length - 1].formel : null;
  if (einsetzen) {
    // Ergebnisteil abschneiden: nur bis zum Ende der eingesetzten Rechnung
    const teile = einsetzen.split(/\s[=≈]\s/);
    const ziel = teile.length >= 2 ? `${teile[0]} = ${teile.find((t, i) => i > 0 && /\d/.test(t)) || teile[1]}` : einsetzen;
    const varianten = new Set();
    const vertauscht = tauscheErsteGroessen(ziel, true);
    if (vertauscht && vertauscht !== ziel) varianten.add(vertauscht);
    if (/\s\/\s/.test(ziel)) varianten.add(ziel.replace(/\s\/\s/, " · "));
    else if (/\s·\s/.test(ziel)) varianten.add(ziel.replace(/\s·\s/, " / "));
    // Nur wirklich falsche Varianten: gleicher Zahlenwert (z. B. 5 A · 12 V = 12 V · 5 A) fliegt raus
    const wertZiel = rechneAus(ziel);
    const falscheE = [...varianten]
      .filter((v) => normal(v) !== normal(ziel))
      .filter((v) => {
        const w = rechneAus(v);
        return wertZiel === null || w === null || Math.abs(w - wertZiel) > Math.abs(wertZiel) * 1e-6;
      })
      .slice(0, 2);
    if (falscheE.length) {
      schritte.push({
        frage: "Schritt 2: Welche Rechnung ist richtig eingesetzt?",
        optionen: mischeFisherYates([{ text: ziel, richtig: true }, ...falscheE.map((t) => ({ text: t, richtig: false }))]),
        hilfe: "Vergleiche mit deiner Formel aus Schritt 1: Steht jeder Wert an derselben Stelle wie sein Formelzeichen?"
      });
    }
  }
  return schritte.length ? schritte : null;
}

/**
 * Zeichnet die geführten Schritte.
 * @param {ReturnType<typeof baueGefuehrteSchritte>} schritte
 * @param {{ index: number, falsch: Set<number> }} zustand
 * @param {() => void} neuZeichnen
 */
export function erstelleGefuehrteSchritte(schritte, zustand, neuZeichnen) {
  const box = document.createElement("section");
  box.className = "rechen-gefuehrt";
  box.setAttribute("aria-label", "Schritt für Schritt");

  schritte.forEach((schritt, i) => {
    if (i > zustand.index) return;
    const fertig = i < zustand.index;
    const teil = document.createElement("div");
    teil.className = `rechen-gefuehrt-schritt${fertig ? " erledigt" : ""}`;
    const frage = document.createElement("p");
    frage.className = "rechen-gefuehrt-frage";
    frage.textContent = schritt.frage;
    teil.append(frage);

    if (fertig) {
      const richtig = schritt.optionen.find((o) => o.richtig);
      const z = document.createElement("p");
      z.className = "rechen-gefuehrt-loesung";
      z.append("✓ ", erstelleFormel(richtig.text));
      teil.append(z);
    } else {
      const liste = document.createElement("div");
      liste.className = "rechen-gefuehrt-optionen";
      schritt.optionen.forEach((o, k) => {
        const knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "lektion-option rechen-gefuehrt-option";
        const falsch = zustand.falsch.has(k);
        if (falsch) {
          knopf.disabled = true;
          knopf.classList.add("lektion-option-falsch");
        }
        const zeichen = document.createElement("span");
        zeichen.className = "lektion-option-zeichen";
        zeichen.setAttribute("aria-hidden", "true");
        zeichen.textContent = falsch ? "✗" : String.fromCharCode(65 + k);
        const inhalt = document.createElement("span");
        inhalt.className = "lektion-option-text";
        inhalt.append(erstelleFormel(o.text, { gross: true }));
        knopf.append(zeichen, inhalt);
        knopf.addEventListener("click", () => {
          if (o.richtig) {
            zustand.index += 1;
            zustand.falsch = new Set();
          } else {
            zustand.falsch.add(k);
          }
          neuZeichnen();
        });
        liste.append(knopf);
      });
      teil.append(liste);
      if (zustand.falsch.size) {
        const tipp = document.createElement("div");
        tipp.className = "lektion-tipp";
        tipp.setAttribute("role", "status");
        const p = document.createElement("p");
        const b = document.createElement("strong");
        b.textContent = "Tipp: ";
        p.append(b, schritt.hilfe);
        tipp.append(p);
        teil.append(tipp);
      }
    }
    box.append(teil);
  });

  if (zustand.index >= schritte.length) {
    const weiter = document.createElement("p");
    weiter.className = "rechen-gefuehrt-fertig";
    weiter.textContent = "Super! Jetzt rechne aus und gib dein Ergebnis unten ein.";
    box.append(weiter);
  }
  return box;
}
