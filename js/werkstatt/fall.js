// app/js/werkstatt/fall.js

import { ladeJSON, zeigeLadefehler } from "../daten.js";
import { speichereWerkstattErgebnis } from "../speicher.js";
import { formatiereText } from "../text.js";
import { starteSimulation } from "../simulationen/index.js";
import {
  rundeHalb,
  formatiereZahlDE,
  erstelleGrafikFigur,
  oeffneBestaetigungsDialog,
  merkeFokus,
  stelleFokusWiederHer
} from "../pruefung/helfer.js";
import {
  bereiteAufgabeVor,
  erstelleAufgabe,
  bewerteAufgabe
} from "../pruefung/aufgaben.js";

/**
 * Bewertet einen Messprotokoll-Schritt anteilig nach korrekt bewerteten Zeilen.
 */
// Schritt-Typen, die über die Prüfungs-Aufgaben dargestellt und bewertet werden (Claude, v0.6)
const AUFGABEN_SCHRITTE = new Set([
  "auswahl", "abschluss", "reihenfolge", "mehrfach", "zahl", "zuordnung",
  "lueckentext", "kategorien", "hotspot"
]);

function bewerteProtokoll(schritt, auswahl) {
  const max = Number(schritt.punkte) > 0 ? Number(schritt.punkte) : 1;
  const zeilen = Array.isArray(schritt.zeilen) ? schritt.zeilen : [];
  if (zeilen.length === 0) {
    return { punkte: max, max, status: "richtig" };
  }
  let richtig = 0;
  for (let i = 0; i < zeilen.length; i += 1) {
    if (Array.isArray(auswahl) && auswahl[i] === zeilen[i].richtig) {
      richtig += 1;
    }
  }
  const punkte = rundeHalb(max * (richtig / zeilen.length));
  return {
    punkte,
    max,
    status: punkte >= max ? "richtig" : punkte <= 0 ? "falsch" : "teilweise"
  };
}

/**
 * Bewertet ein Fachgespräch anteilig nach abgehakten Stichworten.
 */
function bewerteFachgespraech(schritt, antwort) {
  const max = Number(schritt.punkte) > 0 ? Number(schritt.punkte) : 1;
  const stichworte = Array.isArray(schritt.stichworte) ? schritt.stichworte : [];
  if (stichworte.length === 0) {
    return { punkte: max, max, status: "richtig" };
  }
  const abgehakt = new Set(
    antwort && Array.isArray(antwort.abgehakt) ? antwort.abgehakt : []
  );
  const gueltig = Array.from(abgehakt).filter(
    (idx) => Number.isInteger(idx) && idx >= 0 && idx < stichworte.length
  );
  const punkte = rundeHalb(max * (gueltig.length / stichworte.length));
  return {
    punkte,
    max,
    status: punkte >= max ? "richtig" : punkte <= 0 ? "falsch" : "teilweise"
  };
}

/**
 * Rendert das Messprotokoll mit "i. O." / "n. i. O."-Knöpfen je Zeile.
 */
function erstelleProtokollInhalt(schritt, zustand, onAenderung) {
  const bereich = document.createElement("div");
  bereich.className = "werk-protokoll";

  if (schritt.text) {
    const einleitung = document.createElement("p");
    einleitung.append(formatiereText(schritt.text));
    bereich.append(einleitung);
  }

  const zeilen = Array.isArray(schritt.zeilen) ? schritt.zeilen : [];
  const werte = Array.isArray(zustand.antwort)
    ? zustand.antwort.slice()
    : Array(zeilen.length).fill(null);

  const tabelle = document.createElement("table");
  tabelle.className = "werk-protokoll-tabelle";

  const thead = document.createElement("thead");
  const kopfZeile = document.createElement("tr");
  for (const spalte of ["Prüfpunkt", "Sollwert", "Istwert", "Bewertung"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = spalte;
    kopfZeile.append(th);
  }
  thead.append(kopfZeile);
  tabelle.append(thead);

  const tbody = document.createElement("tbody");

  zeilen.forEach((zeile, idx) => {
    const tr = document.createElement("tr");
    const gewaehlt = werte[idx];
    const istRichtig = gewaehlt === zeile.richtig;

    if (zustand.ausgewertet) {
      tr.classList.add(istRichtig ? "werk-zeile-richtig" : "werk-zeile-falsch");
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

    const schalter = document.createElement("div");
    schalter.className = "werk-io-gruppe";

    for (const opt of [
      { id: "io", label: "i. O." },
      { id: "nio", label: "n. i. O." }
    ]) {
      const knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "knopf werk-io-knopf";
      knopf.textContent = opt.label;
      knopf.disabled = Boolean(zustand.ausgewertet);
      knopf.setAttribute("aria-pressed", String(gewaehlt === opt.id));

      if (gewaehlt === opt.id) {
        knopf.classList.add(opt.id === "io" ? "aktiv-io" : "aktiv-nio");
      }
      if (!zustand.ausgewertet) {
        knopf.addEventListener("click", () => {
          const neu = werte.slice();
          neu[idx] = opt.id;
          onAenderung(neu);
        });
      }
      schalter.append(knopf);
    }

    tdBewertung.append(schalter);

    if (zustand.ausgewertet) {
      const hinweis = document.createElement("p");
      hinweis.className = "werk-zeile-status";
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
  bereich.append(tabelle);

  if (zustand.ausgewertet) {
    const bew = bewerteProtokoll(schritt, werte);
    const feedback = document.createElement("div");
    feedback.className =
      bew.status === "richtig"
        ? "pruef-feedback pruef-feedback-richtig"
        : bew.status === "teilweise"
          ? "pruef-feedback pruef-feedback-teilweise"
          : "pruef-feedback pruef-feedback-falsch";
    feedback.setAttribute("aria-live", "polite");

    const status = document.createElement("p");
    status.className = "pruef-feedback-status";
    status.textContent = `${
      bew.status === "richtig"
        ? "✓ Protokoll vollständig richtig"
        : bew.status === "teilweise"
          ? "◐ Teilweise richtig"
          : "✗ Protokoll enthält Fehler"
    } (${formatiereZahlDE(bew.punkte, 1)} von ${formatiereZahlDE(
      bew.max,
      1
    )} Punkten)`;
    feedback.append(status);

    if (schritt.erklaerung) {
      const erkl = document.createElement("p");
      erkl.className = "pruef-feedback-erklaerung";
      erkl.append(formatiereText(schritt.erklaerung));
      feedback.append(erkl);
    }
    bereich.append(feedback);
  }

  return bereich;
}

/**
 * Rendert den Fachgespräch-Schritt mit optionalem Notizfeld und Selbstbewertung.
 */
function erstelleFachgespraechInhalt(schritt, zustand, onAenderung) {
  const bereich = document.createElement("div");
  bereich.className = "werk-fachgespraech";

  const frage = document.createElement("p");
  frage.className = "pruef-frage-text";
  frage.append(formatiereText(schritt.frage || ""));

  const tipp = document.createElement("p");
  tipp.className = "werk-gespraech-hinweis";
  tipp.textContent =
    "Im echten Fachgespräch zählt, dass du dein Vorgehen begründest.";

  const label = document.createElement("label");
  label.className = "formular-label";
  const feldId = "werk-fachgespraech-notiz";
  label.htmlFor = feldId;
  label.textContent = "Antworte laut oder schreibe deine Antwort auf (optional):";

  const antwortObj =
    zustand.antwort && typeof zustand.antwort === "object"
      ? zustand.antwort
      : { text: "", abgehakt: [] };

  const textarea = document.createElement("textarea");
  textarea.id = feldId;
  textarea.className = "formular-eingabe pruef-textarea";
  textarea.rows = 4;
  textarea.placeholder = "Stichworte zu deinem Vorgehen und deiner Begründung …";
  textarea.value = antwortObj.text || "";
  textarea.addEventListener("input", () => {
    onAenderung({
      text: textarea.value,
      abgehakt: Array.isArray(antwortObj.abgehakt) ? antwortObj.abgehakt : []
    });
  });

  bereich.append(frage, tipp, label, textarea);

  if (zustand.ausgewertet) {
    const kasten = document.createElement("div");
    kasten.className = "pruef-muster-kasten";

    const mTitel = document.createElement("p");
    mTitel.className = "pruef-muster-titel";
    mTitel.textContent = "Musterantwort";

    const mText = document.createElement("p");
    mText.className = "pruef-muster-text";
    mText.append(formatiereText(schritt.musterantwort || ""));
    kasten.append(mTitel, mText);

    const stichworte = Array.isArray(schritt.stichworte)
      ? schritt.stichworte
      : [];
    if (stichworte.length > 0) {
      const checkTitel = document.createElement("p");
      checkTitel.className = "pruef-muster-titel";
      checkTitel.textContent = "Hake ab, was du in deiner Antwort genannt hast:";
      kasten.append(checkTitel);

      const liste = document.createElement("div");
      liste.className = "pruef-stichworte";
      const abgehaktSet = new Set(
        Array.isArray(antwortObj.abgehakt) ? antwortObj.abgehakt : []
      );

      stichworte.forEach((wort, idx) => {
        const zeile = document.createElement("label");
        zeile.className = "pruef-stichwort-zeile";

        const box = document.createElement("input");
        box.type = "checkbox";
        box.className = "pruef-checkbox";
        box.checked = abgehaktSet.has(idx);
        box.addEventListener("change", () => {
          const neu = new Set(abgehaktSet);
          if (box.checked) {
            neu.add(idx);
          } else {
            neu.delete(idx);
          }
          onAenderung(
            {
              text: textarea.value,
              abgehakt: Array.from(neu).sort((a, b) => a - b)
            },
            true
          );
        });

        const textSpan = document.createElement("span");
        textSpan.append(formatiereText(wort));

        zeile.append(box, textSpan);
        liste.append(zeile);
      });

      kasten.append(liste);
    }

    const bew = bewerteFachgespraech(schritt, antwortObj);
    const punkteInfo = document.createElement("p");
    punkteInfo.className = "werk-gespraech-punkte";
    punkteInfo.setAttribute("aria-live", "polite");
    punkteInfo.textContent = `Selbstbewertung: ${formatiereZahlDE(
      bew.punkte,
      1
    )} von ${formatiereZahlDE(bew.max, 1)} Punkten`;

    kasten.append(punkteInfo);
    bereich.append(kasten);
  }

  return bereich;
}

/**
 * Rendert einen vollständigen Werkstatt-Auftrag (#/werkstatt/<Fall-id>).
 * @param {HTMLElement} ziel
 * @param {string} fallId
 */
export async function renderFall(ziel, fallId) {
  let fall;
  try {
    fall = await ladeJSON(`werkstatt/${fallId}.json`);
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Der Werkstatt-Auftrag konnte nicht geladen werden.",
      () => {
        renderFall(ziel, fallId);
      }
    );
    return;
  }

  const schritte = Array.isArray(fall.schritte) ? fall.schritte : [];
  let phase = "start"; // "start" | "schritt" | "ergebnis"
  let schrittIndex = 0;
  let ergebnisGespeichert = false;
  let beendet = false;
  let simToken = 0;
  let aktivesSimHandle = null;
  let aktiverDialog = null;

  let darstellungen = [];
  let schrittZustaende = [];

  const stoppeSimulation = () => {
    simToken += 1;
    if (aktivesSimHandle) {
      aktivesSimHandle.beenden();
      aktivesSimHandle = null;
    }
  };

  const aufraeumen = () => {
    beendet = true;
    stoppeSimulation();
    if (aktiverDialog) {
      aktiverDialog.schliessen();
      aktiverDialog = null;
    }
    window.removeEventListener("hashchange", onHashWechsel);
  };

  const onHashWechsel = () => {
    const erwartet = `#/werkstatt/${encodeURIComponent(fallId)}`;
    if (window.location.hash !== erwartet && window.location.hash !== `#/werkstatt/${fallId}`) {
      aufraeumen();
    }
  };
  window.addEventListener("hashchange", onHashWechsel);

  const zustandZuruecksetzen = () => {
    stoppeSimulation();
    schrittIndex = 0;
    ergebnisGespeichert = false;
    darstellungen = schritte.map((s) => bereiteAufgabeVor(s));
    schrittZustaende = schritte.map(() => ({
      antwort: null,
      ausgewertet: false
    }));
  };

  /**
   * Bewertet einen einzelnen Schritt (liefert null für info/simulation ohne Punkte).
   */
  const holeSchrittBewertung = (idx) => {
    const s = schritte[idx];
    const z = schrittZustaende[idx];
    if (!s || s.typ === "info" || s.typ === "simulation") {
      return null;
    }
    if (s.typ === "protokoll") {
      return bewerteProtokoll(s, z.antwort);
    }
    if (s.typ === "fachgespraech") {
      return bewerteFachgespraech(s, z.antwort);
    }
    return bewerteAufgabe(s, z.antwort);
  };

  const oeffneVerlassen = (ausloeser) => {
    if (phase === "start" || phase === "ergebnis") {
      aufraeumen();
      window.location.hash = "#/werkstatt";
      return;
    }
    if (aktiverDialog) {
      aktiverDialog.schliessen();
    }
    aktiverDialog = oeffneBestaetigungsDialog(ziel, {
      titel: "Auftrag verlassen?",
      text: "Möchtest du diesen Werkstatt-Auftrag abbrechen? Dein aktueller Fortschritt geht verloren.",
      bestaetigenText: "Verlassen",
      abbrechenText: "Weiterarbeiten",
      gefahr: true,
      rueckkehrElement: ausloeser,
      onBestaetigen: () => {
        aufraeumen();
        window.location.hash = "#/werkstatt";
      }
    });
  };

  const zeichne = (mitScroll = false) => {
    const fokusMerk = mitScroll ? null : merkeFokus(ziel); // Tastaturfokus halten (v0.14.1)
    if (beendet) {
      return;
    }
    stoppeSimulation();

    const rahmen = document.createElement("div");
    rahmen.className = "werk-fall-player";

    let fokusZiel = null;

    // === 1. START: AUFTRAGSBLATT ===
    if (phase === "start") {
      const zurueck = document.createElement("a");
      zurueck.className = "werk-zurueck";
      zurueck.href = "#/werkstatt";
      zurueck.textContent = "← Alle Werkstatt-Aufträge";

      const blatt = document.createElement("section");
      blatt.className = "karte werk-auftragsblatt";

      const blattKopf = document.createElement("div");
      blattKopf.className = "werk-blatt-kopf";

      const typLabel = document.createElement("span");
      typLabel.className = "werk-blatt-stempel";
      typLabel.textContent =
        fall.teil === 2
          ? "KUNDENAUFTRAG · TEIL 2"
          : "SERVICEAUFTRAG · TEIL 1";

      const nrSpan = document.createElement("span");
      nrSpan.className = "text-gedaempft";
      nrSpan.textContent = String(fall.id || fallId);

      blattKopf.append(typLabel, nrSpan);

      const titel = document.createElement("h2");
      titel.tabIndex = -1;
      titel.append(formatiereText(fall.titel || ""));
      fokusZiel = titel;

      const datenListe = document.createElement("dl");
      datenListe.className = "werk-blatt-daten";

      const zeilenDaten = [
        ["Fahrzeug", fall.fahrzeug || "–"],
        ["System", fall.system || "–"],
        ["Dauer", fall.dauerMin ? `ca. ${fall.dauerMin} Min.` : "–"],
        ["Schritte", `${schritte.length} Arbeitsschritte`]
      ];
      for (const [k, v] of zeilenDaten) {
        const zeile = document.createElement("div");
        zeile.className = "werk-blatt-zeile";
        const dt = document.createElement("dt");
        dt.textContent = k;
        const dd = document.createElement("dd");
        dd.append(formatiereText(String(v)));
        zeile.append(dt, dd);
        datenListe.append(zeile);
      }

      const beanstandungBox = document.createElement("blockquote");
      beanstandungBox.className = "werk-beanstandung";

      const bTitel = document.createElement("p");
      bTitel.className = "werk-beanstandung-label";
      bTitel.textContent = "Kundenbeanstandung:";

      const bText = document.createElement("p");
      bText.className = "werk-beanstandung-text";
      bText.append(
        document.createTextNode("„"),
        formatiereText(fall.kunde || ""),
        document.createTextNode("“")
      );

      beanstandungBox.append(bTitel, bText);

      const startKnopf = document.createElement("button");
      startKnopf.type = "button";
      startKnopf.className = "knopf knopf-primaer knopf-voll";
      startKnopf.textContent = "Auftrag starten";
      startKnopf.addEventListener("click", () => {
        phase = schritte.length > 0 ? "schritt" : "ergebnis";
        schrittIndex = 0;
        zeichne(true);
      });

      blatt.append(blattKopf, titel, datenListe, beanstandungBox, startKnopf);
      rahmen.append(zurueck, blatt);
    }

    // === 2. SCHRITT-FÜR-SCHRITT ===
    else if (phase === "schritt") {
      const schritt = schritte[schrittIndex];
      const z = schrittZustaende[schrittIndex];

      // Kopfzeile mit ✕, Schritt x von n und Fortschrittsbalken
      const kopf = document.createElement("header");
      kopf.className = "werk-schritt-kopf";

      const kopfZeile = document.createElement("div");
      kopfZeile.className = "werk-schritt-kopf-zeile";

      const schliessen = document.createElement("button");
      schliessen.type = "button";
      schliessen.className = "werk-schliessen";
      schliessen.setAttribute("aria-label", "Auftrag verlassen");
      schliessen.textContent = "✕";
      schliessen.addEventListener("click", () => oeffneVerlassen(schliessen));

      const kopfTexte = document.createElement("div");
      const auftragName = document.createElement("p");
      auftragName.className = "werk-kopf-name";
      auftragName.append(formatiereText(fall.titel || ""));

      const schrittStand = document.createElement("p");
      schrittStand.className = "text-gedaempft werk-kopf-stand";
      schrittStand.textContent = `Schritt ${schrittIndex + 1} von ${schritte.length}`;
      kopfTexte.append(auftragName, schrittStand);

      kopfZeile.append(schliessen, kopfTexte);

      const prozent = Math.round(((schrittIndex + 1) / Math.max(1, schritte.length)) * 100);
      const balkenRahmen = document.createElement("div");
      balkenRahmen.className = "fortschritt";
      balkenRahmen.setAttribute("role", "progressbar");
      balkenRahmen.setAttribute("aria-label", "Auftragsfortschritt");
      balkenRahmen.setAttribute("aria-valuemin", "0");
      balkenRahmen.setAttribute("aria-valuemax", "100");
      balkenRahmen.setAttribute("aria-valuenow", String(prozent));

      const balken = document.createElement("div");
      balken.className = "fortschritt-balken";
      balken.style.width = `${prozent}%`;
      balkenRahmen.append(balken);

      kopf.append(kopfZeile, balkenRahmen);
      rahmen.append(kopf);

      // Schritt-Inhaltskarte
      const karte = document.createElement("section");
      karte.className = "karte";

      const titel = document.createElement("h2");
      titel.tabIndex = -1;
      titel.append(formatiereText(schritt.titel || `Schritt ${schrittIndex + 1}`));
      fokusZiel = titel;
      karte.append(titel);

      const istPunkteSchritt =
        schritt.typ !== "info" && schritt.typ !== "simulation";

      if (schritt.typ === "info") {
        if (schritt.grafik) {
          const figur = erstelleGrafikFigur(schritt.grafik, schritt.titel || "");
          if (figur) {
            karte.append(figur);
          }
        }
        if (schritt.text) {
          const p = document.createElement("p");
          p.append(formatiereText(schritt.text));
          karte.append(p);
        }
      } else if (schritt.typ === "simulation") {
        if (schritt.text) {
          const p = document.createElement("p");
          p.append(formatiereText(schritt.text));
          karte.append(p);
        }
        if (schritt.hinweis) {
          const hinweis = document.createElement("p");
          // Tipp, keine Sicherheitswarnung -> neutraler Hinweis-Stil (Claude)
          hinweis.className = "sicherung-hinweis";
          hinweis.append(formatiereText(schritt.hinweis));
          karte.append(hinweis);
        }
        const simContainer = document.createElement("div");
        simContainer.className = "werk-sim-container";
        karte.append(simContainer);

        const meinToken = ++simToken;
        starteSimulation(
          simContainer,
          schritt.modul,
          schritt.einstellungen || {}
        ).then((handle) => {
          if (beendet || meinToken !== simToken) {
            handle.beenden();
            return;
          }
          aktivesSimHandle = handle;
        });
      } else if (schritt.typ === "protokoll") {
        karte.append(
          erstelleProtokollInhalt(schritt, z, (neu) => {
            z.antwort = neu;
            zeichne(false);
          })
        );
      } else if (schritt.typ === "fachgespraech") {
        karte.append(
          erstelleFachgespraechInhalt(schritt, z, (neu, neuZeichnen) => {
            z.antwort = neu;
            if (neuZeichnen) {
              zeichne(false);
            }
          })
        );
      } else if (AUFGABEN_SCHRITTE.has(schritt.typ)) {
        const aufgabeEl = erstelleAufgabe(
          schritt,
          {
            antwort: z.antwort,
            darstellung: darstellungen[schrittIndex],
            gesperrt: z.ausgewertet,
            ausgewertet: z.ausgewertet
          },
          (neu) => {
            z.antwort = neu;
            // Zahleingabe: nicht neu zeichnen, sonst schließt sich auf dem Handy
            // nach jeder Ziffer die Tastatur (Claude, v0.10.1)
            if (schritt.typ !== "zahl") {
              zeichne(false);
            }
          }
        );
        karte.append(aufgabeEl);
      } else {
        const hinweis = document.createElement("p");
        hinweis.textContent = "Dieser Arbeitsschritt wird übersprungen.";
        karte.append(hinweis);
      }

      rahmen.append(karte);

      // Aktionsknopf unten (Prüfen -> Weiter / Abschließen)
      const aktion = document.createElement("div");
      aktion.className = "werk-aktion";

      if (istPunkteSchritt && !z.ausgewertet) {
        const pruefenKnopf = document.createElement("button");
        pruefenKnopf.type = "button";
        pruefenKnopf.className = "knopf knopf-primaer knopf-voll";
        pruefenKnopf.textContent =
          schritt.typ === "fachgespraech" ? "Musterantwort zeigen" : "Prüfen";
        pruefenKnopf.addEventListener("click", () => {
          if (schritt.typ === "fachgespraech") {
            z.antwort = {
              text: z.antwort && z.antwort.text ? z.antwort.text : "",
              abgehakt: []
            };
          } else if (schritt.typ === "reihenfolge" && !Array.isArray(z.antwort)) {
            z.antwort = darstellungen[schrittIndex]?.startReihenfolge || [];
          }
          z.ausgewertet = true;
          zeichne(false);
        });
        aktion.append(pruefenKnopf);
      } else {
        const istLetzter = schrittIndex === schritte.length - 1;
        const weiterKnopf = document.createElement("button");
        weiterKnopf.type = "button";
        weiterKnopf.className = "knopf knopf-primaer knopf-voll";
        weiterKnopf.textContent = istLetzter ? "Auftrag abschließen" : "Weiter";
        weiterKnopf.addEventListener("click", () => {
          if (istLetzter) {
            phase = "ergebnis";
          } else {
            schrittIndex += 1;
          }
          zeichne(true);
        });
        aktion.append(weiterKnopf);
      }

      rahmen.append(aktion);
    }

    // === 3. ERGEBNISBILDSCHIRM ===
    else if (phase === "ergebnis") {
      let erreicht = 0;
      let moeglich = 0;
      const rueckblick = [];

      schritte.forEach((s, idx) => {
        const bew = holeSchrittBewertung(idx);
        if (bew) {
          erreicht += bew.punkte;
          moeglich += bew.max;
        }
        rueckblick.push({ schritt: s, bewertung: bew });
      });

      const prozent =
        moeglich > 0 ? Math.round((erreicht / moeglich) * 100) : 100;

      if (!ergebnisGespeichert) {
        ergebnisGespeichert = true;
        speichereWerkstattErgebnis(fall.id || fallId, erreicht, moeglich);
      }

      const kopfKarte = document.createElement("section");
      kopfKarte.className = "karte";

      const titel = document.createElement("h2");
      titel.tabIndex = -1;
      titel.textContent = "Auftrag abgeschlossen!";
      fokusZiel = titel;

      const fallName = document.createElement("p");
      fallName.className = "text-gedaempft";
      fallName.append(formatiereText(fall.titel || ""));

      const banner = document.createElement("p");
      banner.className =
        prozent >= 50 ? "meldung meldung-erfolg" : "meldung meldung-fehler";
      banner.setAttribute("aria-live", "polite");
      banner.textContent =
        moeglich > 0
          ? `${formatiereZahlDE(erreicht, 1)} von ${formatiereZahlDE(
              moeglich,
              1
            )} Punkten (${prozent} %)`
          : "Alle Arbeitsschritte erfolgreich bearbeitet (100 %)";

      const knoepfe = document.createElement("div");
      knoepfe.className = "knopf-gruppe";

      const nochmalKnopf = document.createElement("button");
      nochmalKnopf.type = "button";
      nochmalKnopf.className = "knopf";
      nochmalKnopf.textContent = "Nochmal";
      nochmalKnopf.addEventListener("click", () => {
        zustandZuruecksetzen();
        phase = schritte.length > 0 ? "schritt" : "start";
        zeichne(true);
      });

      const uebersichtKnopf = document.createElement("button");
      uebersichtKnopf.type = "button";
      uebersichtKnopf.className = "knopf knopf-primaer";
      uebersichtKnopf.textContent = "Zur Übersicht";
      uebersichtKnopf.addEventListener("click", () => {
        aufraeumen();
        window.location.hash = "#/werkstatt";
      });

      knoepfe.append(nochmalKnopf, uebersichtKnopf);
      kopfKarte.append(titel, fallName, banner, knoepfe);

      // Rückblick je Schritt
      const listeKarte = document.createElement("section");
      listeKarte.className = "karte";

      const listeTitel = document.createElement("h3");
      listeTitel.textContent = "Rückblick je Schritt";

      const liste = document.createElement("ol");
      liste.className = "werk-rueckblick-liste";

      rueckblick.forEach(({ schritt, bewertung }, idx) => {
        const li = document.createElement("li");
        li.className = "werk-rueckblick-zeile";

        const name = document.createElement("span");
        name.append(
          document.createTextNode(`${idx + 1}. `),
          formatiereText(schritt.titel || schritt.typ)
        );

        const wert = document.createElement("span");
        if (bewertung) {
          wert.className = `werk-rueckblick-status werk-status-${bewertung.status}`;
          const zeichen =
            bewertung.status === "richtig"
              ? "✓"
              : bewertung.status === "teilweise"
                ? "◐"
                : "✗";
          wert.textContent = `${zeichen} ${formatiereZahlDE(
            bewertung.punkte,
            1
          )}/${formatiereZahlDE(bewertung.max, 1)}`;
        } else {
          wert.className = "text-gedaempft";
          wert.textContent = "Bearbeitet";
        }

        li.append(name, wert);
        liste.append(li);
      });

      listeKarte.append(listeTitel, liste);
      rahmen.append(kopfKarte, listeKarte);
    }

    ziel.replaceChildren(rahmen);
    stelleFokusWiederHer(ziel, fokusMerk);

    if (mitScroll) {
      window.scrollTo(0, 0);
      if (fokusZiel) {
        fokusZiel.focus({ preventScroll: true });
      }
    }
  };

  zustandZuruecksetzen();
  zeichne(true);
}
