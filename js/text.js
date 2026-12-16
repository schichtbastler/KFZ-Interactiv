// app/js/text.js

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
      ziel.appendChild(document.createTextNode(zeilen[i]));
    }
  }
}

/**
 * Wandelt **fett** in <strong> und Zeilenumbrüche (\n) in <br> um.
 * Ungepaarte ** bleiben als normaler Text stehen.
 * Nutzt ausschließlich DOM-Knoten (kein innerHTML).
 *
 * @param {string} text
 * @returns {DocumentFragment}
 */
export function formatiereText(text) {
  const fragment = document.createDocumentFragment();
  if (text === null || text === undefined) {
    return fragment;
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
