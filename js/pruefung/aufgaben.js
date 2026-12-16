// app/js/pruefung/aufgaben.js

import { formatiereText } from "../text.js";
import {
  mischeFisherYates,
  mischeNichtIdentisch,
  rundeHalb,
  formatiereZahlDE,
  parseZahlDE,
  erstelleGrafikFigur
} from "./helfer.js";
// Neue Aufgabentypen aus Paket 6 (Gemini), eingebunden von Claude
import {
  EXTRA_TYPEN,
  bereiteExtraVor,
  istExtraBeantwortet,
  bewerteExtra,
  formatiereExtraAntwort,
  formatiereExtraLoesung
} from "./aufgaben-extra.js";
import { erstelleExtraAufgabe } from "./aufgaben-extra-dom.js";

const IST_EXTRA = new Set(EXTRA_TYPEN);

/** Alle Aufgabentypen, die die App darstellen kann (zum Filtern unbekannter Typen). */
export const UNTERSTUETZTE_TYPEN = new Set([
  "auswahl", "abschluss", "mehrfach", "zahl", "reihenfolge", "zuordnung", "offen", ...EXTRA_TYPEN
]);

/**
 * Normalisiert den Aufgabentyp (Werkstatt-"abschluss" verhält sich wie "auswahl").
 */
function holeTyp(aufgabe) {
  return aufgabe && aufgabe.typ === "abschluss" ? "auswahl" : aufgabe?.typ;
}

/**
 * Bereitet die gemischte Darstellung für eine Aufgabe vor (speicherbar in JSON).
 * @param {object} aufgabe
 * @returns {object}
 */
export function bereiteAufgabeVor(aufgabe) {
  if (IST_EXTRA.has(aufgabe?.typ)) return bereiteExtraVor(aufgabe);
  const typ = holeTyp(aufgabe);

  if (typ === "auswahl" || typ === "mehrfach") {
    const anzahl = Array.isArray(aufgabe.optionen) ? aufgabe.optionen.length : 0;
    return {
      optionenReihenfolge: mischeFisherYates(
        Array.from({ length: anzahl }, (_, i) => i)
      )
    };
  }

  if (typ === "reihenfolge") {
    const anzahl = Array.isArray(aufgabe.elemente) ? aufgabe.elemente.length : 0;
    return {
      startReihenfolge: mischeNichtIdentisch(anzahl)
    };
  }

  if (typ === "zuordnung") {
    const paare = Array.isArray(aufgabe.paare) ? aufgabe.paare : [];
    return {
      rechtsOptionen: mischeFisherYates(paare.map((p) => String(p.rechts || "")))
    };
  }

  return {};
}

/**
 * Prüft, ob für eine Aufgabe bereits eine Antwort vorliegt.
 * @param {object} aufgabe
 * @param {unknown} antwort
 * @returns {boolean}
 */
export function istAufgabeBeantwortet(aufgabe, antwort) {
  if (IST_EXTRA.has(aufgabe?.typ)) return istExtraBeantwortet(aufgabe, antwort);
  const typ = holeTyp(aufgabe);

  switch (typ) {
    case "auswahl":
      return typeof antwort === "number" && Number.isInteger(antwort);

    case "mehrfach":
      return Array.isArray(antwort) && antwort.length > 0;

    case "zahl":
      return typeof antwort === "string"
        ? antwort.trim().length > 0
        : typeof antwort === "number";

    case "reihenfolge":
      return (
        Array.isArray(antwort) &&
        Array.isArray(aufgabe.elemente) &&
        antwort.length === aufgabe.elemente.length
      );

    case "zuordnung":
      return (
        Array.isArray(antwort) &&
        Array.isArray(aufgabe.paare) &&
        antwort.length === aufgabe.paare.length &&
        antwort.every((wert) => typeof wert === "string" && wert.length > 0)
      );

    case "offen":
      return Boolean(
        antwort &&
          typeof antwort === "object" &&
          typeof antwort.text === "string" &&
          antwort.text.trim().length > 0
      );

    default:
      return false;
  }
}

/**
 * Bewertet eine Aufgabe gemäß den Prüfungsregeln (auf 0,5 Punkte gerundet).
 * @param {object} aufgabe
 * @param {unknown} antwort
 * @returns {{ punkte: number, max: number, status: "richtig"|"teilweise"|"falsch"|"offen" }}
 */
export function bewerteAufgabe(aufgabe, antwort) {
  if (IST_EXTRA.has(aufgabe?.typ)) return bewerteExtra(aufgabe, antwort);
  const max = Number(aufgabe?.punkte) > 0 ? Number(aufgabe.punkte) : 1;
  const typ = holeTyp(aufgabe);

  if (typ === "offen") {
    const stichworte = Array.isArray(aufgabe.stichworte)
      ? aufgabe.stichworte
      : [];
    if (!antwort || typeof antwort !== "object" || !Array.isArray(antwort.abgehakt)) {
      return { punkte: 0, max, status: "offen" };
    }
    const gueltige = new Set(
      antwort.abgehakt.filter(
        (idx) => Number.isInteger(idx) && idx >= 0 && idx < stichworte.length
      )
    );
    const anteil = stichworte.length > 0 ? gueltige.size / stichworte.length : 1;
    const punkte = rundeHalb(max * anteil);
    return {
      punkte,
      max,
      status: punkte >= max ? "richtig" : punkte <= 0 ? "falsch" : "teilweise"
    };
  }

  let punkte = 0;

  if (typ === "auswahl") {
    punkte = antwort === aufgabe.richtig ? max : 0;
  } else if (typ === "mehrfach") {
    const richtige = Array.isArray(aufgabe.richtig) ? aufgabe.richtig : [];
    const richtigSet = new Set(richtige);
    const gewaehlt = Array.isArray(antwort) ? Array.from(new Set(antwort)) : [];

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
  } else if (typ === "zahl") {
    const zahl = parseZahlDE(antwort);
    const loesung = Number(aufgabe.loesung);
    const toleranz = Math.abs(Number(aufgabe.toleranz) || 0);
    if (zahl !== null && Number.isFinite(loesung)) {
      punkte = Math.abs(zahl - loesung) <= toleranz + 1e-9 ? max : 0;
    }
  } else if (typ === "reihenfolge") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    if (Array.isArray(antwort) && elemente.length > 0) {
      let treffer = 0;
      for (let i = 0; i < elemente.length; i += 1) {
        if (antwort[i] === i) {
          treffer += 1;
        }
      }
      punkte = rundeHalb(max * (treffer / elemente.length));
    }
  } else if (typ === "zuordnung") {
    const paare = Array.isArray(aufgabe.paare) ? aufgabe.paare : [];
    if (Array.isArray(antwort) && paare.length > 0) {
      let treffer = 0;
      for (let i = 0; i < paare.length; i += 1) {
        if (antwort[i] === paare[i].rechts) {
          treffer += 1;
        }
      }
      punkte = rundeHalb(max * (treffer / paare.length));
    }
  }

  const status =
    punkte >= max ? "richtig" : punkte <= 0 ? "falsch" : "teilweise";
  return { punkte, max, status };
}

/**
 * Erstellt die lesbare Darstellung der eigenen Antwort (für die Ergebnisseite).
 */
export function formatiereAntwortText(aufgabe, antwort) {
  if (IST_EXTRA.has(aufgabe?.typ)) return formatiereExtraAntwort(aufgabe, antwort);
  const typ = holeTyp(aufgabe);

  if (typ === "auswahl") {
    if (typeof antwort !== "number" || !Array.isArray(aufgabe.optionen)) {
      return "Keine Antwort gewählt";
    }
    return String(aufgabe.optionen[antwort] ?? "Keine Antwort gewählt");
  }

  if (typ === "mehrfach") {
    if (!Array.isArray(antwort) || antwort.length === 0) {
      return "Keine Antwort gewählt";
    }
    const texte = antwort
      .map((idx) => aufgabe.optionen?.[idx])
      .filter((t) => typeof t === "string");
    return texte.length > 0 ? texte.join(" · ") : "Keine Antwort gewählt";
  }

  if (typ === "zahl") {
    const text = String(antwort ?? "").trim();
    if (!text) {
      return "Keine Eingabe";
    }
    return aufgabe.einheit ? `${text} ${aufgabe.einheit}` : text;
  }

  if (typ === "reihenfolge") {
    if (!Array.isArray(antwort) || !Array.isArray(aufgabe.elemente)) {
      return "Nicht sortiert";
    }
    return antwort
      .map((idx, pos) => `${pos + 1}. ${aufgabe.elemente[idx] ?? ""}`)
      .join("\n");
  }

  if (typ === "zuordnung") {
    if (!Array.isArray(antwort) || !Array.isArray(aufgabe.paare)) {
      return "Keine Zuordnung getroffen";
    }
    return aufgabe.paare
      .map((p, i) => `${p.links} → ${antwort[i] || "–"}`)
      .join("\n");
  }

  if (typ === "offen") {
    const text =
      antwort && typeof antwort.text === "string" ? antwort.text.trim() : "";
    return text || "Keine schriftliche Antwort eingegeben";
  }

  return "–";
}

/**
 * Erstellt die lesbare Darstellung der Musterlösung (für die Ergebnisseite).
 */
export function formatiereLoesungText(aufgabe) {
  if (IST_EXTRA.has(aufgabe?.typ)) return formatiereExtraLoesung(aufgabe);
  const typ = holeTyp(aufgabe);

  if (typ === "auswahl") {
    return String(aufgabe.optionen?.[aufgabe.richtig] ?? "");
  }

  if (typ === "mehrfach") {
    const richtige = Array.isArray(aufgabe.richtig) ? aufgabe.richtig : [];
    return richtige
      .map((idx) => aufgabe.optionen?.[idx])
      .filter((t) => typeof t === "string")
      .join(" · ");
  }

  if (typ === "zahl") {
    const wert = formatiereZahlDE(Number(aufgabe.loesung), 3);
    const tol = Number(aufgabe.toleranz) || 0;
    const tolText = tol > 0 ? ` (± ${formatiereZahlDE(tol, 3)})` : "";
    const einheit = aufgabe.einheit ? ` ${aufgabe.einheit}` : "";
    return `${wert}${einheit}${tolText}`;
  }

  if (typ === "reihenfolge") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    return elemente.map((e, i) => `${i + 1}. ${e}`).join("\n");
  }

  if (typ === "zuordnung") {
    const paare = Array.isArray(aufgabe.paare) ? aufgabe.paare : [];
    return paare.map((p) => `${p.links} → ${p.rechts}`).join("\n");
  }

  if (typ === "offen") {
    return String(aufgabe.musterloesung || "");
  }

  return "";
}

/**
 * Rendert die Selbstbewertungs-Checkliste für offene Aufgaben.
 */
function erstelleOffenSelbstbewertung(aufgabe, lokal, gesperrt, onAenderung) {
  const kasten = document.createElement("div");
  kasten.className = "pruef-muster-kasten";

  const musterTitel = document.createElement("p");
  musterTitel.className = "pruef-muster-titel";
  musterTitel.textContent = "Musterlösung";

  const musterText = document.createElement("p");
  musterText.className = "pruef-muster-text";
  musterText.append(formatiereText(aufgabe.musterloesung || ""));

  kasten.append(musterTitel, musterText);

  const stichworte = Array.isArray(aufgabe.stichworte) ? aufgabe.stichworte : [];
  if (stichworte.length > 0) {
    const checkTitel = document.createElement("p");
    checkTitel.className = "pruef-muster-titel";
    checkTitel.textContent =
      "Selbstbewertung – welche Punkte hast du genannt?";
    kasten.append(checkTitel);

    const liste = document.createElement("div");
    liste.className = "pruef-stichworte";

    const aktuellAbgehakt = new Set(Array.isArray(lokal.abgehakt) ? lokal.abgehakt : []);

    stichworte.forEach((stichwort, idx) => {
      const label = document.createElement("label");
      label.className = "pruef-stichwort-zeile";

      const box = document.createElement("input");
      box.type = "checkbox";
      box.className = "pruef-checkbox";
      box.checked = aktuellAbgehakt.has(idx);
      box.disabled = Boolean(gesperrt);

      box.addEventListener("change", () => {
        if (box.checked) {
          aktuellAbgehakt.add(idx);
        } else {
          aktuellAbgehakt.delete(idx);
        }
        lokal.abgehakt = Array.from(aktuellAbgehakt).sort((a, b) => a - b);
        onAenderung({ text: lokal.text, abgehakt: lokal.abgehakt });
      });

      const span = document.createElement("span");
      span.append(formatiereText(stichwort));

      label.append(box, span);
      liste.append(label);
    });

    kasten.append(liste);
  }

  return kasten;
}

/**
 * Erstellt die interaktive Darstellung für jeden Aufgabentyp.
 *
 * @param {object} aufgabe
 * @param {{
 *   antwort?: unknown,
 *   darstellung?: object,
 *   gesperrt?: boolean,
 *   ausgewertet?: boolean,
 *   zeigeSelbstbewertung?: boolean
 * }} zustand
 * @param {(neueAntwort: unknown) => void} onAenderung
 * @returns {HTMLElement}
 */
export function erstelleAufgabe(aufgabe, zustand = {}, onAenderung = () => {}) {
  const typ = holeTyp(aufgabe);
  const antwort = zustand.antwort;
  const darstellung = zustand.darstellung || bereiteAufgabeVor(aufgabe);
  const ausgewertet = Boolean(zustand.ausgewertet);
  const gesperrt = Boolean(zustand.gesperrt || ausgewertet);

  const behaelter = document.createElement("div");
  behaelter.className = "pruef-aufgabe";

  // Optionale Grafik (bei hotspot zeigt das Extra-Modul das Bild selbst)
  if (aufgabe.grafik && aufgabe.typ !== "hotspot") {
    const figur = erstelleGrafikFigur(aufgabe.grafik, aufgabe.grafikAlt || "");
    if (figur) {
      behaelter.append(figur);
    }
  }

  // Fragetext
  if (aufgabe.frage) {
    const frageEl = document.createElement("p");
    frageEl.className = "pruef-frage-text";
    frageEl.append(formatiereText(aufgabe.frage));
    behaelter.append(frageEl);
  }

  // === Neue Typen (Paket 6) ===
  if (IST_EXTRA.has(typ)) {
    behaelter.append(
      erstelleExtraAufgabe(aufgabe, { antwort, darstellung, gesperrt, ausgewertet }, onAenderung)
    );
    if (ausgewertet) {
      behaelter.append(erstelleFeedback(aufgabe, antwort, typ));
    }
    return behaelter;
  }

  // === Typ: auswahl / abschluss ===
  if (typ === "auswahl") {
    const optionen = Array.isArray(aufgabe.optionen) ? aufgabe.optionen : [];
    const reihenfolge = Array.isArray(darstellung.optionenReihenfolge)
      ? darstellung.optionenReihenfolge
      : optionen.map((_, i) => i);

    const liste = document.createElement("div");
    liste.className = "pruef-optionen";

    for (const origIdx of reihenfolge) {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "pruef-option";
      knopf.disabled = gesperrt;

      const istGewaehlt = antwort === origIdx;
      const istRichtig = origIdx === aufgabe.richtig;

      const zeichen = document.createElement("span");
      zeichen.className = "pruef-option-zeichen";
      zeichen.setAttribute("aria-hidden", "true");

      if (ausgewertet) {
        if (istRichtig) {
          knopf.classList.add("pruef-option-richtig");
          zeichen.textContent = "✓";
        } else if (istGewaehlt) {
          knopf.classList.add("pruef-option-falsch");
          zeichen.textContent = "✗";
        } else {
          knopf.classList.add("pruef-option-neutral");
        }
      } else if (istGewaehlt) {
        knopf.classList.add("pruef-option-gewaehlt");
        zeichen.textContent = "●";
      } else {
        zeichen.textContent = "○";
      }

      knopf.setAttribute("aria-pressed", String(istGewaehlt));

      const textSpan = document.createElement("span");
      textSpan.className = "pruef-option-text";
      textSpan.append(formatiereText(optionen[origIdx] || ""));

      if (!gesperrt) {
        knopf.addEventListener("click", () => onAenderung(origIdx));
      }

      knopf.append(zeichen, textSpan);
      liste.append(knopf);
    }

    behaelter.append(liste);
  }

  // === Typ: mehrfach ===
  else if (typ === "mehrfach") {
    const hinweis = document.createElement("p");
    hinweis.className = "pruef-typ-hinweis text-gedaempft";
    hinweis.textContent = "Mehrere Antworten möglich";
    behaelter.append(hinweis);

    const optionen = Array.isArray(aufgabe.optionen) ? aufgabe.optionen : [];
    const reihenfolge = Array.isArray(darstellung.optionenReihenfolge)
      ? darstellung.optionenReihenfolge
      : optionen.map((_, i) => i);
    const gewaehltSet = new Set(Array.isArray(antwort) ? antwort : []);
    const richtigSet = new Set(
      Array.isArray(aufgabe.richtig) ? aufgabe.richtig : []
    );

    const liste = document.createElement("div");
    liste.className = "pruef-optionen";

    for (const origIdx of reihenfolge) {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "pruef-option";
      knopf.disabled = gesperrt;

      const istGewaehlt = gewaehltSet.has(origIdx);
      const istRichtig = richtigSet.has(origIdx);

      const zeichen = document.createElement("span");
      zeichen.className = "pruef-option-zeichen";
      zeichen.setAttribute("aria-hidden", "true");

      if (ausgewertet) {
        if (istRichtig) {
          knopf.classList.add("pruef-option-richtig");
          zeichen.textContent = istGewaehlt ? "✓" : "!";
        } else if (istGewaehlt) {
          knopf.classList.add("pruef-option-falsch");
          zeichen.textContent = "✗";
        } else {
          knopf.classList.add("pruef-option-neutral");
        }
      } else if (istGewaehlt) {
        knopf.classList.add("pruef-option-gewaehlt");
        zeichen.textContent = "☑";
      } else {
        zeichen.textContent = "☐";
      }

      knopf.setAttribute("aria-pressed", String(istGewaehlt));

      const textSpan = document.createElement("span");
      textSpan.className = "pruef-option-text";
      textSpan.append(formatiereText(optionen[origIdx] || ""));

      if (!gesperrt) {
        knopf.addEventListener("click", () => {
          if (gewaehltSet.has(origIdx)) {
            gewaehltSet.delete(origIdx);
          } else {
            gewaehltSet.add(origIdx);
          }
          onAenderung(Array.from(gewaehltSet).sort((a, b) => a - b));
        });
      }

      knopf.append(zeichen, textSpan);
      liste.append(knopf);
    }

    behaelter.append(liste);
  }

  // === Typ: zahl ===
  else if (typ === "zahl") {
    const gruppe = document.createElement("div");
    gruppe.className = "pruef-zahl-zeile";

    const eingabe = document.createElement("input");
    eingabe.type = "text";
    eingabe.className = "formular-eingabe";
    eingabe.setAttribute("inputmode", "decimal");
    eingabe.setAttribute("autocomplete", "off");
    eingabe.setAttribute("aria-label", "Ergebnis eingeben");
    eingabe.placeholder = "Zahl eingeben (z. B. 12,5)";
    eingabe.value = typeof antwort === "string" || typeof antwort === "number"
      ? String(antwort)
      : "";
    eingabe.disabled = gesperrt;

    if (!gesperrt) {
      eingabe.addEventListener("input", () => {
        onAenderung(eingabe.value);
      });
    }

    gruppe.append(eingabe);

    if (aufgabe.einheit) {
      const einheit = document.createElement("span");
      einheit.className = "pruef-einheit";
      einheit.textContent = String(aufgabe.einheit);
      gruppe.append(einheit);
    }

    behaelter.append(gruppe);

    if (ausgewertet) {
      const loesungZeile = document.createElement("p");
      loesungZeile.className = "pruef-loesung-zeile";
      loesungZeile.textContent = `Richtige Lösung: ${formatiereLoesungText(aufgabe)}`;
      behaelter.append(loesungZeile);
    }
  }

  // === Typ: reihenfolge ===
  else if (typ === "reihenfolge") {
    const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
    const aktuelleFolge =
      Array.isArray(antwort) && antwort.length === elemente.length
        ? antwort.slice()
        : Array.isArray(darstellung.startReihenfolge)
          ? darstellung.startReihenfolge.slice()
          : elemente.map((_, i) => i);

    const hinweis = document.createElement("p");
    hinweis.className = "pruef-typ-hinweis text-gedaempft";
    hinweis.textContent =
      "Bringe die Schritte mit den Pfeiltasten in die richtige Reihenfolge.";
    behaelter.append(hinweis);

    const liste = document.createElement("ol");
    liste.className = "pruef-reihenfolge-liste";

    aktuelleFolge.forEach((origIdx, pos) => {
      const zeile = document.createElement("li");
      zeile.className = "pruef-reihenfolge-zeile";

      if (ausgewertet) {
        zeile.classList.add(
          origIdx === pos ? "pruef-zeile-richtig" : "pruef-zeile-falsch"
        );
      }

      const nummer = document.createElement("span");
      nummer.className = "pruef-reihenfolge-nr";
      nummer.textContent = ausgewertet
        ? origIdx === pos
          ? `${pos + 1}. ✓`
          : `${pos + 1}. ✗`
        : `${pos + 1}.`;

      const text = document.createElement("span");
      text.className = "pruef-reihenfolge-text";
      text.append(formatiereText(elemente[origIdx] || ""));

      zeile.append(nummer, text);

      if (!gesperrt) {
        const steuer = document.createElement("div");
        steuer.className = "pruef-reihenfolge-knoepfe";

        const hochKnopf = document.createElement("button");
        hochKnopf.type = "button";
        hochKnopf.className = "knopf pruef-pfeil-knopf";
        hochKnopf.textContent = "▲";
        hochKnopf.disabled = pos === 0;
        hochKnopf.setAttribute("aria-label", `Eintrag ${pos + 1} nach oben`);
        hochKnopf.addEventListener("click", () => {
          const neu = aktuelleFolge.slice();
          const tmp = neu[pos - 1];
          neu[pos - 1] = neu[pos];
          neu[pos] = tmp;
          onAenderung(neu);
        });

        const runterKnopf = document.createElement("button");
        runterKnopf.type = "button";
        runterKnopf.className = "knopf pruef-pfeil-knopf";
        runterKnopf.textContent = "▼";
        runterKnopf.disabled = pos === aktuelleFolge.length - 1;
        runterKnopf.setAttribute("aria-label", `Eintrag ${pos + 1} nach unten`);
        runterKnopf.addEventListener("click", () => {
          const neu = aktuelleFolge.slice();
          const tmp = neu[pos + 1];
          neu[pos + 1] = neu[pos];
          neu[pos] = tmp;
          onAenderung(neu);
        });

        steuer.append(hochKnopf, runterKnopf);
        zeile.append(steuer);
      }

      liste.append(zeile);
    });

    behaelter.append(liste);

    if (ausgewertet) {
      const bewertung = bewerteAufgabe(aufgabe, antwort);
      if (bewertung.status !== "richtig") {
        const richtigBox = document.createElement("div");
        richtigBox.className = "pruef-loesung-box";
        const titel = document.createElement("p");
        titel.className = "pruef-muster-titel";
        titel.textContent = "Richtige Reihenfolge:";
        const ol = document.createElement("ol");
        ol.className = "pruef-loesung-ol";
        for (const elText of elemente) {
          const li = document.createElement("li");
          li.append(formatiereText(elText));
          ol.append(li);
        }
        richtigBox.append(titel, ol);
        behaelter.append(richtigBox);
      }
    }
  }

  // === Typ: zuordnung ===
  else if (typ === "zuordnung") {
    const paare = Array.isArray(aufgabe.paare) ? aufgabe.paare : [];
    const rechtsOptionen = Array.isArray(darstellung.rechtsOptionen)
      ? darstellung.rechtsOptionen
      : paare.map((p) => String(p.rechts || ""));
    const gewaehlte = Array.isArray(antwort)
      ? antwort.slice()
      : Array(paare.length).fill("");

    // Antworten als Liste mit Buchstaben zeigen: In Safari auf dem iPhone werden lange
    // Texte in Auswahllisten abgeschnitten – so bleibt jede Antwort vollständig lesbar (Claude, v0.10)
    const buchstabe = (i) => String.fromCharCode(65 + i);
    const antwortListe = document.createElement("ol");
    antwortListe.className = "pruef-zuordnung-antworten";
    rechtsOptionen.forEach((rechtsWert, i) => {
      const li = document.createElement("li");
      const marke = document.createElement("strong");
      marke.textContent = `${buchstabe(i)}  `;
      li.append(marke, formatiereText(rechtsWert));
      antwortListe.append(li);
    });
    behaelter.append(antwortListe);

    const liste = document.createElement("div");
    liste.className = "pruef-zuordnung-liste";

    paare.forEach((paar, idx) => {
      const zeile = document.createElement("div");
      zeile.className = "pruef-zuordnung-zeile";

      const istRichtig = gewaehlte[idx] === paar.rechts;
      if (ausgewertet) {
        zeile.classList.add(
          istRichtig ? "pruef-zeile-richtig" : "pruef-zeile-falsch"
        );
      }

      const links = document.createElement("label");
      links.className = "pruef-zuordnung-links";
      const selectId = `pruef-zuo-${aufgabe.id || "x"}-${idx}`;
      links.htmlFor = selectId;
      links.append(formatiereText(paar.links || ""));

      const auswahl = document.createElement("select");
      auswahl.id = selectId;
      auswahl.className = "formular-auswahl";
      auswahl.disabled = gesperrt;

      const leerOpt = document.createElement("option");
      leerOpt.value = "";
      leerOpt.textContent = "Bitte wählen …";
      auswahl.append(leerOpt);

      rechtsOptionen.forEach((rechtsWert, i) => {
        const opt = document.createElement("option");
        opt.value = rechtsWert;
        opt.textContent = `${buchstabe(i)}: ${rechtsWert.replace(/\*\*/g, "")}`;
        if (gewaehlte[idx] === rechtsWert) {
          opt.selected = true;
        }
        auswahl.append(opt);
      });

      if (!gesperrt) {
        auswahl.addEventListener("change", () => {
          gewaehlte[idx] = auswahl.value;
          onAenderung(gewaehlte.slice());
        });
      }

      zeile.append(links, auswahl);

      if (ausgewertet) {
        const hinweis = document.createElement("p");
        hinweis.className = "pruef-zuordnung-status";
        hinweis.textContent = istRichtig
          ? "✓ Richtig zugeordnet"
          : `✗ Richtig wäre: ${paar.rechts}`;
        zeile.append(hinweis);
      }

      liste.append(zeile);
    });

    behaelter.append(liste);
  }

  // === Typ: offen ===
  else if (typ === "offen") {
    // Gemeinsamer Zustand für Textfeld und Checkliste (Claude)
    const lokal = {
      text: antwort && typeof antwort.text === "string" ? antwort.text : "",
      abgehakt: antwort && Array.isArray(antwort.abgehakt) ? antwort.abgehakt.slice() : null
    };
    const label = document.createElement("label");
    label.className = "formular-label";
    const feldId = `pruef-offen-${aufgabe.id || "x"}`;
    label.htmlFor = feldId;
    label.textContent = "Deine Antwort";

    const textarea = document.createElement("textarea");
    textarea.id = feldId;
    textarea.className = "formular-eingabe pruef-textarea";
    textarea.rows = 4;
    textarea.placeholder = "Schreibe hier deine Antwort in Stichworten oder Sätzen …";
    textarea.value =
      antwort && typeof antwort.text === "string" ? antwort.text : "";
    textarea.disabled = gesperrt;

    if (!gesperrt) {
      textarea.addEventListener("input", () => {
        lokal.text = textarea.value;
        onAenderung({ text: lokal.text, abgehakt: lokal.abgehakt });
      });
    }

    behaelter.append(label, textarea);

    if (zustand.zeigeSelbstbewertung || ausgewertet) {
      behaelter.append(
        erstelleOffenSelbstbewertung(
          aufgabe,
          lokal,
          Boolean(zustand.gesperrt && !zustand.zeigeSelbstbewertung),
          onAenderung
        )
      );
    }
  }

  // === Auswertung & Erklärung ===
  if (ausgewertet) {
    behaelter.append(erstelleFeedback(aufgabe, antwort, typ));
  }

  return behaelter;
}

/**
 * Rückmeldung mit Punkten und Erklärung nach dem Auswerten (ausgelagert von Claude, v0.6).
 */
function erstelleFeedback(aufgabe, antwort, typ) {
  const bewertung = bewerteAufgabe(aufgabe, antwort);
  const feedback = document.createElement("div");
  feedback.className =
    bewertung.status === "richtig"
      ? "pruef-feedback pruef-feedback-richtig"
      : bewertung.status === "teilweise"
        ? "pruef-feedback pruef-feedback-teilweise"
        : "pruef-feedback pruef-feedback-falsch";
  feedback.setAttribute("aria-live", "polite");

  const statusText = document.createElement("p");
  statusText.className = "pruef-feedback-status";
  const symbol =
    bewertung.status === "richtig"
      ? "✓ Richtig"
      : bewertung.status === "teilweise"
        ? "◐ Teilweise richtig"
        : "✗ Falsch";
  statusText.textContent = `${symbol} (${formatiereZahlDE(
    bewertung.punkte,
    1
  )} von ${formatiereZahlDE(bewertung.max, 1)} Punkten)`;
  // Offene Aufgaben: Ergebnis entsteht erst durch die Selbstbewertung –
  // deshalb kein "Falsch", bevor überhaupt abgehakt wurde (Claude)
  if (typ === "offen") {
    feedback.className = "pruef-feedback";
    statusText.textContent = `Selbstbewertung: ${formatiereZahlDE(
      bewertung.punkte,
      1
    )} von ${formatiereZahlDE(bewertung.max, 1)} Punkten – hake oben ab, was du genannt hast.`;
  }
  feedback.append(statusText);

  if (aufgabe.erklaerung) {
    const erklaerung = document.createElement("p");
    erklaerung.className = "pruef-feedback-erklaerung";
    erklaerung.append(formatiereText(aufgabe.erklaerung));
    feedback.append(erklaerung);
  }

  return feedback;
}
