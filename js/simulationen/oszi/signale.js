// app/js/simulationen/oszi/signale.js – Signalgeneratoren für das virtuelle Oszilloskop (Claude, v0.11)
// Jede Funktion liefert den Messwert zur Zeit t (in ms). "live" verschiebt das Signal für den Lauf-Effekt.

const TAU = Math.PI * 2;

// reproduzierbares Rauschen
function rauschen(t, staerke) {
  const x = Math.sin(t * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x) - 0.5) * 2 * staerke;
}

// Bitmuster für CAN: Rahmen mit Pausen, Bitzeit 2 µs (500 kbit/s)
function canBit(tMs, saat) {
  const bitNr = Math.floor((tMs * 1000) / 2);
  const rahmenLaenge = 60;
  const pause = 14;
  const imRahmen = ((bitNr % (rahmenLaenge + pause)) + (rahmenLaenge + pause)) % (rahmenLaenge + pause);
  if (imRahmen >= rahmenLaenge) return 0; // rezessiv (Pause)
  const x = Math.sin((bitNr + saat * 131) * 78.233) * 43758.5453;
  return x - Math.floor(x) > 0.55 ? 1 : 0; // 1 = dominant
}
// weiche Flanken für CAN
function canPegel(tMs, saat) {
  return canBit(tMs, saat);
}

function induktiv(t, frequenzHz, amplitude) {
  return amplitude * Math.sin(TAU * frequenzHz * (t / 1000));
}

function lambdaSprung(t, frequenzHz, steil, mitte, hub) {
  const s = Math.sin(TAU * frequenzHz * (t / 1000));
  return mitte + (hub * Math.tanh(steil * s)) / Math.tanh(steil);
}

// gleichgerichteter Drehstrom (B6-Brücke). ohneDiode: positive Diode Phase A fehlt
function drehstrom(t, frequenzHz, ohneDiode) {
  const w = TAU * frequenzHz * (t / 1000);
  const a = Math.sin(w), b = Math.sin(w - TAU / 3), c = Math.sin(w + TAU / 3);
  const oben = ohneDiode ? Math.max(b, c) : Math.max(a, b, c);
  const unten = Math.min(a, b, c);
  return oben - unten; // ca. 1,5 … 1,73 im Normalfall
}

/**
 * Signaldefinitionen. kanaele: [{ name, farbe, einheit, f(t, saat) }]
 * start: sinnvolle Grundeinstellung (zeit in ms/Div, skala in Einheit/Div, null in Div von unten, kopplung)
 */
export const SIGNALE = {
  "rdz-passiv-ok": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => induktiv(t, 96, 1.6) + rauschen(t, 0.02) }],
    start: { zeit: 5, skala: 0.5, null: 4, kopplung: "DC" }
  },
  "rdz-passiv-luftspalt": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => induktiv(t, 96, 0.16) + rauschen(t, 0.012) }],
    start: { zeit: 5, skala: 0.5, null: 4, kopplung: "DC" }
  },
  "rdz-passiv-impulsrad": {
    kanaele: [{
      name: "A", einheit: "V",
      f: (t) => {
        // 48 Zähne, 0,5 s pro Umdrehung; Zahn Nr. 20 beschädigt
        const phase = ((t / 500) % 1 + 1) % 1;
        const zahn = Math.floor(phase * 48);
        const amp = zahn === 20 ? 0.25 : 1.6;
        return amp * Math.sin(TAU * phase * 48) + rauschen(t, 0.02);
      }
    }],
    start: { zeit: 50, skala: 0.5, null: 4, kopplung: "DC" }
  },
  "rdz-aktiv-ok": {
    kanaele: [{ name: "A", einheit: "mA", f: (t) => (Math.sin(TAU * 40 * (t / 1000)) >= 0 ? 14 : 7) + rauschen(t, 0.15) }],
    start: { zeit: 10, skala: 2, null: 1, kopplung: "DC" }
  },
  "rdz-aktiv-unterbrechung": {
    kanaele: [{ name: "A", einheit: "mA", f: (t) => rauschen(t, 0.05) }],
    start: { zeit: 10, skala: 2, null: 1, kopplung: "DC" }
  },
  "kw-geber-ok": {
    kanaele: [{
      name: "A", einheit: "V",
      f: (t) => {
        // 60-2-Geberrad, Leerlauf 800 1/min → 75 ms pro Umdrehung
        const phase = ((t / 75) % 1 + 1) % 1;
        const pos = phase * 60;
        if (pos >= 58) {
          const u = (pos - 58) / 2;
          return -4.2 * Math.sin(TAU * u) + rauschen(t, 0.03);
        }
        return 3 * Math.sin(TAU * pos) + rauschen(t, 0.03);
      }
    }],
    start: { zeit: 10, skala: 2, null: 4, kopplung: "DC" }
  },
  "lambda-ok": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => lambdaSprung(t, 1.4, 5, 0.5, 0.4) + rauschen(t, 0.01) }],
    start: { zeit: 500, skala: 0.2, null: 1, kopplung: "DC" }
  },
  "lambda-traege": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => lambdaSprung(t, 0.35, 0.8, 0.48, 0.24) + rauschen(t, 0.01) }],
    start: { zeit: 500, skala: 0.2, null: 1, kopplung: "DC" }
  },
  "lambda-mager": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => 0.1 + 0.02 * Math.sin(TAU * 0.7 * (t / 1000)) + rauschen(t, 0.01) }],
    start: { zeit: 500, skala: 0.2, null: 1, kopplung: "DC" }
  },
  "lambda-fett": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => 0.85 + 0.02 * Math.sin(TAU * 0.6 * (t / 1000)) + rauschen(t, 0.01) }],
    start: { zeit: 500, skala: 0.2, null: 1, kopplung: "DC" }
  },
  "can-ok": {
    kanaele: [
      { name: "A (CAN-H)", einheit: "V", f: (t, s) => 2.5 + canPegel(t, s) + rauschen(t, 0.03) },
      { name: "B (CAN-L)", einheit: "V", f: (t, s) => 2.5 - canPegel(t, s) + rauschen(t * 1.3, 0.03) }
    ],
    start: { zeit: 0.02, skala: 1, null: 1, kopplung: "DC" }
  },
  "can-h-masse": {
    kanaele: [
      { name: "A (CAN-H)", einheit: "V", f: (t) => 0.02 + rauschen(t, 0.02) },
      { name: "B (CAN-L)", einheit: "V", f: (t, s) => 2.5 - canPegel(t, s) + rauschen(t * 1.3, 0.05) }
    ],
    start: { zeit: 0.02, skala: 1, null: 1, kopplung: "DC" }
  },
  "can-h-l-kurzschluss": {
    kanaele: [
      { name: "A (CAN-H)", einheit: "V", f: (t) => 2.5 + rauschen(t, 0.03) },
      { name: "B (CAN-L)", einheit: "V", f: (t) => 2.48 + rauschen(t * 1.3, 0.03) }
    ],
    start: { zeit: 0.02, skala: 1, null: 1, kopplung: "DC" }
  },
  "can-l-plus": {
    kanaele: [
      { name: "A (CAN-H)", einheit: "V", f: (t, s) => 2.5 + canPegel(t, s) + rauschen(t, 0.05) },
      { name: "B (CAN-L)", einheit: "V", f: (t) => 12.2 + rauschen(t * 1.3, 0.05) }
    ],
    start: { zeit: 0.02, skala: 2, null: 1, kopplung: "DC" }
  },
  "generator-ok": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => 14.2 + 0.45 * (drehstrom(t, 420, false) - 1.65) + rauschen(t, 0.005) }],
    start: { zeit: 1, skala: 0.2, null: 4, kopplung: "AC" }
  },
  "generator-diode": {
    kanaele: [{ name: "A", einheit: "V", f: (t) => 14.0 + 0.45 * (drehstrom(t, 420, true) - 1.65) + rauschen(t, 0.005) }],
    start: { zeit: 1, skala: 0.2, null: 4, kopplung: "AC" }
  }
};

export const FARBEN = ["#ffeb3b", "#4dd0e1"];
export const ZEITSTUFEN = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];
export const SKALENSTUFEN = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
