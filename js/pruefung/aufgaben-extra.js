import { mischeFisherYates, rundeHalb } from "./helfer.js";

export const EXTRA_TYPEN = ["lueckentext", "kategorien", "hotspot", "protokoll"];

/**
 * Normalisiert das Feld `richtig` bei Hotspot-Aufgaben immer zu einem Index-Array.
 * @param {object} aufgabe
 * @returns {number[]}
 */
function holeHotspotRichtige(aufgabe) {
  if (Array.isArray(aufgabe?.richtig)) {
    return Array.from(
      new Set(aufgabe.richtig.filter((i) => Number.isInteger(i) && i >= 0))
    );
  }
  if (Number.isInteger(aufgabe?.richtig) && aufgabe.richtig >= 0) {
    return [aufgabe.richtig];
  }
  return [];
}

/**
 * Bestimmt den Bewertungsstatus aus erreichten und maximalen Punkten.
 * @param {number} punkte
 * @param {number} max
 * @returns {"richtig"|"teilweise"|"falsch"}
 */
function bestimmeStatus(punkte, max) {
  if (punkte >= max) {
    return "richtig";
  }
  if (punkte <= 0) {
    return "falsch";
  }
  return "teilweise";
}

/**
 * Formatiert den Protokollwert "io"/"nio" lesbar auf Deutsch.
 * @param {unknown} wert
 * @returns {string}
 */
function formatiereIoWert(wert) {
  if (wert === "io") {
    return "i. O.";
  }
  if (wert === "nio") {
    return "n. i. O.";
  }
  return "–";
}

/**
 * Bereitet die JSON-speicherbare Darstellung (gemischte Reihenfolgen)
 * für die vier zusätzlichen Aufgabentypen vor.
 *
 * @param {object} aufgabe
 * @returns {object}
 */
export function bereiteExtraVor(aufgabe) {
  const typ = aufgabe?.typ;

  if (typ === "lueckentext") {
    const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
    return {
      lueckenReihenfolge: luecken.map((luecke) => {
        const anzahl = Array.isArray(luecke?.optionen)
          ? luecke.optionen.length
          : 0;
        return mischeFisherYates(Array.from({ length: anzahl }, (_, i) => i));
      })
    };
  }

  if (typ === "kategorien") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    return {
      elementeReihenfolge: mischeFisherYates(
        Array.from({ length: elemente.length }, (_, i) => i)
      )
    };
  }

  return {};
}

/**
 * Prüft, ob für eine Extra-Aufgabe bereits eine vollständige Antwort vorliegt.
 *
 * @param {object} aufgabe
 * @param {unknown} antwort
 * @returns {boolean}
 */
export function istExtraBeantwortet(aufgabe, antwort) {
  const typ = aufgabe?.typ;

  if (typ === "lueckentext") {
    const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
    return (
      luecken.length > 0 &&
      Array.isArray(antwort) &&
      antwort.length === luecken.length &&
      antwort.every((wert, idx) => {
        const optionen = Array.isArray(luecken[idx]?.optionen)
          ? luecken[idx].optionen
          : [];
        return (
          typeof wert === "number" &&
          Number.isInteger(wert) &&
          wert >= 0 &&
          wert < optionen.length
        );
      })
    );
  }

  if (typ === "kategorien") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    const kategorien = Array.isArray(aufgabe.kategorien)
      ? aufgabe.kategorien
      : [];
    return (
      elemente.length > 0 &&
      Array.isArray(antwort) &&
      antwort.length === elemente.length &&
      antwort.every(
        (wert) =>
          typeof wert === "number" &&
          Number.isInteger(wert) &&
          wert >= 0 &&
          wert < kategorien.length
      )
    );
  }

  if (typ === "hotspot") {
    const bereiche = Array.isArray(aufgabe.bereiche) ? aufgabe.bereiche : [];
    return (
      Array.isArray(antwort) &&
      antwort.some(
        (idx) =>
          typeof idx === "number" &&
          Number.isInteger(idx) &&
          idx >= 0 &&
          idx < bereiche.length
      )
    );
  }

  if (typ === "protokoll") {
    const zeilen = Array.isArray(aufgabe.zeilen) ? aufgabe.zeilen : [];
    return (
      zeilen.length > 0 &&
      Array.isArray(antwort) &&
      antwort.length === zeilen.length &&
      antwort.every((wert) => wert === "io" || wert === "nio")
    );
  }

  return false;
}

/**
 * Bewertet eine Extra-Aufgabe und rundet auf halbe Punkte (0,5).
 *
 * @param {object} aufgabe
 * @param {unknown} antwort
 * @returns {{ punkte: number, max: number, status: "richtig"|"teilweise"|"falsch" }}
 */
export function bewerteExtra(aufgabe, antwort) {
  const max = Number(aufgabe?.punkte) > 0 ? Number(aufgabe.punkte) : 1;
  const typ = aufgabe?.typ;
  let punkte = 0;

  if (typ === "lueckentext") {
    const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
    if (Array.isArray(antwort) && luecken.length > 0) {
      let richtig = 0;
      for (let i = 0; i < luecken.length; i += 1) {
        if (antwort[i] === luecken[i]?.richtig) {
          richtig += 1;
        }
      }
      punkte = rundeHalb(max * (richtig / luecken.length));
    }
  } else if (typ === "kategorien") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    if (Array.isArray(antwort) && elemente.length > 0) {
      let richtig = 0;
      for (let i = 0; i < elemente.length; i += 1) {
        if (antwort[i] === elemente[i]?.kategorie) {
          richtig += 1;
        }
      }
      punkte = rundeHalb(max * (richtig / elemente.length));
    }
  } else if (typ === "hotspot") {
    const bereiche = Array.isArray(aufgabe.bereiche) ? aufgabe.bereiche : [];
    const richtige = holeHotspotRichtige(aufgabe);
    const richtigSet = new Set(richtige);
    const gewaehlt = Array.isArray(antwort)
      ? Array.from(
          new Set(
            antwort.filter(
              (idx) =>
                typeof idx === "number" &&
                Number.isInteger(idx) &&
                idx >= 0 &&
                idx < bereiche.length
            )
          )
        )
      : [];

    if (richtigSet.size > 0) {
      let richtigAn = 0;
      let falschAn = 0;
      for (const idx of gewaehlt) {
        if (richtigSet.has(idx)) {
          richtigAn += 1;
        } else {
          falschAn += 1;
        }
      }
      const faktor = Math.max(0, (richtigAn - falschAn) / richtigSet.size);
      punkte = rundeHalb(max * faktor);
    }
  } else if (typ === "protokoll") {
    const zeilen = Array.isArray(aufgabe.zeilen) ? aufgabe.zeilen : [];
    if (Array.isArray(antwort) && zeilen.length > 0) {
      let richtig = 0;
      for (let i = 0; i < zeilen.length; i += 1) {
        if (antwort[i] === zeilen[i]?.richtig) {
          richtig += 1;
        }
      }
      punkte = rundeHalb(max * (richtig / zeilen.length));
    }
  }

  punkte = Math.max(0, Math.min(max, punkte));
  return {
    punkte,
    max,
    status: bestimmeStatus(punkte, max)
  };
}

/**
 * Erstellt eine gut lesbare Textdarstellung der eigenen Antwort für die Ergebnisseite.
 *
 * @param {object} aufgabe
 * @param {unknown} antwort
 * @returns {string}
 */
export function formatiereExtraAntwort(aufgabe, antwort) {
  const typ = aufgabe?.typ;

  if (typ === "lueckentext") {
    const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
    if (!Array.isArray(antwort) || luecken.length === 0) {
      return "Keine Antwort gewählt";
    }
    return luecken
      .map((luecke, idx) => {
        const gewaehlt = antwort[idx];
        const text =
          typeof gewaehlt === "number" && Array.isArray(luecke?.optionen)
            ? luecke.optionen[gewaehlt]
            : null;
        return `Lücke ${idx + 1}: ${text ?? "–"}`;
      })
      .join(" · ");
  }

  if (typ === "kategorien") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    const kategorien = Array.isArray(aufgabe.kategorien)
      ? aufgabe.kategorien
      : [];
    if (!Array.isArray(antwort) || elemente.length === 0) {
      return "Keine Einordnung getroffen";
    }
    return elemente
      .map((el, idx) => {
        const katIdx = antwort[idx];
        const katText =
          typeof katIdx === "number" ? kategorien[katIdx] : null;
        return `${el?.text ?? ""}: ${katText ?? "–"}`;
      })
      .join("\n");
  }

  if (typ === "hotspot") {
    const bereiche = Array.isArray(aufgabe.bereiche) ? aufgabe.bereiche : [];
    if (!Array.isArray(antwort) || antwort.length === 0) {
      return "Keine Stelle gewählt";
    }
    const namen = Array.from(new Set(antwort))
      .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < bereiche.length)
      .map((idx) => bereiche[idx]?.name || `Stelle ${idx + 1}`);
    return namen.length > 0 ? namen.join(" · ") : "Keine Stelle gewählt";
  }

  if (typ === "protokoll") {
    const zeilen = Array.isArray(aufgabe.zeilen) ? aufgabe.zeilen : [];
    if (!Array.isArray(antwort) || zeilen.length === 0) {
      return "Keine Bewertung abgegeben";
    }
    return zeilen
      .map((z, idx) => `${z?.pruefpunkt ?? ""}: ${formatiereIoWert(antwort[idx])}`)
      .join("\n");
  }

  return "–";
}

/**
 * Erstellt eine gut lesbare Textdarstellung der richtigen Lösung für die Ergebnisseite.
 *
 * @param {object} aufgabe
 * @returns {string}
 */
export function formatiereExtraLoesung(aufgabe) {
  const typ = aufgabe?.typ;

  if (typ === "lueckentext") {
    const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
    return luecken
      .map((luecke, idx) => {
        const text = Array.isArray(luecke?.optionen)
          ? luecke.optionen[luecke.richtig]
          : null;
        return `Lücke ${idx + 1}: ${text ?? "–"}`;
      })
      .join(" · ");
  }

  if (typ === "kategorien") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    const kategorien = Array.isArray(aufgabe.kategorien)
      ? aufgabe.kategorien
      : [];
    return elemente
      .map((el) => `${el?.text ?? ""}: ${kategorien[el?.kategorie] ?? "–"}`)
      .join("\n");
  }

  if (typ === "hotspot") {
    const bereiche = Array.isArray(aufgabe.bereiche) ? aufgabe.bereiche : [];
    const richtige = holeHotspotRichtige(aufgabe);
    return richtige
      .map((idx) => bereiche[idx]?.name || `Stelle ${idx + 1}`)
      .join(" · ");
  }

  if (typ === "protokoll") {
    const zeilen = Array.isArray(aufgabe.zeilen) ? aufgabe.zeilen : [];
    return zeilen
      .map((z) => `${z?.pruefpunkt ?? ""}: ${formatiereIoWert(z?.richtig)}`)
      .join("\n");
  }

  return "";
}
