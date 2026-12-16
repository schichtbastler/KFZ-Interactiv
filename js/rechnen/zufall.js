// app/js/rechnen/zufall.js (Gemini, Paket 5)

const SCHMALES_LEERZEICHEN = " ";

/**
 * Rundet eine Zahl kaufmännisch auf die angegebene Nachkommastellen-Anzahl
 * und vermeidet "-0".
 *
 * @param {number} wert
 * @param {number} [stellen=2]
 * @returns {number}
 */
export function runde(wert, stellen = 2) {
  if (!Number.isFinite(wert)) {
    return 0;
  }
  const s = Math.max(0, Math.min(8, Math.trunc(stellen)));
  const faktor = 10 ** s;
  const ergebnis = Math.round((wert + Number.EPSILON) * faktor) / faktor;
  return Object.is(ergebnis, -0) ? 0 : ergebnis;
}

/**
 * Erzeugt eine zufällige Zahl im Bereich [min, max] in der Schrittweite `schritt`.
 * Vermeidet Fließkomma-Ungenauigkeiten (z. B. 12.600000000000001).
 *
 * @param {number} min
 * @param {number} max
 * @param {number} [schritt=1]
 * @returns {number}
 */
export function zufallsZahl(min, max, schritt = 1) {
  const s = schritt > 0 ? schritt : 1;
  const anzahlSchritte = Math.max(0, Math.floor((max - min) / s + 1e-9));
  const index = Math.floor(Math.random() * (anzahlSchritte + 1));
  const schrittText = String(s);
  const nachkomma = schrittText.includes(".")
    ? schrittText.split(".")[1].length
    : 0;
  return runde(min + index * s, Math.min(6, nachkomma));
}

/**
 * Wählt ein zufälliges Element aus einer nicht-leeren Liste.
 *
 * @template T
 * @param {T[]} liste
 * @returns {T}
 */
export function waehle(liste) {
  return liste[Math.floor(Math.random() * liste.length)];
}

/**
 * Formatiert eine Zahl mit deutschem Komma.
 * Bei `fest = false` (Standard) werden unnötige Nachkomma-Nullen entfernt
 * (z. B. 7.2 mit stellen = 2 -> "7,2").
 * Bei `fest = true` bleiben exakt `stellen` Nachkommastellen stehen (z. B. Euro-Beträge).
 *
 * @param {number} wert
 * @param {number} [stellen=2]
 * @param {boolean} [fest=false]
 * @returns {string}
 */
export function formatiere(wert, stellen = 2, fest = false) {
  if (!Number.isFinite(wert)) {
    return "0";
  }
  const s = Math.max(0, Math.min(6, Math.trunc(stellen)));
  const gerundet = runde(wert, s);
  const text = fest
    ? gerundet.toFixed(s)
    : Number(gerundet.toFixed(s)).toString();
  return text.replace(".", ",");
}

/**
 * Formatiert eine Zahl mit schmalem geschütztem Leerzeichen (U+202F) vor der Einheit.
 * Bei leerer Einheit wird nur die formatierte Zahl zurückgegeben.
 *
 * @param {number} wert
 * @param {number} stellen
 * @param {string} einheit
 * @param {boolean} [fest=false]
 * @returns {string}
 */
export function mitEinheit(wert, stellen, einheit, fest = false) {
  const zahlText = formatiere(wert, stellen, fest);
  if (!einheit) {
    return zahlText;
  }
  return `${zahlText}${SCHMALES_LEERZEICHEN}${einheit}`;
}

/**
 * Liefert den kleinsten Normwert aus einer aufsteigend sortierten Liste,
 * der mindestens so groß wie `wert` ist.
 *
 * @param {number} wert
 * @param {number[]} normwerte
 * @returns {number}
 */
export function naechsterNormwert(wert, normwerte) {
  for (const norm of normwerte) {
    if (norm >= wert - 1e-9) {
      return norm;
    }
  }
  return normwerte[normwerte.length - 1];
}

/**
 * Normalisiert die Schwierigkeitsstufe auf 1, 2 oder 3.
 *
 * @param {unknown} stufe
 * @returns {1|2|3}
 */
export function normalisiereStufe(stufe) {
  const n = Number(stufe);
  if (n >= 3) {
    return 3;
  }
  if (n >= 2) {
    return 2;
  }
  return 1;
}
