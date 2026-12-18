// app/js/ansichten/pruefung.js
import { UNTERSTUETZTE_TYPEN } from "../pruefung/aufgaben.js";

import { ladeJSON, zeigeLadefehler } from "../daten.js";
import { ladePruefungsverlauf } from "../speicher.js";
import { formatiereText } from "../text.js";
import {
  formatiereZahlDE,
  oeffneBestaetigungsDialog
} from "../pruefung/helfer.js";
import {
  ladeLaufendePruefung,
  verwerfeLaufendePruefung,
  erstelleDurchgangZustand,
  renderDurchgang
} from "../pruefung/durchgang.js";
import {
  berechnePruefungsErgebnis,
  renderErgebnis
} from "../pruefung/ergebnis.js";

/**
 * Formatiert ein Datum aus dem Prüfungsverlauf auf Deutsch.
 * @param {string|number|undefined} wert
 * @returns {string}
 */
function formatiereVerlaufDatum(wert) {
  if (!wert) {
    return "–";
  }
  const datum = new Date(wert);
  if (Number.isNaN(datum.getTime())) {
    return "–";
  }
  return datum.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

/**
 * Berechnet die sinnvoll wählbaren Aufgabenzahlen (10 / 20 / alle)
 * ohne Duplikate und höchstens so viele wie vorhanden.
 * @param {number} verfuegbar
 * @returns {Array<{ wert: number, label: string }>}
 */
function ermittleAnzahlOptionen(verfuegbar) {
  const optionen = [];
  if (verfuegbar > 10) {
    optionen.push({ wert: 10, label: "10 Aufgaben" });
  }
  if (verfuegbar > 20) {
    optionen.push({ wert: 20, label: "20 Aufgaben" });
  }
  optionen.push({
    wert: verfuegbar,
    label: `Alle (${verfuegbar})`
  });
  return optionen;
}

/**
 * Berechnet das Zeitlimit in vollen Minuten (aufgerundet).
 */
function berechneZeitLimitMin(bereich, anzahl) {
  const basisDauer = Number(bereich.dauerMin) > 0 ? Number(bereich.dauerMin) : 30;
  const basisAnzahl =
    Number(bereich.aufgabenProDurchgang) > 0
      ? Number(bereich.aufgabenProDurchgang)
      : Math.max(1, anzahl);
  return Math.ceil((basisDauer * anzahl) / basisAnzahl);
}

/**
 * Erstellt die Verlaufskarte mit den letzten 10 Ergebnissen und Durchschnitt je Bereich.
 */
function erstelleVerlaufKarte(bereiche) {
  const verlauf = ladePruefungsverlauf();
  const karte = document.createElement("section");
  karte.className = "karte";

  const ueberschrift = document.createElement("h3");
  ueberschrift.textContent = "Dein Verlauf";
  karte.append(ueberschrift);

  if (!Array.isArray(verlauf) || verlauf.length === 0) {
    const leer = document.createElement("p");
    leer.className = "text-gedaempft";
    leer.textContent =
      "Du hast noch keine Prüfung oder Übung abgeschlossen. Starte oben deinen ersten Durchgang.";
    karte.append(leer);
    return karte;
  }

  const bereichNamen = new Map(
    (bereiche || []).map((b) => [b.id, b.titel || b.id])
  );

  // Durchschnitt je Bereich berechnen
  const nachBereich = new Map();
  for (const eintrag of verlauf) {
    if (!eintrag || !eintrag.bereich) {
      continue;
    }
    const sammlung = nachBereich.get(eintrag.bereich) || {
      summeProzent: 0,
      summeNote: 0,
      anzahl: 0
    };
    sammlung.summeProzent += Number(eintrag.punkte) || 0;
    sammlung.summeNote += Number(eintrag.note) || 6;
    sammlung.anzahl += 1;
    nachBereich.set(eintrag.bereich, sammlung);
  }

  if (nachBereich.size > 0) {
    const schnittTitel = document.createElement("p");
    schnittTitel.className = "pruef-muster-titel";
    schnittTitel.textContent = "Durchschnitt je Bereich";
    karte.append(schnittTitel);

    const schnittListe = document.createElement("ul");
    schnittListe.className = "pruef-schnitt-liste";

    for (const [bereichId, daten] of nachBereich.entries()) {
      const li = document.createElement("li");
      li.className = "pruef-schnitt-zeile";

      const name = document.createElement("span");
      name.append(formatiereText(bereichNamen.get(bereichId) || bereichId));

      const wert = document.createElement("strong");
      const mittelProzent = Math.round(daten.summeProzent / daten.anzahl);
      const mittelNote = formatiereZahlDE(daten.summeNote / daten.anzahl, 1);
      wert.textContent = `Ø ${mittelProzent} % (Note ${mittelNote})`;

      li.append(name, wert);
      schnittListe.append(li);
    }

    karte.append(schnittListe);
  }

  // Letzte 10 Ergebnisse (neueste zuerst)
  const letzteZehn = verlauf.slice(-10).reverse();
  const listeTitel = document.createElement("p");
  listeTitel.className = "pruef-muster-titel";
  listeTitel.textContent = "Letzte Ergebnisse";
  karte.append(listeTitel);

  const liste = document.createElement("ul");
  liste.className = "pruef-verlauf-liste";

  for (const eintrag of letzteZehn) {
    const li = document.createElement("li");
    li.className = "pruef-verlauf-zeile";

    const links = document.createElement("div");
    const bereichSpan = document.createElement("strong");
    bereichSpan.append(
      formatiereText(bereichNamen.get(eintrag.bereich) || eintrag.bereich || "–")
    );

    const meta = document.createElement("p");
    meta.className = "text-gedaempft pruef-verlauf-meta";
    const datumText = formatiereVerlaufDatum(
      eintrag.datum || eintrag.abgeschlossenAm || eintrag.zeitpunkt
    );
    const modusText = eintrag.modus === "pruefung" ? "Prüfung" : "Übung";
    meta.textContent = `${datumText} · ${modusText}`;

    links.append(bereichSpan, meta);

    const rechts = document.createElement("div");
    rechts.className = "pruef-verlauf-werte";

    const prozent = Number(eintrag.punkte) || 0;
    const abzeichen = document.createElement("span");
    abzeichen.className =
      prozent >= 50
        ? "pruef-verlauf-badge pruef-badge-ok"
        : "pruef-verlauf-badge pruef-badge-nicht";
    abzeichen.textContent = `${prozent} % · Note ${eintrag.note ?? "–"}`;

    rechts.append(abzeichen);
    li.append(links, rechts);
    liste.append(li);
  }

  karte.append(liste);
  return karte;
}

/**
 * Rendert den Prüfungsmodus (#/pruefung).
 * @param {HTMLElement} ziel
 */
export async function render(ziel) {
  let pruefDaten;
  try {
    pruefDaten = await ladeJSON("pruefung/aufgaben.json");
    // Aufgaben können auf mehrere Teildateien verteilt sein (Claude, v0.6)
    if (Array.isArray(pruefDaten.teile) && pruefDaten.teile.length > 0) {
      const teile = await Promise.all(
        pruefDaten.teile
          .filter((t) => /^[A-Za-z0-9_-]+\.json$/.test(String(t)))
          .map((t) => ladeJSON(`pruefung/${t}`))
      );
      pruefDaten = {
        ...pruefDaten,
        aufgaben: [
          ...(Array.isArray(pruefDaten.aufgaben) ? pruefDaten.aufgaben : []),
          ...teile.flatMap((t) => (Array.isArray(t.aufgaben) ? t.aufgaben : []))
        ]
      };
    }
    // Nur Aufgabentypen anbieten, die diese App-Version darstellen kann (Claude)
    if (Array.isArray(pruefDaten.aufgaben)) {
      pruefDaten = { ...pruefDaten, aufgaben: pruefDaten.aufgaben.filter((a) => a && UNTERSTUETZTE_TYPEN.has(a.typ)) };
    }
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error
        ? fehler.message
        : "Die Prüfungsaufgaben konnten nicht geladen werden.",
      () => {
        render(ziel);
      }
    );
    return;
  }

  const bereiche = Array.isArray(pruefDaten.bereiche) ? pruefDaten.bereiche : [];
  const aufgaben = Array.isArray(pruefDaten.aufgaben) ? pruefDaten.aufgaben : [];

  let aktiverDurchgang = null;
  let letzterStartOptionen = null;

  const stoppeAktivenDurchgang = () => {
    if (aktiverDurchgang) {
      aktiverDurchgang.beenden();
      aktiverDurchgang = null;
    }
  };

  // Timer und Listener beim Verlassen der Route sauber beenden
  const onHashWechsel = () => {
    if (window.location.hash !== "#/pruefung") {
      stoppeAktivenDurchgang();
      window.removeEventListener("hashchange", onHashWechsel);
    }
  };
  window.addEventListener("hashchange", onHashWechsel);

  /**
   * Startet einen Durchgang (neu oder fortgesetzt).
   */
  const starteDurchgang = (laufend) => {
    stoppeAktivenDurchgang();
    // Kann bei abgelaufener Zeit schon während renderDurchgang() enden (Claude, v0.10.1)
    let schonBeendet = false;
    const handle = renderDurchgang(ziel, pruefDaten, laufend, {
      onBeendet: (beendetStand, durchgangAufgaben) => {
        schonBeendet = true;
        aktiverDurchgang = null;
        const auswertung = berechnePruefungsErgebnis(
          beendetStand,
          durchgangAufgaben,
          pruefDaten.notenschluessel
        );
        renderErgebnis(ziel, auswertung, {
          onZurueck: () => zeichneStartseite(),
          onNochmal: () => {
            const neuOptionen = letzterStartOptionen || {
              bereichId: beendetStand.bereichId,
              modus: beendetStand.modus,
              anzahl: beendetStand.aufgabenIds.length
            };
            const neu = erstelleDurchgangZustand(pruefDaten, neuOptionen);
            starteDurchgang(neu);
          }
        });
      },
      onAbgebrochen: () => {
        schonBeendet = true;
        aktiverDurchgang = null;
        zeichneStartseite();
      }
    });
    aktiverDurchgang = schonBeendet ? null : handle;
  };

  /**
   * Zeichnet die Prüfungs-Startseite mit Bereichen und Verlauf.
   */
  const zeichneStartseite = () => {
    stoppeAktivenDurchgang();

    const container = document.createElement("div");
    container.className = "pruef-start";

    const ueberschrift = document.createElement("h2");
    ueberschrift.textContent = "Prüfung";

    const einleitung = document.createElement("p");
    einleitung.className = "text-gedaempft";
    einleitung.textContent =
      "Trainiere für die schriftliche Gesellenprüfung Teil 1 und Teil 2 – im Prüfungsmodus mit Zeitlimit oder entspannt als Übung.";

    container.append(ueberschrift, einleitung);

    // Einstieg „Fachgespräch üben“ (Claude, v0.14)
    const fgKarte = document.createElement("a");
    fgKarte.className = "karte fg-einstieg";
    fgKarte.href = "#/fachgespraech";
    const fgTitel = document.createElement("span");
    fgTitel.className = "fg-einstieg-titel";
    fgTitel.textContent = "Fachgespräch üben";
    const fgText = document.createElement("span");
    fgText.className = "fg-einstieg-text";
    fgText.textContent = "Prüferfragen zu echten Werkstattaufträgen – mit Musterantworten und Checkliste.";
    fgKarte.append(fgTitel, fgText);
    container.append(fgKarte);

    // Hinweis auf laufende Prüfung aus localStorage
    const laufend = ladeLaufendePruefung();
    if (laufend) {
      const fortsetzenKarte = document.createElement("section");
      fortsetzenKarte.className = "karte pruef-fortsetzen-karte";

      const fTitel = document.createElement("h3");
      fTitel.textContent = "Du hast eine laufende Prüfung";

      const fInfo = document.createElement("p");
      fInfo.className = "text-gedaempft";
      const modusLabel = laufend.modus === "pruefung" ? "Prüfung" : "Übung";
      fInfo.textContent = `${laufend.bereichTitel || laufend.bereichId} (${modusLabel}, ${laufend.aufgabenIds.length} Aufgaben)`;
      // Zeit im Prüfungsmodus schon abgelaufen? Dann vorher ehrlich sagen (Claude, v0.10.1)
      const zeitAbgelaufen =
        laufend.modus === "pruefung" &&
        Number.isFinite(laufend.startZeit) &&
        Number.isFinite(laufend.zeitLimitSek) &&
        Date.now() - laufend.startZeit >= laufend.zeitLimitSek * 1000;
      if (zeitAbgelaufen) {
        fInfo.textContent += " – die Zeit ist abgelaufen. Beim Öffnen wird die Prüfung mit deinen bisherigen Antworten ausgewertet.";
      }

      const knoepfe = document.createElement("div");
      knoepfe.className = "knopf-gruppe";

      const weiterKnopf = document.createElement("button");
      weiterKnopf.type = "button";
      weiterKnopf.className = "knopf knopf-primaer";
      weiterKnopf.textContent = zeitAbgelaufen ? "Auswerten" : "Fortsetzen";
      weiterKnopf.addEventListener("click", () => {
        letzterStartOptionen = {
          bereichId: laufend.bereichId,
          modus: laufend.modus,
          anzahl: laufend.aufgabenIds.length
        };
        starteDurchgang(laufend);
      });

      const verwerfenKnopf = document.createElement("button");
      verwerfenKnopf.type = "button";
      verwerfenKnopf.className = "knopf";
      verwerfenKnopf.textContent = "Verwerfen";
      verwerfenKnopf.addEventListener("click", () => {
        verwerfeLaufendePruefung();
        zeichneStartseite();
      });

      knoepfe.append(weiterKnopf, verwerfenKnopf);
      fortsetzenKarte.append(fTitel, fInfo, knoepfe);
      container.append(fortsetzenKarte);
    }

    // Karten je Prüfungsbereich
    for (const bereich of bereiche) {
      const bereichAufgaben = aufgaben.filter(
        (a) => a && a.bereich === bereich.id
      );
      const verfuegbar = bereichAufgaben.length;

      const karte = document.createElement("section");
      karte.className = "karte pruef-bereich-karte";

      const titel = document.createElement("h3");
      titel.append(formatiereText(bereich.titel || bereich.id));

      const beschreibung = document.createElement("p");
      beschreibung.className = "pruef-bereich-beschreibung";
      beschreibung.append(formatiereText(bereich.beschreibung || ""));

      const meta = document.createElement("p");
      meta.className = "text-gedaempft pruef-bereich-meta";
      meta.textContent = `Reguläre Dauer: ${bereich.dauerMin} Min. · Verfügbar: ${verfuegbar} ${
        verfuegbar === 1 ? "Aufgabe" : "Aufgaben"
      }`;

      karte.append(titel, beschreibung, meta);

      if (verfuegbar === 0) {
        const leerHinweis = document.createElement("p");
        leerHinweis.className = "text-gedaempft";
        leerHinweis.textContent =
          "Für diesen Bereich werden gerade Aufgaben erstellt.";
        karte.append(leerHinweis);
        container.append(karte);
        continue;
      }

      // Zustand pro Bereichskarte
      let gewaehlterModus = "pruefung";
      const anzahlOptionen = ermittleAnzahlOptionen(verfuegbar);
      const standardAnzahl =
        anzahlOptionen.find(
          (o) => o.wert === Math.min(bereich.aufgabenProDurchgang || 20, verfuegbar)
        )?.wert ?? anzahlOptionen[anzahlOptionen.length - 1].wert;
      let gewaehlteAnzahl = standardAnzahl;

      // Modus-Umschalter
      const modusGruppe = document.createElement("div");
      modusGruppe.className = "pruef-segment";
      modusGruppe.setAttribute("role", "group");
      modusGruppe.setAttribute("aria-label", `Modus für ${bereich.titel}`);

      const pruefKnopf = document.createElement("button");
      pruefKnopf.type = "button";
      pruefKnopf.className = "pruef-segment-knopf aktiv";
      pruefKnopf.textContent = "Prüfung";
      pruefKnopf.setAttribute("aria-pressed", "true");

      const uebungKnopf = document.createElement("button");
      uebungKnopf.type = "button";
      uebungKnopf.className = "pruef-segment-knopf";
      uebungKnopf.textContent = "Übung";
      uebungKnopf.setAttribute("aria-pressed", "false");

      modusGruppe.append(pruefKnopf, uebungKnopf);

      // Anzahl-Auswahl
      const anzahlZeile = document.createElement("div");
      anzahlZeile.className = "pruef-anzahl-zeile";

      const anzahlLabel = document.createElement("label");
      anzahlLabel.className = "formular-label";
      const selectId = `pruef-anzahl-${bereich.id}`;
      anzahlLabel.htmlFor = selectId;
      anzahlLabel.textContent = "Anzahl Aufgaben";

      const anzahlSelect = document.createElement("select");
      anzahlSelect.id = selectId;
      anzahlSelect.className = "formular-auswahl";

      for (const optDaten of anzahlOptionen) {
        const opt = document.createElement("option");
        opt.value = String(optDaten.wert);
        opt.textContent = optDaten.label;
        if (optDaten.wert === gewaehlteAnzahl) {
          opt.selected = true;
        }
        anzahlSelect.append(opt);
      }

      anzahlZeile.append(anzahlLabel, anzahlSelect);

      // Dynamischer Hinweis zu Zeitlimit / Modus
      const modusInfo = document.createElement("p");
      modusInfo.className = "text-gedaempft pruef-modus-info";

      const aktualisiereModusInfo = () => {
        if (gewaehlterModus === "pruefung") {
          const zeitMin = berechneZeitLimitMin(bereich, gewaehlteAnzahl);
          modusInfo.textContent = `Zeitlimit: ${zeitMin} Min. · Ergebnis erst nach Abgabe`;
        } else {
          modusInfo.textContent =
            "Ohne Zeitlimit · sofortige Auswertung und Erklärung je Aufgabe";
        }
      };

      pruefKnopf.addEventListener("click", () => {
        gewaehlterModus = "pruefung";
        pruefKnopf.classList.add("aktiv");
        pruefKnopf.setAttribute("aria-pressed", "true");
        uebungKnopf.classList.remove("aktiv");
        uebungKnopf.setAttribute("aria-pressed", "false");
        aktualisiereModusInfo();
      });

      uebungKnopf.addEventListener("click", () => {
        gewaehlterModus = "uebung";
        uebungKnopf.classList.add("aktiv");
        uebungKnopf.setAttribute("aria-pressed", "true");
        pruefKnopf.classList.remove("aktiv");
        pruefKnopf.setAttribute("aria-pressed", "false");
        aktualisiereModusInfo();
      });

      anzahlSelect.addEventListener("change", () => {
        gewaehlteAnzahl = Number(anzahlSelect.value) || verfuegbar;
        aktualisiereModusInfo();
      });

      aktualisiereModusInfo();

      const startKnopf = document.createElement("button");
      startKnopf.type = "button";
      startKnopf.className = "knopf knopf-primaer knopf-voll";
      startKnopf.textContent = "Durchgang starten";
      startKnopf.addEventListener("click", () => {
        const starteNeu = () => {
          const optionen = {
            bereichId: bereich.id,
            modus: gewaehlterModus,
            anzahl: gewaehlteAnzahl
          };
          letzterStartOptionen = optionen;
          const neu = erstelleDurchgangZustand(pruefDaten, optionen);
          starteDurchgang(neu);
        };

        if (ladeLaufendePruefung()) {
          oeffneBestaetigungsDialog(ziel, {
            titel: "Laufende Prüfung ersetzen?",
            text: "Du hast noch eine angefangene Prüfung gespeichert. Wenn du neu startest, wird der alte Stand verworfen.",
            bestaetigenText: "Neu starten",
            abbrechenText: "Abbrechen",
            gefahr: true,
            rueckkehrElement: startKnopf,
            onBestaetigen: starteNeu
          });
        } else {
          starteNeu();
        }
      });

      karte.append(modusGruppe, anzahlZeile, modusInfo, startKnopf);
      container.append(karte);
    }

    // Verlaufskarte unten anhängen
    container.append(erstelleVerlaufKarte(bereiche));

    ziel.replaceChildren(container);
    window.scrollTo(0, 0);
  };

  zeichneStartseite();
}
