// app/js/speicher.js
import { protokolliere, loescheLernpfad, exportiereLernpfad, importiereLernpfad } from "./lernpfad.js";

const SPEICHER_SCHLUESSEL = "kfz-interactiv-v1";
const AKTUELLE_VERSION = 1;
const GUELTIGE_SCHWERPUNKTE = new Set(["P", "N", "M", "S", "K"]);

/**
 * Erstellt ein frisches Standard-Datenobjekt.
 */
function erstelleStandardDaten() {
  return {
    version: AKTUELLE_VERSION,
    profil: null,
    fortschritt: {},
    lektionen: {},
    werkstatt: {},
    pruefungen: [],
    rechnen: {},
    zuletztGesichert: null
  };
}

const ERLAUBTE_ID = /^[A-Za-z0-9-]{1,40}$/;
const FACHGESPRAECH_SCHLUESSEL = "kfz-interactiv-fachgespraech";

/** Prüft die Fachgespräch-Bestwerte { [id]: { beste, letztes, datum } } (Claude, v0.14.1). */
function normalisiereFachgespraech(roh) {
  const aus = {};
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return aus;
  for (const [id, e] of Object.entries(roh).slice(0, 200)) {
    if (!ERLAUBTE_ID.test(id) || !e || typeof e !== "object") continue;
    const beste = Number(e.beste);
    if (!Number.isFinite(beste)) continue;
    const letztes = Number(e.letztes);
    aus[id] = {
      beste: Math.min(100, Math.max(0, Math.round(beste))),
      letztes: Math.min(100, Math.max(0, Math.round(Number.isFinite(letztes) ? letztes : beste))),
      datum: typeof e.datum === "string" && !Number.isNaN(Date.parse(e.datum)) ? e.datum.slice(0, 40) : null
    };
  }
  return aus;
}

function ladeFachgespraechRoh() {
  try {
    return normalisiereFachgespraech(JSON.parse(window.localStorage.getItem(FACHGESPRAECH_SCHLUESSEL) || "{}"));
  } catch {
    return {};
  }
}

/**
 * Prüft und normalisiert ein Datenobjekt streng nach dem Datenmodell.
 * @param {unknown} rohdaten
 * @returns {{ gueltig: boolean, daten: object, fehler?: string }}
 */
function pruefeUndNormalisiere(rohdaten) {
  if (!rohdaten || typeof rohdaten !== "object" || Array.isArray(rohdaten)) {
    return {
      gueltig: false,
      daten: erstelleStandardDaten(),
      fehler: "Die Datei enthält kein gültiges Sicherungsformat."
    };
  }

  if (rohdaten.version !== AKTUELLE_VERSION) {
    return {
      gueltig: false,
      daten: erstelleStandardDaten(),
      fehler: "Die Sicherung hat eine nicht unterstützte Version."
    };
  }

  // Profil prüfen
  let profil = null;
  if (rohdaten.profil !== null && rohdaten.profil !== undefined) {
    if (typeof rohdaten.profil !== "object" || Array.isArray(rohdaten.profil)) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: "Das gespeicherte Profil ist ungültig."
      };
    }

    const jahr = Number(rohdaten.profil.jahr);
    const schwerpunkt =
      rohdaten.profil.schwerpunkt === null ? null : rohdaten.profil.schwerpunkt;

    if (!Number.isInteger(jahr) || jahr < 1 || jahr > 4) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: "Das Ausbildungsjahr im Profil ist ungültig."
      };
    }

    if (schwerpunkt !== null && !GUELTIGE_SCHWERPUNKTE.has(schwerpunkt)) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: "Der Schwerpunkt im Profil ist ungültig."
      };
    }

    profil = { jahr, schwerpunkt };
  }

  // Fortschritt prüfen
  if (
    !rohdaten.fortschritt ||
    typeof rohdaten.fortschritt !== "object" ||
    Array.isArray(rohdaten.fortschritt)
  ) {
    return {
      gueltig: false,
      daten: erstelleStandardDaten(),
      fehler: "Die Fortschrittsdaten sind ungültig."
    };
  }

  const fortschritt = {};
  for (const [id, wert] of Object.entries(rohdaten.fortschritt)) {
    if (!ERLAUBTE_ID.test(id)) {
      continue; // unbekannte Schlüssel aus Sicherungsdateien ignorieren (Claude, v0.10.1)
    }
    if (typeof id !== "string" || id.length === 0) {
      continue;
    }
    const zahl = Number(wert);
    if (!Number.isFinite(zahl) || zahl < 0 || zahl > 100) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: `Ungültiger Fortschrittswert für Lernfeld "${id}".`
      };
    }
    fortschritt[id] = Math.round(zahl);
  }

  // Lektionsergebnisse prüfen (optional – ältere Sicherungen haben das Feld noch nicht)
  const lektionen = {};
  if (rohdaten.lektionen !== undefined && rohdaten.lektionen !== null) {
    if (typeof rohdaten.lektionen !== "object" || Array.isArray(rohdaten.lektionen)) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: "Die Lektionsdaten sind ungültig."
      };
    }
    for (const [id, eintrag] of Object.entries(rohdaten.lektionen)) {
      if (!ERLAUBTE_ID.test(id) || !eintrag || typeof eintrag !== "object") {
        continue;
      }
      const punkte = Number(eintrag.punkte);
      const maxPunkte = Number(eintrag.maxPunkte);
      if (
        !Number.isInteger(punkte) || !Number.isInteger(maxPunkte) ||
        maxPunkte < 0 || punkte < 0 || punkte > maxPunkte
      ) {
        continue;
      }
      const datum =
        typeof eintrag.abgeschlossenAm === "string" && !Number.isNaN(Date.parse(eintrag.abgeschlossenAm))
          ? eintrag.abgeschlossenAm
          : null;
      lektionen[id] = { punkte, maxPunkte, abgeschlossenAm: datum };
    }
  }

  // Werkstatt-Ergebnisse (optional)
  const werkstatt = {};
  if (rohdaten.werkstatt && typeof rohdaten.werkstatt === "object" && !Array.isArray(rohdaten.werkstatt)) {
    for (const [id, e] of Object.entries(rohdaten.werkstatt)) {
      if (!ERLAUBTE_ID.test(id) || !e || typeof e !== "object") continue;
      const punkte = Number(e.punkte);
      const maxPunkte = Number(e.maxPunkte);
      if (!Number.isFinite(punkte) || !Number.isFinite(maxPunkte) || maxPunkte <= 0 || punkte < 0 || punkte > maxPunkte) continue;
      werkstatt[id] = {
        punkte: Math.round(punkte * 10) / 10,
        maxPunkte: Math.round(maxPunkte * 10) / 10,
        datum: typeof e.datum === "string" && !Number.isNaN(Date.parse(e.datum)) ? e.datum : null
      };
    }
  }

  // Prüfungsverlauf (optional, höchstens 50 Einträge)
  const pruefungen = [];
  if (Array.isArray(rohdaten.pruefungen)) {
    for (const e of rohdaten.pruefungen.slice(-50)) {
      if (!e || typeof e !== "object" || !ERLAUBTE_ID.test(String(e.bereich))) continue;
      const punkte = Number(e.punkte);
      if (!Number.isFinite(punkte) || punkte < 0 || punkte > 100) continue;
      pruefungen.push({
        bereich: String(e.bereich),
        modus: e.modus === "uebung" ? "uebung" : "pruefung",
        punkte: Math.round(punkte),
        note: Number.isInteger(e.note) && e.note >= 1 && e.note <= 6 ? e.note : null,
        dauerSek: Number.isFinite(Number(e.dauerSek)) ? Math.max(0, Math.round(Number(e.dauerSek))) : null,
        schwaechen: Array.isArray(e.schwaechen) ? e.schwaechen.filter((x) => ERLAUBTE_ID.test(String(x))).slice(0, 20) : [],
        datum: typeof e.datum === "string" && !Number.isNaN(Date.parse(e.datum)) ? e.datum : null
      });
    }
  }

  // Rechentrainer-Statistik (optional)
  const rechnen = {};
  if (rohdaten.rechnen && typeof rohdaten.rechnen === "object" && !Array.isArray(rohdaten.rechnen)) {
    for (const [id, e] of Object.entries(rohdaten.rechnen)) {
      if (!ERLAUBTE_ID.test(id) || !e || typeof e !== "object") continue;
      const zahl = (w) => (Number.isInteger(Number(w)) && Number(w) >= 0 ? Number(w) : 0);
      const versuche = zahl(e.versuche);
      rechnen[id] = {
        versuche,
        richtig: Math.min(zahl(e.richtig), versuche),
        serie: zahl(e.serie),
        bestSerie: zahl(e.bestSerie),
        datum: typeof e.datum === "string" && !Number.isNaN(Date.parse(e.datum)) ? e.datum : null
      };
    }
  }

  // Sicherungsdatum prüfen
  let zuletztGesichert = null;
  if (
    rohdaten.zuletztGesichert !== null &&
    rohdaten.zuletztGesichert !== undefined
  ) {
    if (
      typeof rohdaten.zuletztGesichert !== "string" ||
      Number.isNaN(Date.parse(rohdaten.zuletztGesichert))
    ) {
      return {
        gueltig: false,
        daten: erstelleStandardDaten(),
        fehler: "Das Sicherungsdatum in der Datei ist ungültig."
      };
    }
    zuletztGesichert = rohdaten.zuletztGesichert;
  }

  return {
    gueltig: true,
    daten: {
      version: AKTUELLE_VERSION,
      profil,
      fortschritt,
      lektionen,
      werkstatt,
      pruefungen,
      rechnen,
      zuletztGesichert
    }
  };
}

/**
 * Lädt den gespeicherten Stand aus localStorage.
 * Liefert bei Fehlern oder fehlendem Eintrag immer ein gültiges Standardobjekt.
 */
export function laden() {
  try {
    const rohText = window.localStorage.getItem(SPEICHER_SCHLUESSEL);
    if (!rohText) {
      return erstelleStandardDaten();
    }
    const geparst = JSON.parse(rohText);
    const pruefung = pruefeUndNormalisiere(geparst);
    return pruefung.gueltig ? pruefung.daten : erstelleStandardDaten();
  } catch {
    return erstelleStandardDaten();
  }
}

/**
 * Speichert das Datenobjekt in localStorage.
 * Fängt Speicherfehler ab und stürzt nie ab.
 * @param {object} daten
 * @returns {boolean} true bei Erfolg, sonst false
 */
export function speichern(daten) {
  try {
    const pruefung = pruefeUndNormalisiere(daten);
    if (!pruefung.gueltig) {
      return false;
    }
    window.localStorage.setItem(
      SPEICHER_SCHLUESSEL,
      JSON.stringify(pruefung.daten)
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Setzt alle gespeicherten Fortschritts- und Profildaten zurück.
 * @returns {object} Frisches Standard-Datenobjekt
 */
export function zuruecksetzen() {
  try {
    window.localStorage.removeItem(SPEICHER_SCHLUESSEL);
    // auch laufende Prüfung und Install-Hinweis entfernen (Claude, v0.10.1)
    window.localStorage.removeItem("kfz-interactiv-laufende-pruefung");
    window.localStorage.removeItem("kfz-interactiv-install-hinweis-bis");
    // Lernpfad und Hilfe-Einstellungen (Claude, v0.13)
    window.localStorage.removeItem("kfz-interactiv-einfach-offen");
    window.localStorage.removeItem("kfz-interactiv-rechnen-schritte");
    window.localStorage.removeItem("kfz-interactiv-fachgespraech");
  } catch {
    // Fehler ignorieren
  }
  loescheLernpfad();
  return erstelleStandardDaten();
}

/**
 * Exportiert den aktuellen Stand als JSON-Datei mit Datum im Dateinamen
 * und aktualisiert `zuletztGesichert`.
 *
 * iPhone: In installierten Web-Apps funktioniert ein normaler Download oft nicht.
 * Deshalb wird zuerst das Teilen-Menü genutzt ("In Dateien sichern", AirDrop, Mail).
 * Nur wenn das nicht verfügbar ist, folgt der klassische Download.
 * WICHTIG: Direkt im Klick-Handler aufrufen (ohne vorheriges await), sonst blockiert iOS das Teilen.
 *
 * @returns {Promise<{ erfolg: boolean, abgebrochen?: boolean, daten?: object, fehler?: string }>}
 */
export async function exportierenAlsDatei() {
  try {
    const daten = laden();
    const jetzt = new Date();
    daten.zuletztGesichert = jetzt.toISOString();

    const jahr = jetzt.getFullYear();
    const monat = String(jetzt.getMonth() + 1).padStart(2, "0");
    const tag = String(jetzt.getDate()).padStart(2, "0");
    const dateiname = `kfz-interactiv-sicherung-${jahr}-${monat}-${tag}.json`;
    // Lernpfad und Fachgespräch liegen in eigenen Schlüsseln – mitsichern (v0.14.1)
    const inhalt = JSON.stringify(
      { ...daten, lernpfad: exportiereLernpfad(), fachgespraech: ladeFachgespraechRoh() },
      null,
      2
    );

    // 1. Weg: Teilen-Menü – nur auf Handy/Tablet. Am Computer (Mac-Safari, Edge unter
    // Windows) direkt herunterladen statt das Teilen-Menü zu öffnen (Claude, v0.10.1)
    const ua = navigator.userAgent || "";
    const istMobilgeraet =
      /iPhone|iPad|iPod|Android/i.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (istMobilgeraet && typeof File === "function" && navigator.canShare && navigator.share) {
      const datei = new File([inhalt], dateiname, { type: "application/json" });
      if (navigator.canShare({ files: [datei] })) {
        try {
          await navigator.share({ files: [datei], title: "KFZ-Interactiv Sicherung" });
          speichern(daten);
          return { erfolg: true, daten };
        } catch (fehler) {
          if (fehler && fehler.name === "AbortError") {
            return { erfolg: false, abgebrochen: true, fehler: "Sicherung abgebrochen." };
          }
          // sonst: weiter mit dem Download-Weg
        }
      }
    }

    // 2. Weg: klassischer Download
    const blob = new Blob([inhalt], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = dateiname;
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    speichern(daten);
    return { erfolg: true, daten };
  } catch {
    return {
      erfolg: false,
      fehler: "Die Sicherungsdatei konnte nicht erstellt werden."
    };
  }
}

/**
 * Liest eine hochgeladene JSON-Datei, prüft das Format und speichert den Stand.
 * @param {File} file
 * @returns {Promise<object>} Validierte und gespeicherte Daten
 */
export async function importierenAusDatei(file) {
  if (!file) {
    throw new Error("Es wurde keine Datei ausgewählt.");
  }

  let text;
  try {
    if (typeof file.text === "function") {
      text = await file.text();
    } else {
      text = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Datei konnte nicht gelesen werden."));
        reader.readAsText(file, "utf-8");
      });
    }
  } catch {
    throw new Error("Die ausgewählte Datei konnte nicht gelesen werden.");
  }

  let geparst;
  try {
    geparst = JSON.parse(text);
  } catch {
    throw new Error("Die Datei enthält kein gültiges JSON.");
  }

  const pruefung = pruefeUndNormalisiere(geparst);
  if (!pruefung.gueltig) {
    throw new Error(pruefung.fehler || "Ungültiges Dateiformat.");
  }

  const gespeichert = speichern(pruefung.daten);
  if (!gespeichert) {
    throw new Error(
      "Die Daten konnten nicht im Browser gespeichert werden (Speicher voll oder gesperrt)."
    );
  }

  // Optionale Zusatzdaten (ab v0.14.1, ältere Sicherungen haben sie nicht)
  if (geparst.lernpfad && typeof geparst.lernpfad === "object") {
    importiereLernpfad(geparst.lernpfad);
  }
  if (geparst.fachgespraech && typeof geparst.fachgespraech === "object") {
    try {
      window.localStorage.setItem(
        FACHGESPRAECH_SCHLUESSEL,
        JSON.stringify(normalisiereFachgespraech(geparst.fachgespraech))
      );
    } catch {
      /* Speicher voll oder gesperrt – Hauptdaten sind trotzdem übernommen */
    }
  }

  return pruefung.daten;
}

/**
 * Liefert das gespeicherte Ergebnis einer Lektion oder null.
 * @param {string} lektionId z. B. "LF03-01"
 * @returns {{ punkte: number, maxPunkte: number, abgeschlossenAm: string|null } | null}
 */
export function ladeLektionErgebnis(lektionId) {
  const daten = laden();
  return daten.lektionen[lektionId] || null;
}

/**
 * Speichert das Ergebnis einer abgeschlossenen Lektion.
 * Ein besseres Ergebnis überschreibt ein schlechteres, nie umgekehrt.
 * @param {string} lektionId
 * @param {number} punkte Anzahl der beim ersten Versuch richtig beantworteten Fragen
 * @param {number} maxPunkte Anzahl der Fragen
 * @returns {boolean} true bei Erfolg
 */
export function speichereLektionErgebnis(lektionId, punkte, maxPunkte) {
  if (!ERLAUBTE_ID.test(String(lektionId))) {
    return false;
  }
  const daten = laden();
  const bisher = daten.lektionen[lektionId];
  const besser = !bisher || punkte >= bisher.punkte;
  daten.lektionen[lektionId] = {
    punkte: besser ? Math.round(punkte) : bisher.punkte,
    maxPunkte: Math.round(maxPunkte),
    abgeschlossenAm: new Date().toISOString()
  };
  protokolliere("lektion", lektionId);
  return speichern(daten);
}

/**
 * Setzt den Fortschritt eines Lernfelds (0–100 %).
 * @param {string} lernfeldId z. B. "LF03"
 * @param {number} prozent
 * @returns {boolean} true bei Erfolg
 */
export function setzeLernfeldFortschritt(lernfeldId, prozent) {
  if (!ERLAUBTE_ID.test(String(lernfeldId))) {
    return false;
  }
  const daten = laden();
  const wert = Math.max(0, Math.min(100, Math.round(Number(prozent) || 0)));
  daten.fortschritt[lernfeldId] = wert;
  return speichern(daten);
}

/**
 * Speichert das Ergebnis eines Werkstatt-Falls. Ein besseres Ergebnis überschreibt ein schlechteres.
 * @param {string} fallId z. B. "W-T1-BREMSLICHT"
 * @param {number} punkte erreichte Punkte (auch halbe Punkte möglich)
 * @param {number} maxPunkte
 * @returns {boolean}
 */
export function speichereWerkstattErgebnis(fallId, punkte, maxPunkte) {
  if (!ERLAUBTE_ID.test(String(fallId))) return false;
  const daten = laden();
  const bisher = daten.werkstatt[fallId];
  if (bisher && bisher.punkte / bisher.maxPunkte > punkte / maxPunkte) {
    bisher.datum = new Date().toISOString();
  } else {
    daten.werkstatt[fallId] = { punkte, maxPunkte, datum: new Date().toISOString() };
  }
  protokolliere("werkstatt", fallId);
  return speichern(daten);
}

/** @returns {{ punkte:number, maxPunkte:number, datum:string|null } | null} */
export function ladeWerkstattErgebnis(fallId) {
  return laden().werkstatt[fallId] || null;
}

/**
 * Hängt ein Prüfungsergebnis an den Verlauf an (es bleiben die letzten 50).
 * @param {{ bereich:string, modus:"pruefung"|"uebung", punkte:number, note:number|null, dauerSek:number|null, schwaechen:string[] }} ergebnis
 *        punkte = 0–100 (Prozent der erreichbaren Punkte), schwaechen = Lernfeld-IDs mit Fehlern
 * @returns {boolean}
 */
export function speicherePruefung(ergebnis) {
  const daten = laden();
  daten.pruefungen.push({ ...ergebnis, datum: new Date().toISOString() });
  daten.pruefungen = daten.pruefungen.slice(-50);
  protokolliere("pruefung", (ergebnis && (ergebnis.bereich || ergebnis.bereichId)) || "");
  return speichern(daten);
}

/** @returns {Array} Verlauf, ältester Eintrag zuerst */
export function ladePruefungsverlauf() {
  return laden().pruefungen;
}

/**
 * Zählt eine Rechenaufgabe für ein Thema des Rechentrainers.
 * @param {string} themaId z. B. "ohm"
 * @param {boolean} richtig
 * @returns {boolean}
 */
export function speichereRechenErgebnis(themaId, richtig) {
  if (!ERLAUBTE_ID.test(String(themaId))) return false;
  const daten = laden();
  const e = daten.rechnen[themaId] || { versuche: 0, richtig: 0, serie: 0, bestSerie: 0, datum: null };
  e.versuche += 1;
  if (richtig) {
    e.richtig += 1;
    e.serie += 1;
    e.bestSerie = Math.max(e.bestSerie, e.serie);
  } else {
    e.serie = 0;
  }
  e.datum = new Date().toISOString();
  daten.rechnen[themaId] = e;
  protokolliere("rechnen", themaId);
  return speichern(daten);
}

/** @returns {Object<string,{versuche:number,richtig:number,serie:number,bestSerie:number,datum:string|null}>} */
export function ladeRechenStatistik() {
  return laden().rechnen;
}
