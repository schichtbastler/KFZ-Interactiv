// app/js/pruefung/durchgang.js

import { formatiereText } from "../text.js";
import {
  mischeFisherYates,
  formatiereTimer,
  oeffneBestaetigungsDialog,
  merkeFokus,
  stelleFokusWiederHer
} from "./helfer.js";
import {
  bereiteAufgabeVor,
  erstelleAufgabe,
  istAufgabeBeantwortet,
  bewerteAufgabe
} from "./aufgaben.js";

// Allgemeine Tipps, wenn eine Aufgabe (noch) keinen eigenen Tipp hat (Claude, v0.13)
const ALLGEMEINE_TIPPS = {
  auswahl: "Streich in Gedanken zuerst die Antworten, die sicher falsch sind. Was bleibt übrig?",
  mehrfach: "Hier können mehrere Antworten richtig sein. Prüfe jede Antwort einzeln: Stimmt sie – ja oder nein?",
  zahl: "Prüfe Formel, Einheiten und Komma. Hast du richtig umgestellt und alle Werte in passende Einheiten umgerechnet?",
  zuordnung: "Fang mit dem Paar an, bei dem du dir ganz sicher bist. Die übrigen ergeben sich dann leichter.",
  reihenfolge: "Überlege, was ganz am Anfang und was ganz am Ende passieren muss – dann füll die Mitte auf.",
  lueckentext: "Lies den ganzen Satz bis zum Ende. Welches Wort passt fachlich und grammatisch in die Lücke?",
  kategorien: "Nimm dir jeden Begriff einzeln vor und frag dich: Wozu gehört er wirklich?",
  hotspot: "Schau dir das Bild in Ruhe an und überlege, wo das gesuchte Bauteil im Fahrzeug sitzt.",
  protokoll: "Vergleiche jeden Messwert mit dem Sollwert. Liegt er im erlaubten Bereich?"
};

// Aufgabenübersicht im Durchgang auf- oder zugeklappt (bleibt beim Blättern erhalten)
let uebersichtOffen = false;

export const LAUFENDE_PRUEFUNG_SCHLUESSEL = "kfz-interactiv-laufende-pruefung";
const WARNUNG_REST_SEK = 5 * 60;

/**
 * Speichert den laufenden Prüfungsstand in localStorage (Fehler abgefangen).
 */
function speichereLaufendenStand(laufend) {
  try {
    window.localStorage.setItem(
      LAUFENDE_PRUEFUNG_SCHLUESSEL,
      JSON.stringify(laufend)
    );
  } catch {
    // Speicherfehler nie zum Absturz führen lassen
  }
}

/**
 * Lädt eine gespeicherte laufende Prüfung oder gibt null zurück.
 */
export function ladeLaufendePruefung() {
  try {
    const roh = window.localStorage.getItem(LAUFENDE_PRUEFUNG_SCHLUESSEL);
    if (!roh) {
      return null;
    }
    const daten = JSON.parse(roh);
    if (
      !daten ||
      typeof daten !== "object" ||
      typeof daten.bereichId !== "string" ||
      !Array.isArray(daten.aufgabenIds) ||
      daten.aufgabenIds.length === 0
    ) {
      return null;
    }
    return daten;
  } catch {
    return null;
  }
}

/**
 * Entfernt die zwischengespeicherte laufende Prüfung aus localStorage.
 */
export function verwerfeLaufendePruefung() {
  try {
    window.localStorage.removeItem(LAUFENDE_PRUEFUNG_SCHLUESSEL);
  } catch {
    // Ignorieren
  }
}

/**
 * Erstellt einen neuen Prüfungs- oder Übungsdurchgang mit zufällig gezogenen Aufgaben.
 * @param {object} pruefDaten Inhalt von pruefung/aufgaben.json
 * @param {{ bereichId: string, modus: "pruefung"|"uebung", anzahl: number }} optionen
 */
export function erstelleDurchgangZustand(pruefDaten, optionen) {
  const bereich = (pruefDaten.bereiche || []).find(
    (b) => b.id === optionen.bereichId
  );
  const alleDesBereichs = (pruefDaten.aufgaben || []).filter(
    (a) => a && a.bereich === optionen.bereichId
  );

  const anzahl = Math.max(
    1,
    Math.min(alleDesBereichs.length, Number(optionen.anzahl) || alleDesBereichs.length)
  );
  const gezogen = mischeFisherYates(alleDesBereichs).slice(0, anzahl);

  const proDurchgang =
    bereich && Number(bereich.aufgabenProDurchgang) > 0
      ? Number(bereich.aufgabenProDurchgang)
      : anzahl;
  const dauerMinBasis =
    bereich && Number(bereich.dauerMin) > 0 ? Number(bereich.dauerMin) : 30;
  const zeitLimitMin = Math.ceil((dauerMinBasis * anzahl) / proDurchgang);

  const darstellungen = {};
  for (const aufgabe of gezogen) {
    darstellungen[aufgabe.id] = bereiteAufgabeVor(aufgabe);
  }

  const laufend = {
    bereichId: optionen.bereichId,
    bereichTitel: bereich ? bereich.titel : optionen.bereichId,
    modus: optionen.modus === "uebung" ? "uebung" : "pruefung",
    aufgabenIds: gezogen.map((a) => a.id),
    darstellungen,
    antworten: {},
    markiert: [],
    geprueft: {},
    aktuellerIndex: 0,
    phase: "bearbeitung", // "bearbeitung" | "offen_bewerten"
    startZeit: Date.now(),
    zeitLimitSek: zeitLimitMin * 60,
    dauerSek: null
  };

  speichereLaufendenStand(laufend);
  return laufend;
}

/**
 * Rendert den aktiven Prüfungs- oder Übungsdurchgang inkl. Timer und Selbstbewertung.
 *
 * @param {HTMLElement} ziel
 * @param {object} pruefDaten
 * @param {object} laufend
 * @param {{ onBeendet: (laufend: object, aufgaben: object[]) => void, onAbgebrochen: () => void }} callbacks
 * @returns {{ beenden: () => void }}
 */
export function renderDurchgang(ziel, pruefDaten, laufend, callbacks) {
  const aufgabenMap = new Map(
    (pruefDaten.aufgaben || []).map((a) => [a.id, a])
  );
  const aufgaben = laufend.aufgabenIds
    .map((id) => aufgabenMap.get(id))
    .filter(Boolean);

  if (aufgaben.length === 0) {
    verwerfeLaufendePruefung();
    callbacks.onAbgebrochen();
    return { beenden() {} };
  }

  let beendet = false;
  let timerId = null;
  let aktiverDialog = null;
  let timerElement = null;
  let zeitWarnungBanner = null;
  let automatischAbgegeben = false;

  const stoppeTimer = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const berechneRestSekunden = () => {
    const vergangen = Math.floor((Date.now() - laufend.startZeit) / 1000);
    return Math.max(0, laufend.zeitLimitSek - vergangen);
  };

  const berechneBenoetigteSekunden = () => {
    const vergangen = Math.max(1, Math.floor((Date.now() - laufend.startZeit) / 1000));
    if (laufend.modus === "pruefung") {
      return Math.min(laufend.zeitLimitSek, vergangen);
    }
    return vergangen;
  };

  /**
   * Schließt die Bearbeitungsphase ab (bei offenen Aufgaben im Prüfungsmodus
   * folgt zuerst der Schritt "Offene Aufgaben bewerten").
   */
  const abgabeAusloesen = (durchZeitablauf = false) => {
    if (beendet) {
      return;
    }
    stoppeTimer();
    if (laufend.dauerSek === null) {
      laufend.dauerSek = durchZeitablauf
        ? laufend.zeitLimitSek
        : berechneBenoetigteSekunden();
    }

    const offeneAufgaben = aufgaben.filter((a) => a.typ === "offen");
    if (laufend.modus === "pruefung" && offeneAufgaben.length > 0) {
      // Standardmäßig leere Checkliste anlegen, damit 0 Haken als bewertet gilt
      for (const offen of offeneAufgaben) {
        const bisher = laufend.antworten[offen.id];
        laufend.antworten[offen.id] = {
          text: bisher && typeof bisher.text === "string" ? bisher.text : "",
          abgehakt:
            bisher && Array.isArray(bisher.abgehakt) ? bisher.abgehakt : []
        };
      }
      laufend.phase = "offen_bewerten";
      speichereLaufendenStand(laufend);
      zeichne(true);
      return;
    }

    // Im Übungsmodus unbewertete offene Aufgaben ebenfalls mit leerer Checkliste abschließen
    for (const offen of offeneAufgaben) {
      const bisher = laufend.antworten[offen.id];
      if (!bisher || !Array.isArray(bisher.abgehakt)) {
        laufend.antworten[offen.id] = {
          text: bisher && typeof bisher.text === "string" ? bisher.text : "",
          abgehakt: []
        };
      }
    }

    aufraeumen();
    callbacks.onBeendet(laufend, aufgaben);
  };

  const aktualisiereTimerAnzeige = () => {
    if (
      beendet ||
      laufend.modus !== "pruefung" ||
      laufend.phase !== "bearbeitung"
    ) {
      return;
    }

    const restSek = berechneRestSekunden();

    if (timerElement) {
      timerElement.textContent = formatiereTimer(restSek);
      timerElement.classList.toggle(
        "pruef-timer-warnung",
        restSek <= WARNUNG_REST_SEK
      );
    }

    if (zeitWarnungBanner) {
      zeitWarnungBanner.hidden = restSek > WARNUNG_REST_SEK || restSek === 0;
    }

    if (restSek <= 0 && !automatischAbgegeben) {
      automatischAbgegeben = true;
      abgabeAusloesen(true);
    }
  };

  const onVisibilityChange = () => {
    if (!document.hidden) {
      aktualisiereTimerAnzeige();
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  if (laufend.modus === "pruefung" && laufend.phase === "bearbeitung") {
    timerId = window.setInterval(aktualisiereTimerAnzeige, 500);
  }

  /**
   * Öffnet den Abbruch-Dialog.
   */
  const abbrechenAnfragen = (ausloeser) => {
    if (aktiverDialog) {
      aktiverDialog.schliessen();
    }
    aktiverDialog = oeffneBestaetigungsDialog(ziel, {
      titel: "Durchgang abbrechen?",
      text: "Möchtest du den laufenden Durchgang wirklich abbrechen und verwerfen?",
      bestaetigenText: "Verwerfen",
      abbrechenText: "Weiterarbeiten",
      gefahr: true,
      rueckkehrElement: ausloeser,
      onBestaetigen: () => {
        verwerfeLaufendePruefung();
        aufraeumen();
        callbacks.onAbgebrochen();
      }
    });
  };

  /**
   * Öffnet den Abgabe-Dialog (zählt offene/unbeantwortete Aufgaben).
   */
  const abgebenAnfragen = (ausloeser) => {
    let unbeantwortet = 0;
    for (const a of aufgaben) {
      if (!istAufgabeBeantwortet(a, laufend.antworten[a.id])) {
        unbeantwortet += 1;
      }
    }

    const text =
      unbeantwortet > 0
        ? unbeantwortet === 1
          ? "1 Aufgabe noch unbeantwortet. Trotzdem abgeben?"
          : `${unbeantwortet} Aufgaben noch unbeantwortet. Trotzdem abgeben?`
        : "Alle Aufgaben wurden bearbeitet. Möchtest du jetzt abgeben?";

    if (aktiverDialog) {
      aktiverDialog.schliessen();
    }
    aktiverDialog = oeffneBestaetigungsDialog(ziel, {
      titel: laufend.modus === "pruefung" ? "Prüfung abgeben?" : "Übung abschließen?",
      text,
      bestaetigenText: "Abgeben",
      abbrechenText: "Zurück",
      gefahr: false,
      rueckkehrElement: ausloeser,
      onBestaetigen: () => abgabeAusloesen(false)
    });
  };

  /**
   * Rendert den Zwischenschritt "Offene Aufgaben bewerten" nach der Abgabe.
   */
  const zeichneOffeneBewertung = (container) => {
    const kopf = document.createElement("section");
    kopf.className = "karte";

    const titel = document.createElement("h2");
    titel.tabIndex = -1;
    titel.textContent = "Offene Aufgaben bewerten";

    const hinweis = document.createElement("p");
    hinweis.className = "text-gedaempft";
    hinweis.textContent =
      "Vergleiche deine Antworten mit den Musterlösungen und hake ehrlich alle Stichworte ab, die du genannt hast.";

    kopf.append(titel, hinweis);
    container.append(kopf);

    const offene = aufgaben.filter((a) => a.typ === "offen");

    offene.forEach((aufgabe, idx) => {
      const karte = document.createElement("section");
      karte.className = "karte";

      const sub = document.createElement("h3");
      sub.textContent = `Offene Aufgabe ${idx + 1} von ${offene.length}`;
      karte.append(sub);

      const antwortObj = laufend.antworten[aufgabe.id] || {
        text: "",
        abgehakt: []
      };

      const frageEl = document.createElement("p");
      frageEl.className = "pruef-frage-text";
      frageEl.append(formatiereText(aufgabe.frage || ""));

      const eigenKasten = document.createElement("div");
      eigenKasten.className = "pruef-eigenantwort";
      const eigenLabel = document.createElement("p");
      eigenLabel.className = "pruef-muster-titel";
      eigenLabel.textContent = "Deine Antwort:";
      const eigenText = document.createElement("p");
      eigenText.textContent =
        antwortObj.text && antwortObj.text.trim()
          ? antwortObj.text
          : "(Keine Antwort eingegeben)";
      eigenKasten.append(eigenLabel, eigenText);

      const aufgabeDom = erstelleAufgabe(
        { ...aufgabe, frage: "" },
        {
          antwort: antwortObj,
          gesperrt: true,
          ausgewertet: false,
          zeigeSelbstbewertung: true
        },
        (neu) => {
          laufend.antworten[aufgabe.id] = neu;
          speichereLaufendenStand(laufend);
        }
      );

      // Textarea in diesem Schritt ausblenden, da eigene Antwort oben lesbar steht
      const verstecktesFeld = aufgabeDom.querySelector("textarea");
      const verstecktesLabel = aufgabeDom.querySelector("label.formular-label");
      if (verstecktesFeld) {
        verstecktesFeld.hidden = true;
      }
      if (verstecktesLabel) {
        verstecktesLabel.hidden = true;
      }

      karte.append(frageEl, eigenKasten, aufgabeDom);
      container.append(karte);
    });

    const abschlussKnopf = document.createElement("button");
    abschlussKnopf.type = "button";
    abschlussKnopf.className = "knopf knopf-primaer knopf-voll";
    abschlussKnopf.textContent = "Bewertung abschließen & Ergebnis anzeigen";
    abschlussKnopf.addEventListener("click", () => {
      aufraeumen();
      callbacks.onBeendet(laufend, aufgaben);
    });

    container.append(abschlussKnopf);
    return titel;
  };

  /**
   * Zeichnet die aktuelle Bearbeitungsansicht oder die Selbstbewertung.
   */
  const zeichne = (nachObenScrollen = false) => {
    if (beendet) {
      return;
    }

    const fokusMerk = nachObenScrollen ? null : merkeFokus(ziel); // Tastaturfokus halten (v0.14.1)
    const rahmen = document.createElement("div");
    rahmen.className = "pruef-durchgang";

    let fokusZiel = null;

    if (laufend.phase === "offen_bewerten") {
      timerElement = null;
      zeitWarnungBanner = null;
      fokusZiel = zeichneOffeneBewertung(rahmen);
      ziel.replaceChildren(rahmen);
      if (nachObenScrollen) {
        window.scrollTo(0, 0);
        if (fokusZiel) {
          fokusZiel.focus({ preventScroll: true });
        }
      }
      return;
    }

    const index = Math.max(0, Math.min(aufgaben.length - 1, laufend.aktuellerIndex));
    laufend.aktuellerIndex = index;
    const aufgabe = aufgaben[index];
    const istGeprueft =
      laufend.modus === "uebung" && Boolean(laufend.geprueft[aufgabe.id]);
    const markiertSet = new Set(laufend.markiert || []);
    const istMarkiert = markiertSet.has(aufgabe.id);

    // === Kopfzeile ===
    const kopf = document.createElement("header");
    kopf.className = "pruef-kopf";

    const kopfInfo = document.createElement("div");
    kopfInfo.className = "pruef-kopf-info";

    const aufgabenStand = document.createElement("h2");
    aufgabenStand.className = "pruef-kopf-titel";
    aufgabenStand.tabIndex = -1;
    aufgabenStand.textContent = `Aufgabe ${index + 1} von ${aufgaben.length}`;
    fokusZiel = aufgabenStand;

    const meta = document.createElement("p");
    meta.className = "text-gedaempft pruef-kopf-meta";
    meta.textContent = `${laufend.bereichTitel} · ${
      laufend.modus === "pruefung" ? "Prüfung" : "Übung"
    }`;

    kopfInfo.append(aufgabenStand, meta);

    const kopfRechts = document.createElement("div");
    kopfRechts.className = "pruef-kopf-rechts";

    if (laufend.modus === "pruefung") {
      timerElement = document.createElement("span");
      timerElement.className = "pruef-timer";
      timerElement.setAttribute("aria-label", "Verbleibende Zeit");
      kopfRechts.append(timerElement);
    } else {
      timerElement = null;
    }

    const abbrechenKnopf = document.createElement("button");
    abbrechenKnopf.type = "button";
    abbrechenKnopf.className = "knopf pruef-abbrechen";
    abbrechenKnopf.textContent = "Abbrechen";
    abbrechenKnopf.addEventListener("click", () =>
      abbrechenAnfragen(abbrechenKnopf)
    );
    kopfRechts.append(abbrechenKnopf);

    kopf.append(kopfInfo, kopfRechts);
    rahmen.append(kopf);

    // 5-Minuten-Warnbanner
    if (laufend.modus === "pruefung") {
      zeitWarnungBanner = document.createElement("p");
      zeitWarnungBanner.className = "meldung meldung-fehler pruef-zeitwarnung";
      zeitWarnungBanner.setAttribute("aria-live", "assertive");
      zeitWarnungBanner.textContent =
        "Achtung: Es bleiben weniger als 5 Minuten! Prüfe offene Aufgaben.";
      zeitWarnungBanner.hidden = true;
      rahmen.append(zeitWarnungBanner);
    } else {
      zeitWarnungBanner = null;
    }

    // === Übersichtsleiste mit Nummern-Kacheln ===
    const kachelNav = document.createElement("nav");
    kachelNav.className = "pruef-kacheln";
    kachelNav.setAttribute("aria-label", "Aufgabenübersicht");

    aufgaben.forEach((a, i) => {
      const kachel = document.createElement("button");
      kachel.type = "button";
      kachel.className = "pruef-kachel";

      const beantwortet = istAufgabeBeantwortet(a, laufend.antworten[a.id]);
      const mark = markiertSet.has(a.id);

      if (i === index) {
        kachel.classList.add("aktuell");
        kachel.setAttribute("aria-current", "step");
      }
      if (beantwortet) {
        kachel.classList.add("beantwortet");
      }
      if (mark) {
        kachel.classList.add("markiert");
      }

      kachel.textContent = mark ? `${i + 1}★` : String(i + 1);
      kachel.setAttribute(
        "aria-label",
        `Aufgabe ${i + 1}: ${beantwortet ? "beantwortet" : "unbeantwortet"}${
          mark ? ", markiert" : ""
        }`
      );
      kachel.addEventListener("click", () => {
        laufend.aktuellerIndex = i;
        speichereLaufendenStand(laufend);
        zeichne(true);
      });

      kachelNav.append(kachel);
    });
    // Bei vielen Aufgaben die Übersicht einklappbar machen, sonst muss man auf dem
    // Handy erst an bis zu 90 Kacheln vorbeiscrollen (Claude, v0.10)
    if (aufgaben.length > 20) {
      const klappe = document.createElement("details");
      klappe.className = "pruef-kacheln-klappe";
      klappe.open = uebersichtOffen;
      klappe.addEventListener("toggle", () => {
        uebersichtOffen = klappe.open;
      });
      const zusammenfassung = document.createElement("summary");
      const anzahlBeantwortet = aufgaben.filter((a) => istAufgabeBeantwortet(a, laufend.antworten[a.id])).length;
      zusammenfassung.textContent = `Aufgabenübersicht (${anzahlBeantwortet} von ${aufgaben.length} beantwortet)`;
      klappe.append(zusammenfassung, kachelNav);
      rahmen.append(klappe);
    } else {
      rahmen.append(kachelNav);
    }

    // === Aufgabenkarte ===
    const karte = document.createElement("section");
    karte.className = "karte";

    const kartenMeta = document.createElement("div");
    kartenMeta.className = "pruef-aufgabe-meta";

    const punkteInfo = document.createElement("span");
    punkteInfo.className = "abzeichen";
    const pkt = Number(aufgabe.punkte) || 1;
    punkteInfo.textContent = `${pkt} ${pkt === 1 ? "Punkt" : "Punkte"}`;

    const markierenKnopf = document.createElement("button");
    markierenKnopf.type = "button";
    markierenKnopf.className = istMarkiert
      ? "knopf pruef-markieren aktiv"
      : "knopf pruef-markieren";
    markierenKnopf.setAttribute("aria-pressed", String(istMarkiert));
    markierenKnopf.textContent = istMarkiert
      ? "★ Markiert"
      : "☆ Für später markieren";
    markierenKnopf.addEventListener("click", () => {
      const neu = new Set(laufend.markiert || []);
      if (neu.has(aufgabe.id)) {
        neu.delete(aufgabe.id);
      } else {
        neu.add(aufgabe.id);
      }
      laufend.markiert = Array.from(neu);
      speichereLaufendenStand(laufend);
      zeichne(false);
    });

    kartenMeta.append(punkteInfo, markierenKnopf);
    karte.append(kartenMeta);

    const aufgabeElement = erstelleAufgabe(
      aufgabe,
      {
        antwort: laufend.antworten[aufgabe.id],
        darstellung: laufend.darstellungen[aufgabe.id],
        gesperrt: istGeprueft && aufgabe.typ !== "offen",
        ausgewertet: istGeprueft,
        zeigeSelbstbewertung: istGeprueft && aufgabe.typ === "offen"
      },
      (neueAntwort) => {
        const vorher = laufend.antworten[aufgabe.id];
        laufend.antworten[aufgabe.id] = neueAntwort;
        speichereLaufendenStand(laufend);
        // Bei Text-/Zahleingabe Fokus im Feld behalten (nicht neu zeichnen).
        // Auch nach „Musterlösung zeigen“ bleibt das Textfeld editierbar (Claude, v0.10.1)
        const textGeaendert =
          aufgabe.typ === "offen" &&
          (!istGeprueft ||
            String((vorher && vorher.text) || "") !== String((neueAntwort && neueAntwort.text) || ""));
        const istTextfeld = aufgabe.typ === "zahl" || textGeaendert;
        if (!istTextfeld) {
          zeichne(false);
        } else {
          // Nur Kachel-Status für aktuelle Aufgabe aktualisieren
          const aktuelleKachel = kachelNav.children[index];
          if (aktuelleKachel) {
            aktuelleKachel.classList.toggle(
              "beantwortet",
              istAufgabeBeantwortet(aufgabe, neueAntwort)
            );
          }
        }
      }
    );
    karte.append(aufgabeElement);

    // Im Übungsmodus: Knopf zum sofortigen Prüfen
    if (laufend.modus === "uebung" && !istGeprueft) {
      const pruefenKnopf = document.createElement("button");
      pruefenKnopf.type = "button";
      pruefenKnopf.className = "knopf knopf-primaer knopf-voll pruef-pruefen-knopf";
      pruefenKnopf.textContent =
        aufgabe.typ === "offen" ? "Musterlösung zeigen" : "Antwort prüfen";
      pruefenKnopf.addEventListener("click", () => {
        if (aufgabe.typ === "offen") {
          const bisher = laufend.antworten[aufgabe.id];
          laufend.antworten[aufgabe.id] = {
            text: bisher && typeof bisher.text === "string" ? bisher.text : "",
            abgehakt:
              bisher && Array.isArray(bisher.abgehakt) ? bisher.abgehakt : []
          };
        }
        // Erster Fehlversuch: Tipp zeigen, noch einmal versuchen lassen (Claude, v0.13)
        if (aufgabe.typ !== "offen") {
          if (!laufend.tipps) laufend.tipps = {};
          let ergebnis = null;
          try { ergebnis = bewerteAufgabe(aufgabe, laufend.antworten[aufgabe.id]); } catch { ergebnis = null; }
          const vollRichtig = ergebnis && ergebnis.punkte >= ergebnis.max;
          if (!vollRichtig && !laufend.tipps[aufgabe.id]) {
            laufend.tipps[aufgabe.id] = true;
            speichereLaufendenStand(laufend);
            zeichne(false);
            const tippEl = ziel.querySelector(".pruef-tipp");
            if (tippEl) tippEl.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
          }
        }
        laufend.geprueft[aufgabe.id] = true;
        speichereLaufendenStand(laufend);
        zeichne(false);
      });
      if (laufend.tipps && laufend.tipps[aufgabe.id] && aufgabe.typ !== "offen") {
        const tippKasten = document.createElement("div");
        tippKasten.className = "lektion-tipp pruef-tipp";
        tippKasten.setAttribute("role", "status");
        const status = document.createElement("p");
        status.className = "lektion-tipp-status";
        status.textContent = "Noch nicht ganz richtig – versuch es noch einmal!";
        const tippText = document.createElement("p");
        tippText.className = "lektion-tipp-text";
        const label = document.createElement("strong");
        label.textContent = "Tipp: ";
        tippText.append(label, formatiereText(aufgabe.tipp || ALLGEMEINE_TIPPS[aufgabe.typ] || "Lies die Aufgabe noch einmal Wort für Wort."));
        tippKasten.append(status, tippText);
        karte.append(tippKasten);
        pruefenKnopf.textContent = "Nochmal prüfen";
      }
      karte.append(pruefenKnopf);
    }

    rahmen.append(karte);

    // === Navigation Zurück / Weiter / Abgeben ===
    const navZeile = document.createElement("div");
    navZeile.className = "knopf-gruppe pruef-nav-zeile";

    const zurueckKnopf = document.createElement("button");
    zurueckKnopf.type = "button";
    zurueckKnopf.className = "knopf";
    zurueckKnopf.textContent = "‹ Zurück";
    zurueckKnopf.disabled = index === 0;
    zurueckKnopf.addEventListener("click", () => {
      laufend.aktuellerIndex = Math.max(0, index - 1);
      speichereLaufendenStand(laufend);
      zeichne(true);
    });

    const istLetzte = index === aufgaben.length - 1;
    const weiterKnopf = document.createElement("button");
    weiterKnopf.type = "button";
    weiterKnopf.className = "knopf knopf-primaer";
    weiterKnopf.textContent = istLetzte ? "Abgeben" : "Weiter ›";
    weiterKnopf.addEventListener("click", () => {
      if (istLetzte) {
        abgebenAnfragen(weiterKnopf);
      } else {
        laufend.aktuellerIndex = index + 1;
        speichereLaufendenStand(laufend);
        zeichne(true);
      }
    });

    navZeile.append(zurueckKnopf, weiterKnopf);
    rahmen.append(navZeile);

    if (!istLetzte) {
      const direktAbgeben = document.createElement("button");
      direktAbgeben.type = "button";
      direktAbgeben.className = "knopf knopf-voll pruef-abgeben-sekundaer";
      direktAbgeben.textContent =
        laufend.modus === "pruefung"
          ? "Prüfung jetzt abgeben"
          : "Übung jetzt auswerten";
      direktAbgeben.addEventListener("click", () =>
        abgebenAnfragen(direktAbgeben)
      );
      rahmen.append(direktAbgeben);
    }

    ziel.replaceChildren(rahmen);
    aktualisiereTimerAnzeige();
    stelleFokusWiederHer(ziel, fokusMerk);

    if (nachObenScrollen) {
      window.scrollTo(0, 0);
      if (fokusZiel) {
        fokusZiel.focus({ preventScroll: true });
      }
    }
  };

  const aufraeumen = () => {
    beendet = true;
    stoppeTimer();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (aktiverDialog) {
      aktiverDialog.schliessen();
      aktiverDialog = null;
    }
  };

  zeichne(true);

  return {
    beenden: aufraeumen
  };
}
