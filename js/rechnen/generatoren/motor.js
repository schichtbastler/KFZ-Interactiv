import {
  zufallsZahl,
  waehle,
  runde,
  mitEinheit,
  normalisiereStufe
} from "../zufall.js";

const KW_PRO_PS = 0.7355;

/**
 * 13. Hubraum (V_h = π · d² / 4 · s, V_H = V_h · z)
 */
export function erzeugeHubraum(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const dCm = zufallsZahl(7.4, 8.8, 0.2);
    const sCm = zufallsZahl(7.6, 9.4, 0.2);
    const vh = ((Math.PI * dCm * dCm) / 4) * sCm;

    return {
      text: `Ein Motorzylinder hat die Bohrung d = ${mitEinheit(dCm, 1, "cm")} und den Kolbenhub s = ${mitEinheit(sCm, 1, "cm")}. Berechne den Einzelhubraum V_h in cm³.`,
      gegeben: [
        { zeichen: "d", wert: dCm, einheit: "cm" },
        { zeichen: "s", wert: sCm, einheit: "cm" }
      ],
      gesucht: { zeichen: "V_h", einheit: "cm³", name: "Einzelhubraum" },
      loesung: vh,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **V_h = (π · d² / 4) · s**",
        `Einsetzen: V_h = (π · (${mitEinheit(dCm, 1, "cm")})² / 4) · ${mitEinheit(sCm, 1, "cm")}`,
        `Ergebnis: **V_h = ${mitEinheit(vh, 1, "cm³")}**`
      ],
      typischeFehler: [
        {
          wert: Math.PI * dCm * dCm * sCm,
          hinweis: "Du hast vergessen, durch 4 zu teilen: Die Kreisfläche ist A = π · d² / 4."
        }
      ],
      merke: "Der Hubraum entspricht dem Volumen, das der Kolben zwischen unterem Totpunkt (UT) und oberem Totpunkt (OT) verdrängt."
    };
  }

  if (s === 2) {
    const dMm = zufallsZahl(74, 88, 2);
    const sMm = zufallsZahl(76, 96, 2);
    const z = waehle([3, 4, 6]);
    const vhMm3 = ((Math.PI * dMm * dMm) / 4) * sMm;
    const vhCm3 = vhMm3 / 1000;
    const vGesCm3 = vhCm3 * z;
    const vGesL = vGesCm3 / 1000;

    return {
      text: `Ein ${z}-Zylinder-Motor hat die Bohrung d = ${mitEinheit(dMm, 0, "mm")} und den Hub s = ${mitEinheit(sMm, 0, "mm")}. Berechne den Gesamthubraum V_H in Litern.`,
      gegeben: [
        { zeichen: "d", wert: dMm, einheit: "mm" },
        { zeichen: "s", wert: sMm, einheit: "mm" },
        { zeichen: "z", wert: z, einheit: "" }
      ],
      gesucht: { zeichen: "V_H", einheit: "l", name: "Gesamthubraum" },
      loesung: vGesL,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        `1. Einheiten in cm umrechnen: d = ${mitEinheit(dMm / 10, 1, "cm")}, s = ${mitEinheit(sMm / 10, 1, "cm")}`,
        `2. Einzelhubraum: **V_h = (π · d² / 4) · s** = **${mitEinheit(vhCm3, 1, "cm³")}**`,
        `3. Gesamthubraum: **V_H = V_h · z** = ${mitEinheit(vhCm3, 1, "cm³")} · ${z} = **${mitEinheit(vGesCm3, 0, "cm³")}**`,
        `4. In Liter umrechnen (÷ 1000): **V_H = ${mitEinheit(vGesL, 2, "l")}**`
      ],
      typischeFehler: [
        {
          wert: vGesCm3,
          hinweis: "Das Ergebnis ist in Litern gesucht (1 l = 1000 cm³)."
        },
        {
          wert: vhCm3 / 1000,
          hinweis: "Die Zylinderzahl z nicht vergessen: V_H = V_h · z!"
        }
      ],
      merke: "Rechnet man Bohrung und Hub direkt in cm um, erhält man das Ergebnis sofort in cm³ (÷ 1000 = Liter)."
    };
  }

  // Stufe 3: Kolbenhub s aus Gesamthubraum V_H, Zylinderzahl z und Bohrung d
  const z = waehle([3, 4, 6]);
  const dMm = zufallsZahl(76, 86, 2);
  const sZielMm = zufallsZahl(78, 94, 2);
  const vGesCm3 = runde((((Math.PI * dMm * dMm) / 4) * sZielMm * z) / 1000, 0);
  const vhCm3 = vGesCm3 / z;
  const dCm = dMm / 10;
  const flaecheCm2 = (Math.PI * dCm * dCm) / 4;
  const sCm = vhCm3 / flaecheCm2;
  const sMm = sCm * 10;

  return {
    text: `Ein ${z}-Zylinder-Motor hat einen Gesamthubraum von V_H = ${mitEinheit(vGesCm3, 0, "cm³")} und eine Bohrung von d = ${mitEinheit(dMm, 0, "mm")}. Berechne den Kolbenhub s in mm.`,
    gegeben: [
      { zeichen: "V_H", wert: vGesCm3, einheit: "cm³" },
      { zeichen: "z", wert: z, einheit: "" },
      { zeichen: "d", wert: dMm, einheit: "mm" }
    ],
    gesucht: { zeichen: "s", einheit: "mm", name: "Kolbenhub" },
    loesung: sMm,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `1. Einzelhubraum: **V_h = V_H / z** = ${mitEinheit(vGesCm3, 0, "cm³")} / ${z} = **${mitEinheit(vhCm3, 1, "cm³")}**`,
      `2. Kolbenfläche (mit d = ${mitEinheit(dCm, 1, "cm")}): **A = π · d² / 4** = **${mitEinheit(flaecheCm2, 2, "cm²")}**`,
      `3. Hub berechnen: **s = V_h / A** = ${mitEinheit(vhCm3, 1, "cm³")} / ${mitEinheit(flaecheCm2, 2, "cm²")} = ${mitEinheit(sCm, 2, "cm")}`,
      `4. In mm umrechnen (× 10): **s = ${mitEinheit(sMm, 1, "mm")}**`
    ],
    typischeFehler: [
      {
        wert: sCm,
        hinweis: "Prüfe die Einheit: Der Hub ist in mm gefragt (1 cm = 10 mm)."
      }
    ],
    merke: "Ist der Hub größer als die Bohrung (s > d), spricht man von einem Langhuber – typisch für hohes Drehmoment bei niedrigen Drehzahlen."
  };
}

/**
 * 14. Verdichtungsverhältnis (ε = (V_h + V_c) / V_c)
 */
export function erzeugeVerdichtung(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const vh = zufallsZahl(360, 540, 20);
    const vc = zufallsZahl(30, 55, 5);
    const eps = (vh + vc) / vc;

    return {
      text: `Ein Zylinder hat einen Einzelhubraum von V_h = ${mitEinheit(vh, 0, "cm³")} und einen Verdichtungsraum von V_c = ${mitEinheit(vc, 0, "cm³")}. Berechne das Verdichtungsverhältnis ε.`,
      gegeben: [
        { zeichen: "V_h", wert: vh, einheit: "cm³" },
        { zeichen: "V_c", wert: vc, einheit: "cm³" }
      ],
      gesucht: { zeichen: "ε", einheit: "", name: "Verdichtungsverhältnis" },
      loesung: eps,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **ε = (V_h + V_c) / V_c**",
        `Einsetzen: ε = (${mitEinheit(vh, 0, "cm³")} + ${mitEinheit(vc, 0, "cm³")}) / ${mitEinheit(vc, 0, "cm³")}`,
        `Ergebnis: **ε = ${mitEinheit(eps, 2, "")}** (also ${mitEinheit(eps, 2, "")} : 1)`
      ],
      typischeFehler: [
        {
          wert: vh / vc,
          hinweis: "Im Zähler steht V_h + V_c (Gesamtvolumen im UT), nicht nur V_h!"
        }
      ],
      merke: "Typische Werte: Ottomotoren ca. 9 : 1 bis 12 : 1, Dieselmotoren (Selbstzünder) ca. 16 : 1 bis 20 : 1."
    };
  }

  if (s === 2) {
    const vh = zufallsZahl(360, 540, 20);
    const eps = waehle([9.5, 10, 10.5, 11, 11.5, 16, 17.5, 18]);
    const vc = vh / (eps - 1);

    return {
      text: `Ein Motorzylinder mit V_h = ${mitEinheit(vh, 0, "cm³")} hat ein Verdichtungsverhältnis von ε = ${mitEinheit(eps, 1, "")} : 1. Berechne das Volumen des Verdichtungsraums V_c in cm³.`,
      gegeben: [
        { zeichen: "V_h", wert: vh, einheit: "cm³" },
        { zeichen: "ε", wert: eps, einheit: "" }
      ],
      gesucht: { zeichen: "V_c", einheit: "cm³", name: "Verdichtungsraum" },
      loesung: vc,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **ε = (V_h + V_c) / V_c**",
        "Umstellen: **V_c = V_h / (ε − 1)**",
        `Einsetzen: V_c = ${mitEinheit(vh, 0, "cm³")} / (${mitEinheit(eps, 1, "")} − 1)`,
        `Ergebnis: **V_c = ${mitEinheit(vc, 1, "cm³")}**`
      ],
      typischeFehler: [
        {
          wert: vh / eps,
          hinweis: "Beim Umstellen entsteht im Nenner (ε − 1), nicht ε!"
        }
      ],
      merke: "Je kleiner der Verdichtungsraum V_c, desto höher steigt das Verdichtungsverhältnis ε."
    };
  }

  // Stufe 3: Gesamthubraum + Zylinderzahl + ε -> Verdichtungsraum V_c je Zylinder
  const z = waehle([3, 4, 6]);
  const vh = zufallsZahl(350, 500, 25);
  const vGesL = (vh * z) / 1000;
  const eps = waehle([9.5, 10, 10.5, 11, 16.5, 18]);
  const vc = vh / (eps - 1);

  return {
    text: `Ein ${z}-Zylinder-Motor hat einen Gesamthubraum von V_H = ${mitEinheit(vGesL, 2, "l")} und ein Verdichtungsverhältnis ε = ${mitEinheit(eps, 1, "")} : 1. Berechne den Verdichtungsraum V_c eines einzelnen Zylinders in cm³.`,
    gegeben: [
      { zeichen: "V_H", wert: vGesL, einheit: "l" },
      { zeichen: "z", wert: z, einheit: "" },
      { zeichen: "ε", wert: eps, einheit: "" }
    ],
    gesucht: { zeichen: "V_c", einheit: "cm³", name: "Verdichtungsraum je Zylinder" },
    loesung: vc,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `1. In cm³ umrechnen: V_H = ${mitEinheit(vGesL, 2, "l")} = **${mitEinheit(vGesL * 1000, 0, "cm³")}**`,
      `2. Einzelhubraum: **V_h = V_H / z** = ${mitEinheit(vGesL * 1000, 0, "cm³")} / ${z} = **${mitEinheit(vh, 0, "cm³")}**`,
      `3. Verdichtungsraum: **V_c = V_h / (ε − 1)** = ${mitEinheit(vh, 0, "cm³")} / (${mitEinheit(eps, 1, "")} − 1)`,
      `Ergebnis: **V_c = ${mitEinheit(vc, 1, "cm³")}**`
    ],
    typischeFehler: [
      {
        wert: (vGesL * 1000) / (eps - 1),
        hinweis: "Teile zuerst den Gesamthubraum V_H durch die Zylinderzahl z!"
      },
      {
        wert: vh / eps,
        hinweis: "Achte auf (ε − 1) im Nenner!"
      }
    ],
    merke: "Nach dem Planen eines Zylinderkopfes verkleinert sich V_c – deshalb wird oft eine dickere Zylinderkopfdichtung verbaut."
  };
}

/**
 * 15. Motorleistung & Drehmoment (P = M · n / 9550, kW ↔ PS)
 */
export function erzeugeLeistungMotor(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const m = zufallsZahl(150, 400, 10);
    const n = zufallsZahl(2000, 5500, 250);
    const p = (m * n) / 9550;

    return {
      text: `Ein Motor liefert bei einer Drehzahl von n = ${mitEinheit(n, 0, "1/min")} ein Drehmoment von M = ${mitEinheit(m, 0, "Nm")}. Berechne die Motorleistung P in kW.`,
      gegeben: [
        { zeichen: "M", wert: m, einheit: "Nm" },
        { zeichen: "n", wert: n, einheit: "1/min" }
      ],
      gesucht: { zeichen: "P", einheit: "kW", name: "Motorleistung" },
      loesung: p,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **P = (M · n) / 9550**",
        `Einsetzen: P = (${mitEinheit(m, 0, "Nm")} · ${mitEinheit(n, 0, "1/min")}) / 9550`,
        `Ergebnis: **P = ${mitEinheit(p, 1, "kW")}**`
      ],
      merke: "Der Faktor 9550 rechnet automatisch die Einheiten Nm und 1/min in kW um (60 · 1000 / 2π ≈ 9550)."
    };
  }

  if (s === 2) {
    if (Math.random() < 0.5) {
      const p = zufallsZahl(55, 180, 5);
      const n = zufallsZahl(3000, 6000, 250);
      const m = (p * 9550) / n;

      return {
        text: `Ein Motor erreicht seine Nennleistung von P = ${mitEinheit(p, 0, "kW")} bei n = ${mitEinheit(n, 0, "1/min")}. Berechne das Drehmoment M bei dieser Drehzahl.`,
        gegeben: [
          { zeichen: "P", wert: p, einheit: "kW" },
          { zeichen: "n", wert: n, einheit: "1/min" }
        ],
        gesucht: { zeichen: "M", einheit: "Nm", name: "Drehmoment" },
        loesung: m,
        stellen: 1,
        toleranzProzent: 1,
        schritte: [
          "Formel: **P = (M · n) / 9550**",
          "Umstellen: **M = (P · 9550) / n**",
          `Einsetzen: M = (${mitEinheit(p, 0, "kW")} · 9550) / ${mitEinheit(n, 0, "1/min")}`,
          `Ergebnis: **M = ${mitEinheit(m, 1, "Nm")}**`
        ],
        typischeFehler: [
          {
            wert: (p * n) / 9550,
            hinweis: "Prüfe das Umstellen: Gesucht ist M = (P · 9550) / n."
          }
        ],
        merke: "Das maximale Drehmoment liegt bei Verbrennungsmotoren meist deutlich unter der Nenndrehzahl."
      };
    }

    const p = zufallsZahl(60, 150, 10);
    const m = zufallsZahl(180, 320, 20);
    const n = (p * 9550) / m;

    return {
      text: `Bei einem Drehmoment von M = ${mitEinheit(m, 0, "Nm")} gibt ein Motor eine Leistung von P = ${mitEinheit(p, 0, "kW")} ab. Berechne die zugehörige Motordrehzahl n in 1/min.`,
      gegeben: [
        { zeichen: "P", wert: p, einheit: "kW" },
        { zeichen: "M", wert: m, einheit: "Nm" }
      ],
      gesucht: { zeichen: "n", einheit: "1/min", name: "Motordrehzahl" },
      loesung: n,
      stellen: 0,
      toleranzProzent: 1,
      schritte: [
        "Formel: **P = (M · n) / 9550**",
        "Umstellen: **n = (P · 9550) / M**",
        `Einsetzen: n = (${mitEinheit(p, 0, "kW")} · 9550) / ${mitEinheit(m, 0, "Nm")}`,
        `Ergebnis: **n = ${mitEinheit(n, 0, "1/min")}**`
      ],
      merke: "Hohe Leistung entsteht entweder durch viel Drehmoment oder durch hohe Drehzahl."
    };
  }

  // Stufe 3: Kombination aus PS ↔ kW und P = M · n / 9550
  if (Math.random() < 0.5) {
    const pPs = waehle([75, 90, 110, 125, 140, 150, 170, 190, 204]);
    const n = zufallsZahl(4000, 6000, 500);
    const pKw = pPs * KW_PRO_PS;
    const m = (pKw * 9550) / n;

    return {
      text: `Im Fahrzeugschein eines Kundenfahrzeugs stehen ${mitEinheit(pPs, 0, "PS")} bei n = ${mitEinheit(n, 0, "1/min")} (1 PS = 0,7355 kW). Berechne das Drehmoment M bei Nenndrehzahl in Nm.`,
      gegeben: [
        { zeichen: "P", wert: pPs, einheit: "PS" },
        { zeichen: "n", wert: n, einheit: "1/min" }
      ],
      gesucht: { zeichen: "M", einheit: "Nm", name: "Drehmoment" },
      loesung: m,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Leistung in kW umrechnen: **P = ${pPs} PS · 0,7355 = ${mitEinheit(pKw, 2, "kW")}**`,
        `2. Drehmoment berechnen: **M = (P · 9550) / n** = (${mitEinheit(pKw, 2, "kW")} · 9550) / ${mitEinheit(n, 0, "1/min")}`,
        `Ergebnis: **M = ${mitEinheit(m, 1, "Nm")}**`
      ],
      typischeFehler: [
        {
          wert: (pPs * 9550) / n,
          hinweis: "Für die Formel mit 9550 muss die Leistung in kW stehen – zuerst PS in kW umrechnen (× 0,7355)!"
        }
      ],
      merke: "In der Zulassungsbescheinigung Teil I (Feld P.2) ist immer die Leistung in kW angegeben."
    };
  }

  const m = zufallsZahl(180, 380, 20);
  const n = zufallsZahl(3000, 5500, 250);
  const pKw = (m * n) / 9550;
  const pPs = pKw / KW_PRO_PS;

  return {
    text: `Auf dem Leistungsprüfstand werden bei n = ${mitEinheit(n, 0, "1/min")} ein Drehmoment von M = ${mitEinheit(m, 0, "Nm")} gemessen. Berechne die Motorleistung in PS (1 PS = 0,7355 kW).`,
    gegeben: [
      { zeichen: "M", wert: m, einheit: "Nm" },
      { zeichen: "n", wert: n, einheit: "1/min" }
    ],
    gesucht: { zeichen: "P", einheit: "PS", name: "Motorleistung in PS" },
    loesung: pPs,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `1. Leistung in kW: **P = (M · n) / 9550** = (${mitEinheit(m, 0, "Nm")} · ${mitEinheit(n, 0, "1/min")}) / 9550 = **${mitEinheit(pKw, 2, "kW")}**`,
      `2. In PS umrechnen: **P_PS = P_kW / 0,7355** = ${mitEinheit(pKw, 2, "kW")} / 0,7355`,
      `Ergebnis: **P = ${mitEinheit(pPs, 1, "PS")}**`
    ],
    typischeFehler: [
      {
        wert: pKw,
        hinweis: "Das ist der Wert in kW – gesucht ist die Leistung in PS (÷ 0,7355)."
      },
      {
        wert: pKw * KW_PRO_PS,
        hinweis: "PS-Zahlen sind größer als kW-Zahlen: kW ÷ 0,7355 (bzw. × 1,36)!"
      }
    ],
    merke: "Als schnelle Überschlagsrechnung gilt: kW × 1,36 ≈ PS."
  };
}

/**
 * 16. Kraftstoffverbrauch, Reichweite & Fahrtkosten
 */
export function erzeugeVerbrauch(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const strecke = zufallsZahl(340, 760, 20);
    const zielVerbrauch = zufallsZahl(5.0, 9.2, 0.3);
    const menge = runde((zielVerbrauch * strecke) / 100, 1);
    const verbrauch = (menge * 100) / strecke;

    return {
      text: `Nach einer Fahrt von s = ${mitEinheit(strecke, 0, "km")} werden V = ${mitEinheit(menge, 1, "l")} Kraftstoff nachgetankt. Berechne den Durchschnittsverbrauch B in l/100 km.`,
      gegeben: [
        { zeichen: "V", wert: menge, einheit: "l" },
        { zeichen: "s", wert: strecke, einheit: "km" }
      ],
      gesucht: { zeichen: "B", einheit: "l/100 km", name: "Kraftstoffverbrauch" },
      loesung: verbrauch,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **B = (V · 100) / s**",
        `Einsetzen: B = (${mitEinheit(menge, 1, "l")} · 100) / ${mitEinheit(strecke, 0, "km")}`,
        `Ergebnis: **B = ${mitEinheit(verbrauch, 2, "l/100 km")}**`
      ],
      typischeFehler: [
        {
          wert: strecke / menge,
          hinweis: "Du hast km pro Liter berechnet – der Verbrauch ist (V · 100) / s!"
        }
      ],
      merke: "Zu niedriger Reifenluftdruck oder ein verstopfter Luftfilter erhöhen den Kraftstoffverbrauch spürbar."
    };
  }

  if (s === 2) {
    const tank = zufallsZahl(42, 66, 3);
    const verbrauch = zufallsZahl(4.8, 8.8, 0.4);
    const reichweite = (tank * 100) / verbrauch;

    return {
      text: `Ein Fahrzeug hat ${mitEinheit(tank, 0, "l")} Kraftstoff im Tank und verbraucht durchschnittlich ${mitEinheit(verbrauch, 1, "l/100 km")}. Berechne die theoretische Reichweite s in km.`,
      gegeben: [
        { zeichen: "V", wert: tank, einheit: "l" },
        { zeichen: "B", wert: verbrauch, einheit: "l/100 km" }
      ],
      gesucht: { zeichen: "s", einheit: "km", name: "Reichweite" },
      loesung: reichweite,
      stellen: 0,
      toleranzProzent: 1,
      schritte: [
        "Formel: **B = (V · 100) / s**",
        "Umstellen: **s = (V · 100) / B**",
        `Einsetzen: s = (${mitEinheit(tank, 0, "l")} · 100) / ${mitEinheit(verbrauch, 1, "l/100 km")}`,
        `Ergebnis: **s = ${mitEinheit(reichweite, 0, "km")}**`
      ],
      typischeFehler: [
        {
          wert: (tank * verbrauch) / 100,
          hinweis: "Prüfe das Umstellen: s = (V · 100) / B."
        }
      ],
      merke: "Den Tank nie komplett leer fahren – Kraftstoffpumpen werden vom Kraftstoff geschmiert und gekühlt."
    };
  }

  // Stufe 3: Kraftstoffkosten einer Fahrt
  const strecke = zufallsZahl(180, 640, 20);
  const verbrauch = zufallsZahl(5.2, 8.6, 0.2);
  const preis = zufallsZahl(1.62, 1.98, 0.03);
  const menge = (verbrauch * strecke) / 100;
  const kosten = menge * preis;

  return {
    text: `Für eine Strecke von s = ${mitEinheit(strecke, 0, "km")} verbraucht ein Pkw ${mitEinheit(verbrauch, 1, "l/100 km")}. Der Kraftstoff kostet ${mitEinheit(preis, 2, "€/l", true)}. Berechne die Kraftstoffkosten in €.`,
    gegeben: [
      { zeichen: "s", wert: strecke, einheit: "km" },
      { zeichen: "B", wert: verbrauch, einheit: "l/100 km" },
      { zeichen: "Preis", wert: preis, einheit: "€/l" }
    ],
    gesucht: { zeichen: "K", einheit: "€", name: "Kraftstoffkosten" },
    loesung: kosten,
    stellen: 2,
    toleranzProzent: 1,
    schritte: [
      `1. Benötigte Kraftstoffmenge: **V = (B · s) / 100** = (${mitEinheit(verbrauch, 1, "l/100 km")} · ${mitEinheit(strecke, 0, "km")}) / 100 = **${mitEinheit(menge, 2, "l")}**`,
      `2. Kosten: **K = V · Preis** = ${mitEinheit(menge, 2, "l")} · ${mitEinheit(preis, 2, "€/l", true)}`,
      `Ergebnis: **K = ${mitEinheit(kosten, 2, "€", true)}**`
    ],
    typischeFehler: [
      {
        wert: menge,
        hinweis: "Du hast die Liter-Menge berechnet – für die Kosten noch mit dem Literpreis multiplizieren!"
      }
    ],
    merke: "Schon 1 l/100 km Mehrverbrauch verursacht auf 15.000 km Jahresfahrleistung rund 250–300 € Mehrkosten."
  };
}
