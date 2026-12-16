import { formatiereText } from "../text.js";
import { baueGrafikPfad } from "./helfer.js";
import { bereiteExtraVor } from "./aufgaben-extra.js";

/**
 * Normalisiert das Feld `richtig` bei Hotspot-Aufgaben als Index-Array.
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
 * 1) Lückentext mit Inline-<select>-Elementen im Fließtext.
 */
function erstelleLueckentext(aufgabe, zustand, onAenderung) {
  const luecken = Array.isArray(aufgabe.luecken) ? aufgabe.luecken : [];
  const darstellung = zustand.darstellung || bereiteExtraVor(aufgabe);
  const reihenfolgen = Array.isArray(darstellung.lueckenReihenfolge)
    ? darstellung.lueckenReihenfolge
    : [];
  const gesperrt = Boolean(zustand.gesperrt || zustand.ausgewertet);
  const ausgewertet = Boolean(zustand.ausgewertet);

  const aktuelleAntwort = luecken.map((_, i) =>
    Array.isArray(zustand.antwort) && typeof zustand.antwort[i] === "number"
      ? zustand.antwort[i]
      : null
  );

  const behaelter = document.createElement("div");
  behaelter.className = "pruefx-lueckentext";

  const absatz = document.createElement("p");
  absatz.className = "pruefx-luecken-absatz";

  const rohtext = String(aufgabe.text || "");
  const muster = /\{(\d+)\}/g;
  let letzterIndex = 0;
  let treffer = muster.exec(rohtext);

  while (treffer !== null) {
    if (treffer.index > letzterIndex) {
      absatz.append(formatiereText(rohtext.slice(letzterIndex, treffer.index)));
    }

    const lueckeIdx = Number(treffer[1]);
    const luecke = luecken[lueckeIdx];

    if (luecke && Array.isArray(luecke.optionen)) {
      const gruppe = document.createElement("span");
      gruppe.className = "pruefx-luecke-gruppe";

      const select = document.createElement("select");
      select.className = "formular-auswahl pruefx-luecke-select";
      select.setAttribute("aria-label", `Lücke ${lueckeIdx + 1}`);
      select.disabled = gesperrt;

      const leerOpt = document.createElement("option");
      leerOpt.value = "";
      leerOpt.textContent = "– wählen –";
      select.append(leerOpt);

      const optOrder = Array.isArray(reihenfolgen[lueckeIdx])
        ? reihenfolgen[lueckeIdx]
        : luecke.optionen.map((_, i) => i);

      for (const origIdx of optOrder) {
        const opt = document.createElement("option");
        opt.value = String(origIdx);
        opt.textContent = String(luecke.optionen[origIdx] ?? "");
        if (aktuelleAntwort[lueckeIdx] === origIdx) {
          opt.selected = true;
        }
        select.append(opt);
      }

      if (aktuelleAntwort[lueckeIdx] !== null) {
        select.classList.add("pruefx-luecke-gewaehlt");
      }

      if (!gesperrt) {
        select.addEventListener("change", () => {
          aktuelleAntwort[lueckeIdx] =
            select.value === "" ? null : Number(select.value);
          select.classList.toggle(
            "pruefx-luecke-gewaehlt",
            aktuelleAntwort[lueckeIdx] !== null
          );
          onAenderung(aktuelleAntwort.slice());
        });
      }

      gruppe.append(select);

      if (ausgewertet) {
        const istRichtig = aktuelleAntwort[lueckeIdx] === luecke.richtig;
        select.classList.add(
          istRichtig ? "pruefx-luecke-richtig" : "pruefx-luecke-falsch"
        );
        const marke = document.createElement("span");
        marke.className = istRichtig
          ? "pruefx-inline-marke pruefx-marke-richtig"
          : "pruefx-inline-marke pruefx-marke-falsch";
        const loesung = String(luecke.optionen[luecke.richtig] ?? "");
        marke.textContent = istRichtig ? "✓" : `✗ (${loesung})`;
        gruppe.append(marke);
      }

      absatz.append(gruppe);
    } else {
      absatz.append(document.createTextNode(treffer[0]));
    }

    letzterIndex = muster.lastIndex;
    treffer = muster.exec(rohtext);
  }

  if (letzterIndex < rohtext.length) {
    absatz.append(formatiereText(rohtext.slice(letzterIndex)));
  }

  behaelter.append(absatz);
  return behaelter;
}

/**
 * 2) Kategorien: Elemente über Knöpfe in Gruppen einordnen (kein Drag & Drop).
 */
function erstelleKategorien(aufgabe, zustand, onAenderung) {
  const kategorien = Array.isArray(aufgabe.kategorien) ? aufgabe.kategorien : [];
  const elemente = Array.isArray(aufgabe.elemente) ? aufgabe.elemente : [];
  const darstellung = zustand.darstellung || bereiteExtraVor(aufgabe);
  const reihenfolge = Array.isArray(darstellung.elementeReihenfolge)
    ? darstellung.elementeReihenfolge
    : elemente.map((_, i) => i);
  const gesperrt = Boolean(zustand.gesperrt || zustand.ausgewertet);
  const ausgewertet = Boolean(zustand.ausgewertet);

  const aktuelleAntwort = elemente.map((_, i) =>
    Array.isArray(zustand.antwort) && typeof zustand.antwort[i] === "number"
      ? zustand.antwort[i]
      : null
  );

  const behaelter = document.createElement("div");
  behaelter.className = "pruefx-kategorien";

  const statusLeiste = document.createElement("p");
  statusLeiste.className = "pruefx-kat-status text-gedaempft";
  statusLeiste.setAttribute("aria-live", "polite");

  const aktualisiereStatus = () => {
    const offen = aktuelleAntwort.filter((w) => w === null).length;
    if (offen === 0) {
      statusLeiste.textContent = "Alle Elemente eingeordnet.";
    } else if (offen === 1) {
      statusLeiste.textContent = "Noch 1 Element einordnen.";
    } else {
      statusLeiste.textContent = `Noch ${offen} Elemente einordnen.`;
    }
  };

  behaelter.append(statusLeiste);

  const liste = document.createElement("div");
  liste.className = "pruefx-kat-liste";

  for (const origIdx of reihenfolge) {
    const element = elemente[origIdx];
    if (!element) {
      continue;
    }

    const karte = document.createElement("div");
    karte.className = "pruefx-kat-karte";

    const titel = document.createElement("p");
    titel.className = "pruefx-kat-titel";
    titel.append(formatiereText(element.text || ""));

    const gruppe = document.createElement("div");
    gruppe.className = "pruefx-kat-gruppe";
    gruppe.setAttribute("role", "group");
    gruppe.setAttribute("aria-label", `Kategorie für ${element.text || "Element"}`);

    const knoepfe = [];
    const gewaehlt = aktuelleAntwort[origIdx];
    const istRichtig = gewaehlt === element.kategorie;

    if (ausgewertet) {
      karte.classList.add(
        istRichtig ? "pruefx-zeile-richtig" : "pruefx-zeile-falsch"
      );
    }

    kategorien.forEach((katName, katIdx) => {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "knopf pruefx-kat-knopf";
      knopf.disabled = gesperrt;
      knopf.append(formatiereText(String(katName || "")));

      const istAktiv = gewaehlt === katIdx;
      knopf.setAttribute("aria-pressed", String(istAktiv));

      if (ausgewertet) {
        if (katIdx === element.kategorie) {
          knopf.classList.add("pruefx-knopf-richtig");
        } else if (istAktiv) {
          knopf.classList.add("pruefx-knopf-falsch");
        }
      } else if (istAktiv) {
        knopf.classList.add("aktiv");
      }

      if (!gesperrt) {
        knopf.addEventListener("click", () => {
          aktuelleAntwort[origIdx] = katIdx;
          knoepfe.forEach((b, idx) => {
            const aktiv = idx === katIdx;
            b.classList.toggle("aktiv", aktiv);
            b.setAttribute("aria-pressed", String(aktiv));
          });
          aktualisiereStatus();
          onAenderung(aktuelleAntwort.slice());
        });
      }

      knoepfe.push(knopf);
      gruppe.append(knopf);
    });

    karte.append(titel, gruppe);

    if (ausgewertet) {
      const loesung = document.createElement("p");
      loesung.className = "pruefx-zeile-hinweis";
      const katText = String(kategorien[element.kategorie] ?? "–");
      loesung.textContent = istRichtig
        ? `✓ Richtig (${katText})`
        : `✗ Richtig wäre: ${katText}`;
      karte.append(loesung);
    }

    liste.append(karte);
  }

  aktualisiereStatus();
  behaelter.append(liste);
  return behaelter;
}

/**
 * 3) Hotspot: Stelle(n) direkt auf einer Grafik antippen.
 */
function erstelleHotspot(aufgabe, zustand, onAenderung) {
  const bereiche = Array.isArray(aufgabe.bereiche) ? aufgabe.bereiche : [];
  const richtige = holeHotspotRichtige(aufgabe);
  const richtigSet = new Set(richtige);
  const mehrfach = richtige.length > 1;
  const gesperrt = Boolean(zustand.gesperrt || zustand.ausgewertet);
  const ausgewertet = Boolean(zustand.ausgewertet);

  let aktuelleAntwort = Array.isArray(zustand.antwort)
    ? Array.from(
        new Set(
          zustand.antwort.filter(
            (i) => Number.isInteger(i) && i >= 0 && i < bereiche.length
          )
        )
      ).sort((a, b) => a - b)
    : [];

  const behaelter = document.createElement("div");
  behaelter.className = "pruefx-hotspot";

  const hinweis = document.createElement("p");
  hinweis.className = "pruefx-hotspot-hinweis text-gedaempft";
  hinweis.textContent = mehrfach
    ? "Mehrere Stellen richtig – tippe die passenden Bereiche im Bild an."
    : "Tippe die passende Stelle im Bild an.";
  behaelter.append(hinweis);

  const buehne = document.createElement("div");
  buehne.className = "pruefx-hotspot-buehne";

  const grafikPfad = baueGrafikPfad(aufgabe.grafik);
  if (grafikPfad) {
    const bild = document.createElement("img");
    bild.className = "pruefx-hotspot-bild";
    bild.src = grafikPfad;
    bild.alt = String(aufgabe.grafikAlt || "Abbildung zur Bild-Aufgabe");
    buehne.append(bild);
  } else {
    const fehler = document.createElement("p");
    fehler.className = "meldung meldung-fehler";
    fehler.textContent = "Die Grafik zu dieser Aufgabe konnte nicht geladen werden.";
    buehne.append(fehler);
  }

  const buttonListe = [];

  const synchronisiereButtons = () => {
    const gewaehltSet = new Set(aktuelleAntwort);
    buttonListe.forEach((knopf, idx) => {
      const gewaehlt = gewaehltSet.has(idx);
      knopf.classList.toggle("gewaehlt", gewaehlt);
      knopf.setAttribute("aria-pressed", String(gewaehlt));
    });
  };

  bereiche.forEach((bereich, idx) => {
    const x = Number(bereich?.x) || 0;
    const y = Number(bereich?.y) || 0;
    const b = Math.max(1, Number(bereich?.b) || 10);
    const h = Math.max(1, Number(bereich?.h) || 10);

    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "pruefx-hotspot-zone";
    knopf.style.left = `${x + b / 2}%`;
    knopf.style.top = `${y + h / 2}%`;
    knopf.style.width = `${b}%`;
    knopf.style.height = `${h}%`;
    knopf.disabled = gesperrt;

    const name = String(bereich?.name || `Stelle ${idx + 1}`);
    knopf.setAttribute(
      "aria-label",
      ausgewertet ? `Stelle ${idx + 1}: ${name}` : `Stelle ${idx + 1}`
    );

    const punkt = document.createElement("span");
    punkt.className = "pruefx-hotspot-punkt";
    punkt.setAttribute("aria-hidden", "true");
    knopf.append(punkt);

    if (ausgewertet) {
      const gewaehlt = aktuelleAntwort.includes(idx);
      const istRichtig = richtigSet.has(idx);
      if (istRichtig) {
        knopf.classList.add("pruefx-hotspot-richtig");
      } else if (gewaehlt) {
        knopf.classList.add("pruefx-hotspot-falsch");
      }

      // Nur richtige und falsch gewählte Stellen beschriften, mit Kurzname (Claude):
      // sonst überdecken sich die Schilder auf dem schmalen iPhone-Bildschirm.
      if (istRichtig || gewaehlt) {
        const etikett = document.createElement("span");
        etikett.className = "pruefx-hotspot-label";
        const symbol = istRichtig ? "✓ " : "✗ ";
        etikett.textContent = `${symbol}${String(bereich?.kurz || name)}`;
        knopf.append(etikett);
      }
    }

    if (!gesperrt) {
      knopf.addEventListener("click", () => {
        const gewaehltSet = new Set(aktuelleAntwort);
        if (gewaehltSet.has(idx)) {
          gewaehltSet.delete(idx);
        } else if (mehrfach) {
          gewaehltSet.add(idx);
        } else {
          gewaehltSet.clear();
          gewaehltSet.add(idx);
        }
        aktuelleAntwort = Array.from(gewaehltSet).sort((a, bIdx) => a - bIdx);
        synchronisiereButtons();
        onAenderung(aktuelleAntwort.slice());
      });
    }

    buttonListe.push(knopf);
    buehne.append(knopf);
  });

  synchronisiereButtons();
  behaelter.append(buehne);

  if (ausgewertet) {
    const loesung = document.createElement("p");
    loesung.className = "pruefx-hotspot-loesung";
    const namen = richtige
      .map((i) => bereiche[i]?.name || `Stelle ${i + 1}`)
      .join(", ");
    loesung.textContent = `✓ Richtige ${
      richtige.length === 1 ? "Stelle" : "Stellen"
    }: ${namen || "–"}`;
    behaelter.append(loesung);
  }

  return behaelter;
}

/**
 * 4) Messprotokoll bewerten ("i. O." / "n. i. O." je Messzeile).
 */
function erstelleProtokoll(aufgabe, zustand, onAenderung) {
  const zeilen = Array.isArray(aufgabe.zeilen) ? aufgabe.zeilen : [];
  const gesperrt = Boolean(zustand.gesperrt || zustand.ausgewertet);
  const ausgewertet = Boolean(zustand.ausgewertet);

  const aktuelleAntwort = zeilen.map((_, i) => {
    const wert = Array.isArray(zustand.antwort) ? zustand.antwort[i] : null;
    return wert === "io" || wert === "nio" ? wert : null;
  });

  const behaelter = document.createElement("div");
  behaelter.className = "pruefx-protokoll";

  if (aufgabe.text) {
    const einleitung = document.createElement("p");
    einleitung.className = "pruefx-protokoll-text";
    einleitung.append(formatiereText(aufgabe.text));
    behaelter.append(einleitung);
  }

  const tabelle = document.createElement("table");
  tabelle.className = "pruefx-protokoll-tabelle";

  const thead = document.createElement("thead");
  const kopfTr = document.createElement("tr");
  for (const spalte of ["Prüfpunkt", "Sollwert", "Istwert", "Bewertung"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = spalte;
    kopfTr.append(th);
  }
  thead.append(kopfTr);
  tabelle.append(thead);

  const tbody = document.createElement("tbody");

  zeilen.forEach((zeile, idx) => {
    const tr = document.createElement("tr");
    const gewaehlt = aktuelleAntwort[idx];
    const istRichtig = gewaehlt === zeile.richtig;

    if (ausgewertet) {
      tr.classList.add(istRichtig ? "pruefx-zeile-richtig" : "pruefx-zeile-falsch");
    }

    const tdPunkt = document.createElement("td");
    tdPunkt.setAttribute("data-label", "Prüfpunkt");
    tdPunkt.append(formatiereText(zeile.pruefpunkt || ""));

    const tdSoll = document.createElement("td");
    tdSoll.setAttribute("data-label", "Sollwert");
    tdSoll.append(formatiereText(zeile.sollwert || ""));

    const tdIst = document.createElement("td");
    tdIst.setAttribute("data-label", "Istwert");
    tdIst.append(formatiereText(zeile.istwert || ""));

    const tdBewertung = document.createElement("td");
    tdBewertung.setAttribute("data-label", "Bewertung");

    const gruppe = document.createElement("div");
    gruppe.className = "pruefx-io-gruppe";

    const zeilenKnoepfe = [];
    const optionen = [
      { id: "io", label: "i. O." },
      { id: "nio", label: "n. i. O." }
    ];

    optionen.forEach((opt) => {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "knopf pruefx-io-knopf";
      knopf.textContent = opt.label;
      knopf.disabled = gesperrt;
      knopf.setAttribute("aria-pressed", String(gewaehlt === opt.id));

      if (gewaehlt === opt.id) {
        knopf.classList.add(opt.id === "io" ? "aktiv-io" : "aktiv-nio");
      }

      if (!gesperrt) {
        knopf.addEventListener("click", () => {
          aktuelleAntwort[idx] = opt.id;
          zeilenKnoepfe.forEach((eintrag) => {
            const aktiv = eintrag.id === opt.id;
            eintrag.el.classList.toggle("aktiv-io", aktiv && opt.id === "io");
            eintrag.el.classList.toggle("aktiv-nio", aktiv && opt.id === "nio");
            eintrag.el.setAttribute("aria-pressed", String(aktiv));
          });
          onAenderung(aktuelleAntwort.slice());
        });
      }

      zeilenKnoepfe.push({ id: opt.id, el: knopf });
      gruppe.append(knopf);
    });

    tdBewertung.append(gruppe);

    if (ausgewertet) {
      const hinweis = document.createElement("p");
      hinweis.className = "pruefx-zeile-hinweis";
      const sollText = zeile.richtig === "io" ? "i. O." : "n. i. O.";
      hinweis.textContent = istRichtig
        ? `✓ Richtig (${sollText})`
        : `✗ Richtig wäre: ${sollText}`;
      tdBewertung.append(hinweis);
    }

    tr.append(tdPunkt, tdSoll, tdIst, tdBewertung);
    tbody.append(tr);
  });

  tabelle.append(tbody);
  behaelter.append(tabelle);
  return behaelter;
}

/**
 * Erstellt das DOM-Element für einen der vier neuen Aufgabentypen.
 * Aktualisiert Eingaben an Ort und Stelle, ohne den Zustand in Closures einzufrieren.
 *
 * @param {object} aufgabe
 * @param {{ antwort?: unknown, darstellung?: object, gesperrt?: boolean, ausgewertet?: boolean }} [zustand]
 * @param {(neueAntwort: unknown) => void} [onAenderung]
 * @returns {HTMLElement}
 */
export function erstelleExtraAufgabe(aufgabe, zustand = {}, onAenderung = () => {}) {
  switch (aufgabe?.typ) {
    case "lueckentext":
      return erstelleLueckentext(aufgabe, zustand, onAenderung);
    case "kategorien":
      return erstelleKategorien(aufgabe, zustand, onAenderung);
    case "hotspot":
      return erstelleHotspot(aufgabe, zustand, onAenderung);
    case "protokoll":
      return erstelleProtokoll(aufgabe, zustand, onAenderung);
    default: {
      const leer = document.createElement("p");
      leer.className = "meldung meldung-fehler";
      leer.textContent = "Unbekannter Aufgabentyp.";
      return leer;
    }
  }
}
