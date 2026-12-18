// app/js/text.js
import { erstelleFormel, zerlegeRechenweg } from "./formel.js";

/**
 * Text mit {{Formel}}-Markierungen: Formeln im Tabellenbuch-Stil, Rest als Text (Claude, v0.12).
 * @param {Node} ziel
 * @param {string} zeile
 */
function fuegeMitFormelnEin(ziel, zeile) {
  const teile = zeile.split(/\{\{(.+?)\}\}/);
  for (let k = 0; k < teile.length; k += 1) {
    if (k % 2 === 1) {
      ziel.appendChild(erstelleFormel(teile[k]));
    } else if (teile[k].length > 0) {
      ziel.appendChild(document.createTextNode(teile[k]));
    }
  }
}

/**
 * Fügt einen Textabschnitt als Textknoten und <br>-Elemente in ein Ziel ein.
 * @param {Node} ziel
 * @param {string} abschnitt
 */
function fuegeZeilenEin(ziel, abschnitt) {
  if (!abschnitt) {
    return;
  }

  const zeilen = abschnitt.split(/\r?\n/);
  for (let i = 0; i < zeilen.length; i += 1) {
    if (i > 0) {
      ziel.appendChild(document.createElement("br"));
    }
    if (zeilen[i].length > 0) {
      fuegeMitFormelnEin(ziel, zeilen[i]);
    }
  }
}

/**
 * Wandelt **fett** in <strong> und Zeilenumbrüche (\n) in <br> um.
 * Ungepaarte ** bleiben als normaler Text stehen.
 * Nutzt ausschließlich DOM-Knoten (kein innerHTML).
 *
 * @param {string} text
 * @param {{ rechenweg?: boolean }} [optionen] rechenweg: "Formel:/Einsetzen:/Ergebnis:"-Zeilen als Formel setzen
 * @returns {DocumentFragment}
 */
export function formatiereText(text, optionen = {}) {
  const fragment = document.createDocumentFragment();
  if (text === null || text === undefined) {
    return fragment;
  }

  // Rechenweg-Zeile ("Einsetzen: I = 12 V / 3 Ω") als Formel setzen (Claude, v0.12)
  if (optionen.rechenweg) {
    const rw = zerlegeRechenweg(text);
    if (rw) {
      const label = document.createElement("span");
      label.className = "f-label";
      label.textContent = `${rw.label}:`;
      fragment.append(label, " ", erstelleFormel(rw.formel, { ergebnis: rw.ergebnis }));
      return fragment;
    }
  }

  const eingabe = String(text);
  let position = 0;

  while (position < eingabe.length) {
    const start = eingabe.indexOf("**", position);

    if (start === -1) {
      fuegeZeilenEin(fragment, eingabe.slice(position));
      break;
    }

    const ende = eingabe.indexOf("**", start + 2);

    if (ende === -1) {
      // Ungepaartes ** bleibt unverändert als normaler Text erhalten
      fuegeZeilenEin(fragment, eingabe.slice(position));
      break;
    }

    if (start > position) {
      fuegeZeilenEin(fragment, eingabe.slice(position, start));
    }

    const inhalt = eingabe.slice(start + 2, ende);
    if (inhalt.length === 0) {
      // Leeres **** als normalen Text belassen
      fuegeZeilenEin(fragment, "****");
    } else {
      const strong = document.createElement("strong");
      fuegeZeilenEin(strong, inhalt);
      fragment.appendChild(strong);
    }

    position = ende + 2;
  }

  return fragment;
}
