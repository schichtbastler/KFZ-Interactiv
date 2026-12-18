// app/js/lernpfad.js – „Heute dran“ mit Wochenziel (Claude, v0.13)
// Statt einer langen Liste schlägt die Startseite 2–3 kleine Lernhäppchen vor
// und zeigt das Wochenziel. Fortschritt wird nur auf dem Gerät gespeichert.

const SCHLUESSEL = "kfz-interactiv-lernpfad";
const ZIEL_STUFEN = [3, 5, 7];
const RECHEN_JE_EINHEIT = 5;

/** Prüft und bereinigt einen Lernpfad-Stand (auch aus einer Sicherungsdatei). */
function normalisiere(d) {
  const roh = d && typeof d === "object" && !Array.isArray(d) ? d : {};
  return {
    ziel: ZIEL_STUFEN.includes(roh.ziel) ? roh.ziel : 5,
    log: Array.isArray(roh.log)
      ? roh.log
          .filter((e) => e && typeof e === "object" && typeof e.t === "string" && !Number.isNaN(Date.parse(e.t)) && typeof e.a === "string")
          .map((e) => ({ t: e.t.slice(0, 40), a: e.a.slice(0, 20), id: typeof e.id === "string" ? e.id.slice(0, 40) : "" }))
          .slice(-500)
      : [],
    gefeiert: typeof roh.gefeiert === "string" ? roh.gefeiert.slice(0, 20) : ""
  };
}

function lade() {
  try {
    return normalisiere(JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}"));
  } catch {
    return normalisiere({});
  }
}

/** Lernpfad-Stand für die Sicherungsdatei (Claude, v0.14.1). */
export function exportiereLernpfad() {
  return lade();
}

/** Übernimmt einen Lernpfad-Stand aus einer Sicherungsdatei (wird geprüft). */
export function importiereLernpfad(daten) {
  speichere(normalisiere(daten));
}

function speichere(d) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(d));
  } catch {
    /* privater Modus: nur Anzeige ohne Speicherung */
  }
}

/** Merkt sich eine erledigte Lerneinheit (Lektion, Werkstatt, Prüfung/Übung, Rechenaufgabe). */
export function protokolliere(art, id = "") {
  const d = lade();
  d.log.push({ t: new Date().toISOString(), a: String(art), id: String(id).slice(0, 40) });
  speichere(d);
}

export function loescheLernpfad() {
  try {
    localStorage.removeItem(SCHLUESSEL);
  } catch {
    /* nichts */
  }
}

function wochenStart(datum = new Date()) {
  const d = new Date(datum);
  d.setHours(0, 0, 0, 0);
  const tag = (d.getDay() + 6) % 7; // Montag = 0
  d.setDate(d.getDate() - tag);
  return d;
}

function wochenSchluessel(datum = new Date()) {
  return wochenStart(datum).toISOString().slice(0, 10);
}

/** Zählt die Lerneinheiten der laufenden Woche. */
function zaehleWoche(log) {
  const start = wochenStart().getTime();
  let einheiten = 0;
  let rechnen = 0;
  for (const e of log) {
    if (new Date(e.t).getTime() < start) continue;
    if (e.a === "rechnen") rechnen += 1;
    else einheiten += 1;
  }
  return einheiten + Math.floor(rechnen / RECHEN_JE_EINHEIT);
}

function heuteSchonGelernt(log) {
  const heute = new Date().toDateString();
  return log.some((e) => new Date(e.t).toDateString() === heute);
}

/**
 * Wählt bis zu drei Vorschläge.
 * @param {{ lektionen: Array, lernfelder: Array, ergebnisse: object, rechenStatistik: object, themen: Array }} daten
 */
export function waehleVorschlaege({ lektionen, lernfelder, ergebnisse, rechenStatistik, themen }) {
  const lfInfo = new Map(lernfelder.map((lf) => [lf.id, lf]));
  const passend = lektionen
    .filter((l) => lfInfo.has(l.lernfeld))
    .sort((a, b) => {
      const la = lfInfo.get(a.lernfeld);
      const lb = lfInfo.get(b.lernfeld);
      const bbA = a.lernfeld.startsWith("BB") ? 1 : 0;
      const bbB = b.lernfeld.startsWith("BB") ? 1 : 0;
      return (la.jahr - lb.jahr) || (bbA - bbB) || ((la.nr || 0) - (lb.nr || 0)) || ((a.reihenfolge || 0) - (b.reihenfolge || 0));
    });
  const vorschlaege = [];

  // 1. Nächste neue Lektion
  const neu = passend.find((l) => !ergebnisse[l.id]);
  if (neu) {
    vorschlaege.push({
      art: "neu",
      symbol: "\u{1F4D8}",
      titel: neu.titel,
      grund: `Neue Lektion · ca. ${neu.dauerMin || 15} Min.`,
      href: `#/lektion/${neu.id}`
    });
  }

  // 2. Wiederholen: schwächstes Ergebnis oder lange nicht mehr angesehen
  const erledigt = passend.filter((l) => ergebnisse[l.id]);
  const quote = (l) => {
    const e = ergebnisse[l.id];
    return e.maxPunkte > 0 ? e.punkte / e.maxPunkte : 1;
  };
  const schwach = erledigt.filter((l) => quote(l) < 0.75).sort((a, b) => quote(a) - quote(b))[0];
  const vierzehnTage = Date.now() - 14 * 24 * 3600 * 1000;
  const lange = erledigt
    .filter((l) => ergebnisse[l.id].abgeschlossenAm && new Date(ergebnisse[l.id].abgeschlossenAm).getTime() < vierzehnTage)
    .sort((a, b) => new Date(ergebnisse[a.id].abgeschlossenAm) - new Date(ergebnisse[b.id].abgeschlossenAm))[0];
  const wiederholen = schwach || lange;
  if (wiederholen) {
    const e = ergebnisse[wiederholen.id];
    vorschlaege.push({
      art: "wiederholen",
      symbol: "\u{1F501}",
      titel: wiederholen.titel,
      grund: schwach
        ? `Wiederholen · beim letzten Mal ${e.punkte} von ${e.maxPunkte} richtig`
        : "Auffrischen · schon länger her",
      href: `#/lektion/${wiederholen.id}`
    });
  }

  // 3. Rechnen: schwächstes Thema oder ein neues aus den eigenen Lernfeldern
  const meineLf = new Set(lernfelder.map((lf) => lf.id));
  const passendeThemen = themen.filter((t) => meineLf.has(t.lernfeld) || String(t.lernfeld).startsWith("BB"));
  const statistik = rechenStatistik || {};
  const schwachesThema = passendeThemen
    .filter((t) => statistik[t.id] && statistik[t.id].versuche >= 3 && statistik[t.id].richtig / statistik[t.id].versuche < 0.7)
    .sort((a, b) => statistik[a.id].richtig / statistik[a.id].versuche - statistik[b.id].richtig / statistik[b.id].versuche)[0];
  const neuesThema = passendeThemen.find((t) => !statistik[t.id]);
  const thema = schwachesThema || neuesThema;
  if (thema) {
    vorschlaege.push({
      art: "rechnen",
      symbol: "\u{1F9EE}",
      titel: `Rechnen: ${thema.titel}`,
      grund: schwachesThema ? "Üben, bis es sitzt · 5 Aufgaben" : "Neues Rechenthema · 5 Aufgaben",
      href: `#/rechnen/${thema.id}`
    });
  }
  return vorschlaege.slice(0, 3);
}

/**
 * Karte „Heute dran“ für die Startseite.
 * @param {ReturnType<typeof waehleVorschlaege>} vorschlaege
 * @param {() => void} neuZeichnen
 */
export function erstelleLernpfadKarte(vorschlaege, neuZeichnen) {
  const d = lade();
  const geschafft = zaehleWoche(d.log);
  const zielErreicht = geschafft >= d.ziel;

  const karte = document.createElement("section");
  karte.className = "karte lernpfad-karte";
  karte.setAttribute("aria-labelledby", "lernpfad-titel");

  const titel = document.createElement("h2");
  titel.id = "lernpfad-titel";
  titel.className = "lernpfad-titel";
  titel.textContent = "Heute dran";
  karte.append(titel);

  if (zielErreicht) {
    const feier = document.createElement("div");
    feier.className = "lernpfad-feier";
    feier.setAttribute("role", "status");
    const neuGeschafft = d.gefeiert !== wochenSchluessel();
    if (neuGeschafft) {
      feier.classList.add("lernpfad-feier-neu");
      d.gefeiert = wochenSchluessel();
      speichere(d);
    }
    feier.textContent = "\u{1F389} Wochenziel geschafft! Stark – alles, was du jetzt noch machst, ist Bonus.";
    karte.append(feier);
  } else if (!heuteSchonGelernt(d.log)) {
    const motiv = document.createElement("p");
    motiv.className = "lernpfad-motivation";
    motiv.textContent = "Schon 10 Minuten am Tag bringen dich spürbar weiter. Such dir eins aus:";
    karte.append(motiv);
  } else {
    const motiv = document.createElement("p");
    motiv.className = "lernpfad-motivation";
    motiv.textContent = "Gut gemacht – heute hast du schon gelernt. Lust auf noch ein Häppchen?";
    karte.append(motiv);
  }

  if (vorschlaege.length) {
    const liste = document.createElement("ul");
    liste.className = "lernpfad-liste";
    for (const v of vorschlaege) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = `lernpfad-eintrag lernpfad-${v.art}`;
      a.href = v.href;
      const symbol = document.createElement("span");
      symbol.className = "lernpfad-symbol";
      symbol.setAttribute("aria-hidden", "true");
      symbol.textContent = v.symbol;
      const text = document.createElement("span");
      text.className = "lernpfad-text";
      const t = document.createElement("span");
      t.className = "lernpfad-eintrag-titel";
      t.textContent = v.titel;
      const g = document.createElement("span");
      g.className = "lernpfad-grund";
      g.textContent = v.grund;
      text.append(t, g);
      const pfeil = document.createElement("span");
      pfeil.className = "lernpfad-pfeil";
      pfeil.setAttribute("aria-hidden", "true");
      pfeil.textContent = "›";
      a.append(symbol, text, pfeil);
      li.append(a);
      liste.append(li);
    }
    karte.append(liste);
  } else {
    const p = document.createElement("p");
    p.textContent = "Du hast alle Lektionen deines Ausbildungsjahres geschafft. Probier eine Übungsprüfung!";
    karte.append(p);
  }

  // Wochenziel
  const woche = document.createElement("div");
  woche.className = "lernpfad-woche";
  const kopf = document.createElement("div");
  kopf.className = "lernpfad-woche-kopf";
  const label = document.createElement("span");
  label.textContent = `Wochenziel: ${Math.min(geschafft, d.ziel)} von ${d.ziel} Lerneinheiten`;
  const auswahl = document.createElement("select");
  auswahl.className = "formular-auswahl lernpfad-ziel";
  auswahl.setAttribute("aria-label", "Wochenziel ändern");
  for (const z of ZIEL_STUFEN) {
    const o = document.createElement("option");
    o.value = String(z);
    o.textContent = `${z} pro Woche`;
    if (z === d.ziel) o.selected = true;
    auswahl.append(o);
  }
  auswahl.addEventListener("change", () => {
    const neu = lade();
    neu.ziel = Number(auswahl.value);
    speichere(neu);
    neuZeichnen();
  });
  kopf.append(label, auswahl);
  const balken = document.createElement("div");
  balken.className = "fortschritt";
  balken.setAttribute("role", "progressbar");
  balken.setAttribute("aria-label", "Wochenziel");
  balken.setAttribute("aria-valuemin", "0");
  balken.setAttribute("aria-valuemax", String(d.ziel));
  balken.setAttribute("aria-valuenow", String(Math.min(geschafft, d.ziel)));
  const fuellung = document.createElement("div");
  fuellung.className = "fortschritt-balken";
  fuellung.style.width = `${Math.min(100, Math.round((geschafft / d.ziel) * 100))}%`;
  balken.append(fuellung);
  const erkl = document.createElement("p");
  erkl.className = "lernpfad-erklaerung text-gedaempft";
  erkl.textContent = `Eine Lerneinheit = eine Lektion, ein Werkstatt-Auftrag, ein Fachgespräch, eine Übung/Prüfung oder ${RECHEN_JE_EINHEIT} Rechenaufgaben.`;
  woche.append(kopf, balken, erkl);
  karte.append(woche);
  return karte;
}
