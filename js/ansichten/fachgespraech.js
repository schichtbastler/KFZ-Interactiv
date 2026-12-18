// app/js/ansichten/fachgespraech.js
// „Fachgespräch üben“: Prüferfragen zu Werkstattaufträgen mit Musterantwort
// und Selbstbewertung per Checkliste (Claude, v0.14).
import { ladeJSON, zeigeLadefehler } from "../daten.js";
import { formatiereText } from "../text.js";
import { protokolliere } from "../lernpfad.js";
import { oeffneBestaetigungsDialog } from "../pruefung/helfer.js";

const ERGEBNIS_SCHLUESSEL = "kfz-interactiv-fachgespraech";
const ERLAUBTE_DATEI = /^[A-Za-z0-9_-]+\.json$/;

const ART_TEXT = {
  vorgehen: "Vorgehen",
  begruenden: "Begründen",
  sicherheit: "Sicherheit & Umwelt",
  messwert: "Messwert bewerten",
  kunde: "Kundengespräch",
  wissen: "Funktion erklären"
};

/** Liest die gespeicherten Bestwerte { [id]: { beste, datum } }. */
export function ladeFachgespraechErgebnisse() {
  try {
    const d = JSON.parse(localStorage.getItem(ERGEBNIS_SCHLUESSEL) || "{}");
    return d && typeof d === "object" && !Array.isArray(d) ? d : {};
  } catch {
    return {};
  }
}

function speichereErgebnis(id, prozent) {
  const alle = ladeFachgespraechErgebnisse();
  const alt = alle[id];
  const beste = Math.max(prozent, alt && Number.isFinite(alt.beste) ? alt.beste : 0);
  alle[id] = { beste, letztes: prozent, datum: new Date().toISOString() };
  try {
    localStorage.setItem(ERGEBNIS_SCHLUESSEL, JSON.stringify(alle));
  } catch {
    /* privater Modus – Ergebnis nur für diese Sitzung */
  }
}

/** Kleinschreibung ohne Sonderzeichen-Unterschiede für die Stichwort-Erkennung. */
function normalisiere(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/[\u2212\u2013\u2014\u2010]/g, "-")
    .replace(/(\p{L})-(?=\p{L})/gu, "$1") // „Spannungs-Fall“ → „spannungsfall“
    .replace(/[\u201e\u201c\u201a\u2018\u2019"'\u00ab\u00bb()[\]{}!?;:\u2026]/g, " ")
    .replace(/[.,](?!\d)/g, " ") // Satzzeichen weg, Dezimalkomma (0,5) bleibt
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Kurze Wörter und Zahlen („0“, „15“, „co“) nur als ganzes Wort erkennen,
 * längere Wortteile („prüf“) auch innerhalb eines Wortes.
 */
function passt(text, wort) {
  if (!wort) return false;
  if (wort.length > 3 && !/^[\d.,+%-]+$/.test(wort)) return text.includes(wort);
  const maskiert = wort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9äöüß₀-₉])${maskiert}(?=$|[^a-z0-9äöüß₀-₉])`).test(text);
}

/** Erkennt, welche Stichworte in einer getippten Antwort vorkommen. */
export function erkenneStichworte(antwort, stichworte) {
  const t = normalisiere(antwort);
  const treffer = [];
  if (!t.trim()) return treffer;
  stichworte.forEach((s, i) => {
    const woerter = Array.isArray(s && s.woerter) ? s.woerter : [];
    if (woerter.some((w) => passt(t, normalisiere(w).trim()))) {
      treffer.push(i);
    }
  });
  return treffer;
}

async function ladeSzenarien() {
  const index = await ladeJSON("fachgespraech/index.json");
  const teile = (Array.isArray(index.teile) ? index.teile : []).filter((t) => ERLAUBTE_DATEI.test(String(t)));
  const daten = await Promise.all(teile.map((t) => ladeJSON(`fachgespraech/${t}`)));
  return daten
    .flatMap((d) => (Array.isArray(d.szenarien) ? d.szenarien : []))
    .filter((s) => s && typeof s.id === "string" && Array.isArray(s.fragen) && s.fragen.length > 0);
}

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

/**
 * Einstieg für die Route #/fachgespraech und #/fachgespraech/<id>.
 * @param {HTMLElement} ziel
 * @param {{ szenario?: string }} [parameter]
 */
export async function render(ziel, parameter = {}) {
  let szenarien;
  try {
    szenarien = await ladeSzenarien();
  } catch (fehler) {
    ziel.replaceChildren();
    zeigeLadefehler(
      ziel,
      fehler instanceof Error ? fehler.message : "Das Fachgespräch konnte nicht geladen werden.",
      () => render(ziel, parameter)
    );
    return;
  }

  if (parameter.szenario) {
    const s = szenarien.find((x) => x.id === parameter.szenario);
    if (s) {
      renderSzenario(ziel, s);
      return;
    }
  }
  renderUebersicht(ziel, szenarien);
}

function renderUebersicht(ziel, szenarien) {
  const box = el("div", "fg-uebersicht");
  const zurueck = el("a", "fg-zurueck", "‹ Zur Prüfung");
  zurueck.href = "#/pruefung";
  box.append(zurueck, el("h2", "", "Fachgespräch üben"));

  const einleitung = el("p", "text-gedaempft");
  einleitung.textContent =
    "Der Prüfer stellt dir Fragen zu deinem Auftrag. Antworte laut oder tippe Stichpunkte – danach siehst du eine Musterantwort und hakst ab, was du genannt hast.";
  box.append(einleitung);

  const regeln = el("details", "karte fg-regeln");
  const sum = el("summary", "", "So antwortest du gut");
  const liste = el("ul", "fg-regel-liste");
  for (const r of [
    "Sag zuerst, was du machst – dann warum.",
    "Messwerte immer mit Einheit nennen und mit dem Sollwert nach Herstellervorgabe vergleichen.",
    "Sicherheit und Umwelt von selbst ansprechen.",
    "Zeig am Auto oder im Schaltplan, wovon du sprichst.",
    "Weißt du einen Wert nicht: ehrlich sagen und auf die Herstellerunterlagen verweisen."
  ]) {
    liste.append(el("li", "", r));
  }
  regeln.append(sum, liste);
  box.append(regeln);

  const ergebnisse = ladeFachgespraechErgebnisse();
  const gruppen = [
    ["Teil 1 – Serviceauftrag", szenarien.filter((s) => s.teil === "Teil 1")],
    ["Teil 2 – Kundenauftrag", szenarien.filter((s) => s.teil === "Teil 2")],
    ["Weitere", szenarien.filter((s) => s.teil !== "Teil 1" && s.teil !== "Teil 2")]
  ];
  for (const [titel, eintraege] of gruppen) {
    if (eintraege.length === 0) continue;
    const abschnitt = el("section", "fg-gruppe");
    abschnitt.append(el("h3", "fg-gruppe-titel", titel));
    const ul = el("ul", "fg-liste");
    for (const s of eintraege) {
      const li = el("li");
      const a = el("a", "karte fg-eintrag");
      a.href = `#/fachgespraech/${s.id}`;
      const kopf = el("span", "fg-eintrag-titel");
      kopf.append(formatiereText(s.titel || s.id));
      const meta = el("span", "fg-eintrag-meta text-gedaempft", `${s.lernfeld || ""} · ${s.fragen.length} Fragen`);
      a.append(kopf, meta);
      const e = ergebnisse[s.id];
      if (e && Number.isFinite(e.beste)) {
        const marke = el("span", `fg-marke${e.beste >= 75 ? " fg-marke-gut" : ""}`, `Bestes Ergebnis: ${e.beste} %`);
        a.append(marke);
      }
      li.append(a);
      ul.append(li);
    }
    abschnitt.append(ul);
    box.append(abschnitt);
  }
  if (szenarien.length === 0) {
    box.append(el("p", "text-gedaempft", "Die Fachgespräche werden gerade erstellt."));
  }
  ziel.replaceChildren(box);
}

function renderSzenario(ziel, s) {
  const zustand = {
    index: 0,
    phase: "frage", // frage | auswertung | ende
    text: "",
    abgehakt: new Set(),
    punkte: [] // je Frage: Anteil 0..1
  };

  const zeichne = (fokus = true) => {
    const box = el("div", "fg-szenario");
    const zurueck = el("a", "fg-zurueck", "‹ Alle Fachgespräche");
    zurueck.href = "#/fachgespraech";
    zurueck.addEventListener("click", (ereignis) => {
      const laeuft =
        zustand.phase !== "ende" &&
        (zustand.index > 0 || zustand.phase === "auswertung" || zustand.text.trim() !== "");
      if (!laeuft) return;
      ereignis.preventDefault();
      oeffneBestaetigungsDialog(ziel, {
        titel: "Fachgespräch verlassen?",
        text: "Möchtest du das Gespräch abbrechen? Dein Fortschritt in dieser Runde geht verloren.",
        bestaetigenText: "Verlassen",
        abbrechenText: "Weiterüben",
        gefahr: true,
        rueckkehrElement: zurueck,
        onBestaetigen: () => {
          window.location.hash = "#/fachgespraech";
        }
      });
    });
    const titel = el("h2", "fg-titel");
    titel.append(formatiereText(s.titel || s.id));
    box.append(zurueck, titel);

    const auftrag = el("section", "karte fg-auftrag");
    auftrag.append(el("p", "fg-auftrag-titel", `Werkstattauftrag · ${s.teil || ""} · ${s.lernfeld || ""}`));
    const at = el("p", "fg-auftrag-text");
    at.append(formatiereText(s.auftrag || ""));
    auftrag.append(at);
    box.append(auftrag);

    if (zustand.phase === "ende") {
      box.append(erstelleEnde());
      ziel.replaceChildren(box);
      return;
    }

    const frage = s.fragen[zustand.index];
    const stichworte = Array.isArray(frage.stichworte) ? frage.stichworte : [];

    const fortschritt = el("p", "fg-fortschritt text-gedaempft", `Frage ${zustand.index + 1} von ${s.fragen.length}`);
    const balken = el("div", "fg-balken");
    balken.setAttribute("aria-hidden", "true");
    const fuellung = el("div", "fg-balken-fuellung");
    fuellung.style.width = `${(zustand.index / s.fragen.length) * 100}%`;
    balken.append(fuellung);

    const karte = el("section", "karte fg-frage");
    if (ART_TEXT[frage.art]) karte.append(el("p", `fg-art fg-art-${frage.art}`, ART_TEXT[frage.art]));
    const prueferZeile = el("p", "fg-pruefer");
    prueferZeile.append(el("span", "fg-pruefer-label", "Prüfer: "));
    const ft = el("span", "fg-frage-text");
    ft.append(formatiereText(frage.frage || ""));
    prueferZeile.append(ft);
    prueferZeile.tabIndex = -1;
    karte.append(prueferZeile);

    const feldId = `fg-notiz-${zustand.index}`;
    const label = el("label", "formular-label", "Antworte laut oder tippe Stichpunkte (freiwillig):");
    label.htmlFor = feldId;
    const textarea = el("textarea", "formular-eingabe pruef-textarea");
    textarea.id = feldId;
    textarea.rows = 3;
    textarea.value = zustand.text;
    textarea.placeholder = "z. B. Schaltplan, Spannung messen …";
    textarea.addEventListener("input", () => {
      zustand.text = textarea.value;
    });
    karte.append(label, textarea);

    if (zustand.phase === "frage") {
      const zeigen = el("button", "knopf knopf-primaer fg-knopf", "Antwort zeigen");
      zeigen.type = "button";
      zeigen.addEventListener("click", () => {
        zustand.abgehakt = new Set(erkenneStichworte(zustand.text, stichworte));
        zustand.phase = "auswertung";
        zeichne(false);
        const k = ziel.querySelector(".pruef-muster-kasten");
        if (k) k.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
      karte.append(zeigen);
    } else {
      textarea.readOnly = true;
      karte.append(erstelleAuswertung(frage, stichworte));
    }

    box.append(fortschritt, balken, karte);
    ziel.replaceChildren(box);
    if (fokus) prueferZeile.focus({ preventScroll: true });
  };

  const erstelleAuswertung = (frage, stichworte) => {
    const kasten = el("div", "pruef-muster-kasten fg-auswertung");
    if (stichworte.length > 0) {
      kasten.append(el("p", "pruef-muster-titel", "Das will der Prüfer hören – hake ab, was du gesagt hast:"));
      const liste = el("div", "pruef-stichworte");
      const info = el("p", "werk-gespraech-punkte");
      info.setAttribute("aria-live", "polite");
      const aktualisiere = () => {
        info.textContent = `Du hast ${zustand.abgehakt.size} von ${stichworte.length} Punkten genannt.`;
      };
      stichworte.forEach((w, i) => {
        const zeile = el("label", "pruef-stichwort-zeile");
        const cb = el("input", "pruef-checkbox");
        cb.type = "checkbox";
        cb.checked = zustand.abgehakt.has(i);
        cb.addEventListener("change", () => {
          if (cb.checked) zustand.abgehakt.add(i);
          else zustand.abgehakt.delete(i);
          aktualisiere();
        });
        const t = el("span");
        t.append(formatiereText(typeof w === "string" ? w : w.text || ""));
        zeile.append(cb, t);
        liste.append(zeile);
      });
      aktualisiere();
      kasten.append(liste, info);
      if (zustand.text.trim() && zustand.abgehakt.size > 0) {
        kasten.append(el("p", "fg-hinweis text-gedaempft", "Punkte aus deinen Stichpunkten sind schon abgehakt – prüf das kurz."));
      }
    }

    kasten.append(el("p", "pruef-muster-titel", "Musterantwort"));
    const m = el("p", "pruef-muster-text");
    m.append(formatiereText(frage.musterantwort || ""));
    kasten.append(m);

    if (frage.nachfrage && String(frage.nachfrage).trim()) {
      const n = el("p", "fg-nachfrage");
      n.append(el("strong", "", "Mögliche Nachfrage: "));
      n.append(formatiereText(frage.nachfrage));
      kasten.append(n);
    }

    const letzte = zustand.index >= s.fragen.length - 1;
    const weiter = el("button", "knopf knopf-primaer fg-knopf", letzte ? "Gespräch beenden" : "Nächste Frage");
    weiter.type = "button";
    weiter.addEventListener("click", () => {
      zustand.punkte[zustand.index] = stichworte.length ? zustand.abgehakt.size / stichworte.length : 1;
      zustand.text = "";
      zustand.abgehakt = new Set();
      if (letzte) {
        zustand.phase = "ende";
        const prozent = Math.round((zustand.punkte.reduce((a, b) => a + b, 0) / s.fragen.length) * 100);
        zustand.prozent = prozent;
        speichereErgebnis(s.id, prozent);
        protokolliere("fachgespraech", s.id);
      } else {
        zustand.index += 1;
        zustand.phase = "frage";
      }
      zeichne(true);
      window.scrollTo({ top: 0 });
    });
    kasten.append(weiter);
    return kasten;
  };

  const erstelleEnde = () => {
    const karte = el("section", "karte fg-ende");
    const p = zustand.prozent ?? 0;
    const titel = el("h3", "", p >= 75 ? "Stark – so überzeugst du im Fachgespräch!" : p >= 50 ? "Gut gemacht – da geht noch was." : "Weiter üben – das wird!");
    titel.tabIndex = -1;
    karte.append(titel, el("p", "fg-ergebnis", `Du hast ${p} % der wichtigen Punkte genannt.`));
    if (s.merksatz) {
      const m = el("p", "fg-merksatz");
      m.append(formatiereText(s.merksatz));
      karte.append(m);
    }
    const knoepfe = el("div", "knopf-gruppe");
    const nochmal = el("button", "knopf", "Nochmal üben");
    nochmal.type = "button";
    nochmal.addEventListener("click", () => {
      zustand.index = 0;
      zustand.phase = "frage";
      zustand.punkte = [];
      zeichne(true);
    });
    const liste = el("a", "knopf knopf-primaer", "Anderes Fachgespräch");
    liste.href = "#/fachgespraech";
    knoepfe.append(nochmal, liste);
    karte.append(knoepfe);
    setTimeout(() => titel.focus({ preventScroll: true }), 0);
    return karte;
  };

  zeichne(false);
}
