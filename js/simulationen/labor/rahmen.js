// app/js/simulationen/labor/rahmen.js – gemeinsamer Rahmen für Schieberegler-Labore (Claude, v0.11)
import { el, text, pfeilMarker } from "../animation/rahmen.js";
import { formatiereText } from "../../text.js";

let laufendeNummer = 0;

function formatiere(wert, dezimal) {
  return Number(wert).toLocaleString("de-DE", { minimumFractionDigits: dezimal, maximumFractionDigits: dezimal });
}

/**
 * def: titel, einleitung, viewBox, regler[{key,label,min,max,schritt,wert,einheit,dezimal,typ:"schalter"}],
 *      auftraege[{text, pruefe(werte, ergebnis)}], hinweisUnten,
 *      aufbau(svg, hilfe) -> { zeichne(werte) -> {messwerte:[{label,wert,status}], meldung}, animiere?(dt, werte) }
 */
export function erstelleLabor(container, def) {
  laufendeNummer += 1;
  const nr = laufendeNummer;
  const reduziert = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const karte = document.createElement("section");
  karte.className = "karte labor-karte";
  karte.setAttribute("aria-label", `Labor: ${def.titel}`);

  const kopf = document.createElement("h3");
  kopf.className = "anim-titel";
  kopf.textContent = def.titel;
  karte.append(kopf);

  if (def.einleitung) {
    const p = document.createElement("p");
    p.className = "labor-einleitung";
    p.textContent = def.einleitung;
    karte.append(p);
  }

  const buehne = document.createElement("div");
  buehne.className = "anim-buehne";
  const svg = el("svg", { viewBox: def.viewBox, role: "img", "aria-label": def.titel, class: "anim-svg" });
  buehne.append(svg);
  karte.append(buehne);

  const messListe = document.createElement("dl");
  messListe.className = "labor-werte";

  const meldung = document.createElement("p");
  meldung.className = "labor-meldung";
  meldung.setAttribute("aria-live", "polite");

  // Regler
  const werte = {};
  const reglerBox = document.createElement("div");
  reglerBox.className = "labor-regler";
  const anzeigen = {};
  for (const r of def.regler) {
    werte[r.key] = r.typ === "schalter" ? Boolean(r.wert) : r.wert;
    const zeile = document.createElement("div");
    zeile.className = r.typ === "schalter" ? "labor-zeile labor-zeile-schalter" : "labor-zeile";
    const id = `labor-${nr}-${r.key}`;
    const label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = r.label;
    const eingabe = document.createElement("input");
    eingabe.id = id;
    if (r.typ === "schalter") {
      eingabe.type = "checkbox";
      eingabe.checked = werte[r.key];
      eingabe.className = "labor-schalter";
      eingabe.addEventListener("change", () => { werte[r.key] = eingabe.checked; aktualisiere(); });
      zeile.append(eingabe, label);
    } else {
      eingabe.type = "range";
      eingabe.min = r.min;
      eingabe.max = r.max;
      eingabe.step = r.schritt;
      eingabe.value = r.wert;
      eingabe.className = "labor-schieber";
      const ausgabe = document.createElement("output");
      ausgabe.className = "labor-ausgabe";
      ausgabe.htmlFor = id;
      anzeigen[r.key] = () => {
        const text = `${formatiere(werte[r.key], r.dezimal || 0)}${r.einheit ? ` ${r.einheit}` : ""}`;
        ausgabe.textContent = text;
        eingabe.setAttribute("aria-valuetext", text);
      };
      eingabe.addEventListener("input", () => { werte[r.key] = Number(eingabe.value); aktualisiere(); });
      const kopfzeile = document.createElement("div");
      kopfzeile.className = "labor-zeile-kopf";
      kopfzeile.append(label, ausgabe);
      zeile.append(kopfzeile, eingabe);
    }
    reglerBox.append(zeile);
  }
  karte.append(reglerBox, messListe, meldung);

  // Aufträge
  const auftragsStatus = [];
  if (Array.isArray(def.auftraege) && def.auftraege.length) {
    const box = document.createElement("div");
    box.className = "labor-auftraege";
    const h = document.createElement("h4");
    h.textContent = "Deine Aufträge";
    const liste = document.createElement("ol");
    def.auftraege.forEach((a) => {
      const li = document.createElement("li");
      const haken = document.createElement("span");
      haken.className = "labor-haken";
      haken.setAttribute("aria-hidden", "true");
      haken.textContent = "○";
      const txt = document.createElement("span");
      txt.textContent = a.text;
      const sr = document.createElement("span");
      sr.className = "versteckt";
      li.append(haken, txt, sr);
      liste.append(li);
      auftragsStatus.push({ li, haken, sr, erledigt: false, pruefe: a.pruefe });
    });
    box.append(h, liste);
    karte.append(box);
  }

  if (def.hinweisUnten) {
    const p = document.createElement("p");
    p.className = "labor-fussnote";
    p.append(formatiereText(def.hinweisUnten));
    karte.append(p);
  }

  container.append(karte);

  const hilfe = { el, text, pfeilMarker: (f, id) => pfeilMarker(svg, f, `${id}-l${nr}`) };
  const szene = def.aufbau(svg, hilfe);

  function aktualisiere() {
    for (const k of Object.keys(anzeigen)) anzeigen[k]();
    const ergebnis = szene.zeichne(werte) || {};
    messListe.replaceChildren();
    for (const m of ergebnis.messwerte || []) {
      const dt = document.createElement("dt");
      dt.textContent = m.label;
      const dd = document.createElement("dd");
      dd.textContent = m.wert;
      if (m.status) dd.className = `labor-status-${m.status}`;
      messListe.append(dt, dd);
    }
    meldung.textContent = ergebnis.meldung || "";
    meldung.className = `labor-meldung${ergebnis.meldungStatus ? ` labor-status-${ergebnis.meldungStatus}` : ""}`;
    for (const a of auftragsStatus) {
      let ok = false;
      try { ok = Boolean(a.pruefe(werte, ergebnis)); } catch { ok = false; }
      if (ok && !a.erledigt) {
        a.erledigt = true;
        a.li.classList.add("erledigt");
        a.haken.textContent = "✓";
        a.sr.textContent = " – erledigt";
      }
    }
  }
  aktualisiere();

  // Optionale Bewegung
  let rafId = null;
  let letzte = null;
  let beendet = false;
  function schleife(zeit) {
    if (beendet) return;
    if (!karte.isConnected) { beenden(); return; }
    if (letzte !== null && !document.hidden) {
      const dt = Math.min(0.1, (zeit - letzte) / 1000) * (reduziert ? 0.3 : 1);
      szene.animiere(dt, werte);
    }
    letzte = zeit;
    rafId = requestAnimationFrame(schleife);
  }
  if (typeof szene.animiere === "function") rafId = requestAnimationFrame(schleife);

  function beenden() {
    beendet = true;
    if (rafId) cancelAnimationFrame(rafId);
  }
  return { beenden };
}
