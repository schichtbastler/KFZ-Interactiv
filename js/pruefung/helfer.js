// app/js/pruefung/helfer.js

/** Hält den Tastaturfokus innerhalb eines Dialogs (Tab / Umschalt+Tab), Claude v0.10.1 */
function fokusFalle(container, event) {
  if (event.key !== "Tab" || !container) return;
  const fokussierbar = [...container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (fokussierbar.length === 0) return;
  const erstes = fokussierbar[0];
  const letztes = fokussierbar[fokussierbar.length - 1];
  if (event.shiftKey && document.activeElement === erstes) {
    event.preventDefault();
    letztes.focus();
  } else if (!event.shiftKey && document.activeElement === letztes) {
    event.preventDefault();
    erstes.focus();
  } else if (!container.contains(document.activeElement)) {
    event.preventDefault();
    erstes.focus();
  }
}


/**
 * Mischt ein Array mittels Fisher-Yates (liefert eine neue Kopie).
 * @template T
 * @param {T[]} liste
 * @returns {T[]}
 */
export function mischeFisherYates(liste) {
  const kopie = liste.slice();
  for (let i = kopie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const zwischen = kopie[i];
    kopie[i] = kopie[j];
    kopie[j] = zwischen;
  }
  return kopie;
}

/**
 * Erzeugt eine gemischte Indexfolge [0..anzahl-1], die bei anzahl > 1
 * nicht mit der ursprünglichen Reihenfolge übereinstimmt.
 * @param {number} anzahl
 * @returns {number[]}
 */
export function mischeNichtIdentisch(anzahl) {
  const basis = Array.from({ length: anzahl }, (_, i) => i);
  if (anzahl <= 1) {
    return basis;
  }
  for (let versuch = 0; versuch < 10; versuch += 1) {
    const gemischt = mischeFisherYates(basis);
    if (gemischt.some((wert, idx) => wert !== idx)) {
      return gemischt;
    }
  }
  // Deterministischer Fallback: zyklische Verschiebung um 1
  return basis.slice(1).concat(basis[0]);
}

/**
 * Rundet einen Punktwert auf halbe Punkte (0,5).
 * @param {number} wert
 * @returns {number}
 */
export function rundeHalb(wert) {
  if (!Number.isFinite(wert)) {
    return 0;
  }
  return Math.round(wert * 2) / 2;
}

/**
 * Formatiert eine Zahl mit deutschem Komma (ohne unnötige Nullen).
 * @param {number} wert
 * @param {number} [maxStellen=2]
 * @returns {string}
 */
export function formatiereZahlDE(wert, maxStellen = 2) {
  if (!Number.isFinite(wert)) {
    return "0";
  }
  const gerundet = Number(wert.toFixed(maxStellen));
  const sauber = Object.is(gerundet, -0) ? 0 : gerundet;
  return String(sauber).replace(".", ",");
}

/**
 * Parst eine Zahleneingabe mit Komma oder Punkt.
 * @param {unknown} eingabe
 * @returns {number|null}
 */
export function parseZahlDE(eingabe) {
  if (typeof eingabe === "number") {
    return Number.isFinite(eingabe) ? eingabe : null;
  }
  const bereinigt = String(eingabe ?? "")
    .trim()
    .replace(/\s+/g, "")
    .replace(",", ".");
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(bereinigt)) {
    return null;
  }
  const zahl = Number(bereinigt);
  return Number.isFinite(zahl) ? zahl : null;
}

/**
 * Formatiert Sekunden als Timer-Anzeige (MM:SS oder H:MM:SS).
 * @param {number} sekunden
 * @returns {string}
 */
export function formatiereTimer(sekunden) {
  const gesamt = Math.max(0, Math.floor(sekunden));
  const std = Math.floor(gesamt / 3600);
  const min = Math.floor((gesamt % 3600) / 60);
  const sek = gesamt % 60;
  const mm = String(min).padStart(2, "0");
  const ss = String(sek).padStart(2, "0");
  return std > 0 ? `${std}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Formatiert Sekunden als lesbaren Text ("12 Min. 30 Sek.").
 * @param {number} sekunden
 * @returns {string}
 */
export function formatiereDauerText(sekunden) {
  const gesamt = Math.max(0, Math.round(sekunden));
  const min = Math.floor(gesamt / 60);
  const sek = gesamt % 60;
  if (min === 0) {
    return `${sek} Sek.`;
  }
  if (sek === 0) {
    return `${min} Min.`;
  }
  return `${min} Min. ${sek} Sek.`;
}

/**
 * Erstellt einen sicheren relativen Pfad unter ./inhalte/grafiken/.
 * @param {string} datei
 * @returns {string|null}
 */
export function baueGrafikPfad(datei) {
  const bereinigt = String(datei || "").trim().replace(/^\/+/, "");
  if (!bereinigt || bereinigt.includes("..")) {
    return null;
  }
  const kodiert = bereinigt
    .split("/")
    .map((teil) => encodeURIComponent(teil))
    .join("/");
  return `./inhalte/grafiken/${kodiert}`;
}

/**
 * Erstellt eine Grafik-Abbildung mit <img> (nie inline SVG).
 * @param {string} datei
 * @param {string} [altText]
 * @returns {HTMLElement|null}
 */
export function erstelleGrafikFigur(datei, altText = "") {
  const pfad = baueGrafikPfad(datei);
  if (!pfad) {
    return null;
  }
  const figur = document.createElement("figure");
  figur.className = "pruef-grafik-rahmen";

  const bild = document.createElement("img");
  bild.className = "pruef-grafik-bild";
  bild.src = pfad;
  bild.alt = String(altText || "Abbildung zur Aufgabe");
  bild.loading = "lazy";

  figur.append(bild);
  return figur;
}

/**
 * Ermittelt die Note anhand des Notenschlüssels (erster Eintrag mit prozent >= ab).
 * @param {number} prozent
 * @param {Array<{ ab: number, note: number, text?: string }>} notenschluessel
 * @returns {{ note: number, text: string }}
 */
export function berechneNote(prozent, notenschluessel) {
  const standardTexte = {
    1: "sehr gut",
    2: "gut",
    3: "befriedigend",
    4: "ausreichend",
    5: "mangelhaft",
    6: "ungenügend"
  };

  const sortiert = Array.isArray(notenschluessel)
    ? notenschluessel.slice().sort((a, b) => b.ab - a.ab)
    : [
        { ab: 92, note: 1, text: "sehr gut" },
        { ab: 81, note: 2, text: "gut" },
        { ab: 67, note: 3, text: "befriedigend" },
        { ab: 50, note: 4, text: "ausreichend" },
        { ab: 30, note: 5, text: "mangelhaft" },
        { ab: 0, note: 6, text: "ungenügend" }
      ];

  for (const eintrag of sortiert) {
    if (prozent >= eintrag.ab) {
      return {
        note: eintrag.note,
        text: eintrag.text || standardTexte[eintrag.note] || ""
      };
    }
  }

  return { note: 6, text: "ungenügend" };
}

/**
 * Öffnet einen eigenen barrierearmen Bestätigungs-Dialog in der Seite
 * (Ersatz für window.confirm).
 * @param {HTMLElement} ziel
 * @param {{
 *   titel: string,
 *   text: string,
 *   bestaetigenText: string,
 *   abbrechenText?: string,
 *   gefahr?: boolean,
 *   onBestaetigen: () => void,
 *   onAbbrechen?: () => void,
 *   rueckkehrElement?: HTMLElement|null
 * }} optionen
 * @returns {{ schliessen: () => void }}
 */
export function oeffneBestaetigungsDialog(ziel, optionen) {
  const hintergrund = document.createElement("div");
  hintergrund.className = "pruef-dialog-hintergrund";

  const dialog = document.createElement("div");
  dialog.className = "karte pruef-dialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");

  const titelId = `pruef-dialog-titel-${Math.random().toString(36).slice(2, 8)}`;
  dialog.setAttribute("aria-labelledby", titelId);

  const titel = document.createElement("h3");
  titel.id = titelId;
  titel.textContent = optionen.titel;

  const text = document.createElement("p");
  text.textContent = optionen.text;

  const knoepfe = document.createElement("div");
  knoepfe.className = "knopf-gruppe";

  const abbrechenKnopf = document.createElement("button");
  abbrechenKnopf.type = "button";
  abbrechenKnopf.className = optionen.gefahr ? "knopf knopf-primaer" : "knopf";
  abbrechenKnopf.textContent = optionen.abbrechenText || "Abbrechen";

  const bestaetigenKnopf = document.createElement("button");
  bestaetigenKnopf.type = "button";
  bestaetigenKnopf.className = optionen.gefahr
    ? "knopf pruef-knopf-gefahr"
    : "knopf knopf-primaer";
  bestaetigenKnopf.textContent = optionen.bestaetigenText;

  let geschlossen = false;

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      schliessen(true);
    }
    fokusFalle(hintergrund, event);
  };

  const schliessen = (mitAbbruchCallback = false) => {
    if (geschlossen) {
      return;
    }
    geschlossen = true;
    document.removeEventListener("keydown", onKeyDown);
    hintergrund.remove();
    if (mitAbbruchCallback && typeof optionen.onAbbrechen === "function") {
      optionen.onAbbrechen();
    }
    if (optionen.rueckkehrElement && optionen.rueckkehrElement.isConnected) {
      optionen.rueckkehrElement.focus();
    }
  };

  abbrechenKnopf.addEventListener("click", () => schliessen(true));
  bestaetigenKnopf.addEventListener("click", () => {
    schliessen(false);
    optionen.onBestaetigen();
  });
  hintergrund.addEventListener("click", (event) => {
    if (event.target === hintergrund) {
      schliessen(true);
    }
  });
  document.addEventListener("keydown", onKeyDown);

  knoepfe.append(abbrechenKnopf, bestaetigenKnopf);
  dialog.append(titel, text, knoepfe);
  hintergrund.append(dialog);
  ziel.append(hintergrund);
  abbrechenKnopf.focus();

  return { schliessen: () => schliessen(false) };
}

const FOKUSIERBAR =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Merkt sich, welches Bedienelement in `wurzel` gerade den Tastaturfokus hat,
 * damit er nach einem Neuzeichnen wiederhergestellt werden kann (v0.14.1).
 * @param {HTMLElement} wurzel
 */
export function merkeFokus(wurzel) {
  const aktiv = document.activeElement;
  if (!aktiv || aktiv === document.body || !wurzel.contains(aktiv)) return null;
  const liste = Array.from(wurzel.querySelectorAll(FOKUSIERBAR));
  return {
    index: liste.indexOf(aktiv),
    tag: aktiv.tagName,
    typ: aktiv.getAttribute("type") || "",
    name: aktiv.getAttribute("name") || "",
    wert: "value" in aktiv ? String(aktiv.value) : "",
    label: aktiv.getAttribute("aria-label") || "",
    text: (aktiv.textContent || "").trim().slice(0, 80)
  };
}

/**
 * Setzt den gemerkten Fokus nach dem Neuzeichnen wieder: zuerst auf dasselbe
 * Element (gleicher Text/Wert, z. B. ein verschobener Eintrag), sonst auf die
 * gleiche Position.
 * @param {HTMLElement} wurzel
 * @param {ReturnType<typeof merkeFokus>} merk
 */
export function stelleFokusWiederHer(wurzel, merk) {
  if (!merk) return;
  const aktiv = document.activeElement;
  if (aktiv && aktiv !== document.body && wurzel.contains(aktiv)) return;
  const liste = Array.from(wurzel.querySelectorAll(FOKUSIERBAR));
  const gleich = (e) =>
    e.tagName === merk.tag &&
    (e.getAttribute("type") || "") === merk.typ &&
    (e.getAttribute("name") || "") === merk.name &&
    (e.getAttribute("aria-label") || "") === merk.label &&
    ("value" in e ? String(e.value) : "") === merk.wert &&
    (e.textContent || "").trim().slice(0, 80) === merk.text;
  const kandidaten = liste.filter(gleich);
  let ziel = null;
  if (kandidaten.length === 1) ziel = kandidaten[0];
  else if (kandidaten.length > 1) {
    ziel = kandidaten.reduce((best, e) =>
      Math.abs(liste.indexOf(e) - merk.index) < Math.abs(liste.indexOf(best) - merk.index) ? e : best
    );
  } else if (merk.index >= 0 && liste.length) {
    ziel = liste[Math.min(merk.index, liste.length - 1)];
  }
  if (ziel) ziel.focus({ preventScroll: true });
}
