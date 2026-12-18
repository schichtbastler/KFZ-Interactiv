import {
  formatiere,
  zufallsZahl,
  waehle,
  mitEinheit,
  naechsterNormwert,
  normalisiereStufe
} from "../zufall.js";

const RHO_KUPFER = 0.0178; // Ω·mm²/m
const NORM_SICHERUNGEN = [5, 7.5, 10, 15, 20, 25, 30];
const NORM_QUERSCHNITTE = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50];

/**
 * 1. Ohmsches Gesetz (U = R · I)
 */
export function erzeugeOhm(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    if (Math.random() < 0.5) {
      const r = zufallsZahl(1.5, 12, 0.5);
      const i = zufallsZahl(0.8, 4.5, 0.1);
      const u = r * i;
      return {
        text: `Durch einen Verbraucher mit ${mitEinheit(r, 1, "Ω")} fließt ein Strom von ${mitEinheit(i, 1, "A")}. Berechne die anliegende Spannung.`,
        gegeben: [
          { zeichen: "R", wert: r, einheit: "Ω" },
          { zeichen: "I", wert: i, einheit: "A" }
        ],
        gesucht: { zeichen: "U", einheit: "V", name: "Spannung" },
        loesung: u,
        stellen: 2,
        toleranzProzent: 1,
        schritte: [
          "Formel: **U = R · I**",
          `Einsetzen: U = ${mitEinheit(r, 1, "Ω")} · ${mitEinheit(i, 1, "A")}`,
          `Ergebnis: **U = ${mitEinheit(u, 2, "V")}**`
        ],
        typischeFehler: [
          {
            wert: r / i,
            hinweis: "Prüfe, wie du die Formel umgestellt hast (hier gilt U = R · I)."
          }
        ],
        merke: "Die Spannung U treibt den Strom I durch den Widerstand R."
      };
    }

    const u = zufallsZahl(11.8, 13.8, 0.2);
    const i = zufallsZahl(1.2, 5.0, 0.2);
    const r = u / i;
    return {
      text: `Eine Fahrzeugleuchte nimmt bei ${mitEinheit(u, 1, "V")} einen Strom von ${mitEinheit(i, 1, "A")} auf. Berechne den Betriebswiderstand.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "I", wert: i, einheit: "A" }
      ],
      gesucht: { zeichen: "R", einheit: "Ω", name: "Widerstand" },
      loesung: r,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **U = R · I**",
        "Umstellen: **R = U / I**",
        `Einsetzen: R = ${mitEinheit(u, 1, "V")} / ${mitEinheit(i, 1, "A")}`,
        `Ergebnis: **R = ${mitEinheit(r, 2, "Ω")}**`
      ],
      typischeFehler: [
        {
          wert: u * i,
          hinweis: "Prüfe die Formel: U · I ergibt die Leistung, nicht den Widerstand."
        },
        {
          wert: i / u,
          hinweis: "Prüfe, wie du die Formel umgestellt hast (R = U / I, nicht I / U)."
        }
      ],
      merke: "Ein kalter Glühfaden ist deutlich niederohmiger als im heißen Betrieb (Kaltleiter)."
    };
  }

  if (s === 2) {
    if (Math.random() < 0.5) {
      const u = waehle([5, 12, 12.6]);
      const rKilo = zufallsZahl(1.2, 4.8, 0.2);
      const rOhm = rKilo * 1000;
      const iAmpere = u / rOhm;
      const iMilli = iAmpere * 1000;
      return {
        text: `Ein Temperatursensor hat einen Widerstand von ${mitEinheit(rKilo, 1, "kΩ")} und liegt an ${mitEinheit(u, 1, "V")}. Berechne den Messstrom in mA.`,
        gegeben: [
          { zeichen: "U", wert: u, einheit: "V" },
          { zeichen: "R", wert: rKilo, einheit: "kΩ" }
        ],
        gesucht: { zeichen: "I", einheit: "mA", name: "Stromstärke" },
        loesung: iMilli,
        stellen: 2,
        toleranzProzent: 1,
        schritte: [
          `Einheit umrechnen: R = ${mitEinheit(rKilo, 1, "kΩ")} = **${mitEinheit(rOhm, 0, "Ω")}**`,
          "Formel umstellen: **I = U / R**",
          `Einsetzen: I = ${mitEinheit(u, 1, "V")} / ${mitEinheit(rOhm, 0, "Ω")} = ${mitEinheit(iAmpere, 4, "A")}`,
          `In mA umrechnen: **I = ${mitEinheit(iMilli, 2, "mA")}**`
        ],
        typischeFehler: [
          {
            wert: iAmpere,
            hinweis: "Das Ergebnis ist in mA gesucht (1 A = 1000 mA)."
          },
          {
            wert: rKilo / u,
            hinweis: "Prüfe, wie du die Formel umgestellt hast (I = U / R)."
          }
        ],
        merke: "Teilt man Volt direkt durch Kiloohm (V / kΩ), erhält man sofort Milliampere (mA)."
      };
    }

    const u = zufallsZahl(12.0, 13.8, 0.2);
    const iMilli = zufallsZahl(120, 420, 20);
    const iAmpere = iMilli / 1000;
    const r = u / iAmpere;
    return {
      text: `Durch eine Relaisspule fließen bei ${mitEinheit(u, 1, "V")} genau ${mitEinheit(iMilli, 0, "mA")}. Berechne den Spulenwiderstand in Ω.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "I", wert: iMilli, einheit: "mA" }
      ],
      gesucht: { zeichen: "R", einheit: "Ω", name: "Spulenwiderstand" },
      loesung: r,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `Einheit umrechnen: I = ${mitEinheit(iMilli, 0, "mA")} = **${mitEinheit(iAmpere, 3, "A")}**`,
        "Formel umstellen: **R = U / I**",
        `Einsetzen: R = ${mitEinheit(u, 1, "V")} / ${mitEinheit(iAmpere, 3, "A")}`,
        `Ergebnis: **R = ${mitEinheit(r, 1, "Ω")}**`
      ],
      typischeFehler: [
        {
          wert: u / iMilli,
          hinweis: "Prüfe die Einheiten: mA zuerst in A umrechnen (÷ 1000)."
        }
      ],
      merke: "Übliche 12-V-Arbeitsstromrelais im Kfz haben Spulenwiderstände von 50 bis 100 Ω."
    };
  }

  // Stufe 3: Spannung am Verbraucher bei Übergangswiderstand
  const uGes = zufallsZahl(12.2, 13.8, 0.2);
  const rVerbraucher = waehle([2.6, 3.2, 4.8, 6.8, 7.2]);
  const rUebergang = zufallsZahl(0.6, 2.4, 0.2);
  const rGes = rVerbraucher + rUebergang;
  const strom = uGes / rGes;
  const uVerbraucher = strom * rVerbraucher;

  return {
    text: `Ein Verbraucher (${mitEinheit(rVerbraucher, 1, "Ω")}) liegt über einen korrodierten Stecker (${mitEinheit(rUebergang, 1, "Ω")} Übergangswiderstand) an ${mitEinheit(uGes, 1, "V")}. Welche Spannung liegt noch direkt am Verbraucher an?`,
    gegeben: [
      { zeichen: "U_ges", wert: uGes, einheit: "V" },
      { zeichen: "R_V", wert: rVerbraucher, einheit: "Ω" },
      { zeichen: "R_ü", wert: rUebergang, einheit: "Ω" }
    ],
    gesucht: { zeichen: "U_V", einheit: "V", name: "Spannung am Verbraucher" },
    loesung: uVerbraucher,
    stellen: 2,
    toleranzProzent: 1,
    schritte: [
      `Gesamtwiderstand: **R_ges = R_V + R_ü** = ${mitEinheit(rVerbraucher, 1, "Ω")} + ${mitEinheit(rUebergang, 1, "Ω")} = **${mitEinheit(rGes, 1, "Ω")}**`,
      `Strom im Kreis: **I = U_ges / R_ges** = ${mitEinheit(uGes, 1, "V")} / ${mitEinheit(rGes, 1, "Ω")} = **${mitEinheit(strom, 2, "A")}**`,
      `Spannung am Verbraucher: **U_V = I · R_V** = ${mitEinheit(strom, 2, "A")} · ${mitEinheit(rVerbraucher, 1, "Ω")}`,
      `Ergebnis: **U_V = ${mitEinheit(uVerbraucher, 2, "V")}**`
    ],
    typischeFehler: [
      {
        wert: strom * rUebergang,
        hinweis: "Das ist der Spannungsfall am Übergangswiderstand – gesucht ist die Spannung am Verbraucher."
      }
    ],
    merke: "Ein Übergangswiderstand wirkt wie ein Vorwiderstand und raubt dem Verbraucher Spannung."
  };
}

/**
 * 2. Elektrische Leistung (P = U · I, P = I² · R, P = U² / R, Sicherung)
 */
export function erzeugeLeistung(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const u = waehle([12, 12.6, 13.8]);
    const i = zufallsZahl(1.5, 14, 0.5);
    const p = u * i;
    return {
      text: `Eine Sitzheizung nimmt bei ${mitEinheit(u, 1, "V")} Bordspannung einen Strom von ${mitEinheit(i, 1, "A")} auf. Berechne die elektrische Leistung.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "I", wert: i, einheit: "A" }
      ],
      gesucht: { zeichen: "P", einheit: "W", name: "Leistung" },
      loesung: p,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **P = U · I**",
        `Einsetzen: P = ${mitEinheit(u, 1, "V")} · ${mitEinheit(i, 1, "A")}`,
        `Ergebnis: **P = ${mitEinheit(p, 1, "W")}**`
      ],
      typischeFehler: [
        {
          wert: u / i,
          hinweis: "Prüfe die Formel: Leistung ist U · I (U / I ergibt den Widerstand)."
        }
      ],
      merke: "Im 12-V-Bordnetz führen schon mittlere Leistungen zu hohen Strömen."
    };
  }

  if (s === 2) {
    const variante = waehle(["strom", "i2r", "u2r"]);
    if (variante === "strom") {
      const p = waehle([21, 55, 60, 120, 180, 240]);
      const u = waehle([12, 12.6, 13.5]);
      const i = p / u;
      return {
        text: `Ein Verbraucher mit ${mitEinheit(p, 0, "W")} Nennleistung wird an ${mitEinheit(u, 1, "V")} betrieben. Berechne die Stromstärke.`,
        gegeben: [
          { zeichen: "P", wert: p, einheit: "W" },
          { zeichen: "U", wert: u, einheit: "V" }
        ],
        gesucht: { zeichen: "I", einheit: "A", name: "Stromstärke" },
        loesung: i,
        stellen: 2,
        toleranzProzent: 1,
        schritte: [
          "Formel: **P = U · I**",
          "Umstellen: **I = P / U**",
          `Einsetzen: I = ${mitEinheit(p, 0, "W")} / ${mitEinheit(u, 1, "V")}`,
          `Ergebnis: **I = ${mitEinheit(i, 2, "A")}**`
        ],
        typischeFehler: [
          { wert: p * u, hinweis: "Prüfe das Umstellen: I = P / U." },
          { wert: u / p, hinweis: "Prüfe das Umstellen: I = P / U, nicht U / P." }
        ],
        merke: "Bei 48-V-Bordnetzen sinkt der Strom bei gleicher Leistung auf ein Viertel."
      };
    }

    if (variante === "i2r") {
      const i = zufallsZahl(2, 10, 0.5);
      const r = zufallsZahl(0.4, 3.0, 0.2);
      const p = i * i * r;
      return {
        text: `Durch einen Heizwiderstand von ${mitEinheit(r, 1, "Ω")} fließt ein Strom von ${mitEinheit(i, 1, "A")}. Berechne die Heizleistung.`,
        gegeben: [
          { zeichen: "I", wert: i, einheit: "A" },
          { zeichen: "R", wert: r, einheit: "Ω" }
        ],
        gesucht: { zeichen: "P", einheit: "W", name: "Heizleistung" },
        loesung: p,
        stellen: 2,
        toleranzProzent: 1,
        schritte: [
          "Formel: **P = I² · R**",
          `Einsetzen: P = (${mitEinheit(i, 1, "A")})² · ${mitEinheit(r, 1, "Ω")}`,
          `Ergebnis: **P = ${mitEinheit(p, 2, "W")}**`
        ],
        typischeFehler: [
          {
            wert: i * r,
            hinweis: "Der Strom wird quadriert: P = I² · R (I · R ist nur die Spannung)."
          }
        ],
        merke: "Doppelter Strom erzeugt die vierfache Wärmeleistung."
      };
    }

    const u = waehle([12, 12.6, 13.8]);
    const r = zufallsZahl(1.2, 6.8, 0.4);
    const p = (u * u) / r;
    return {
      text: `Ein Widerstand von ${mitEinheit(r, 1, "Ω")} liegt direkt an ${mitEinheit(u, 1, "V")}. Berechne die elektrische Leistung.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "R", wert: r, einheit: "Ω" }
      ],
      gesucht: { zeichen: "P", einheit: "W", name: "Leistung" },
      loesung: p,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **P = U² / R**",
        `Einsetzen: P = (${mitEinheit(u, 1, "V")})² / ${mitEinheit(r, 1, "Ω")}`,
        `Ergebnis: **P = ${mitEinheit(p, 1, "W")}**`
      ],
      typischeFehler: [
        { wert: u / r, hinweis: "U / R ergibt nur den Strom I – für die Leistung gilt U² / R." }
      ],
      merke: "Aus P = U · I und I = U / R entsteht direkt P = U² / R."
    };
  }

  // Stufe 3: Norm-Sicherung auswählen
  const faelle = [
    { text: "zwei Abblendscheinwerfer mit je 55 W", pGes: 110, u: 12 },
    { text: "zwei Bremsleuchten (je 21 W) und eine dritte Bremsleuchte (16 W)", pGes: 58, u: 12 },
    { text: "eine Heckscheibenheizung (180 W) und zwei Spiegelheizungen (je 18 W)", pGes: 216, u: 12 },
    { text: "ein Innenraumgebläse (150 W)", pGes: 150, u: 12 },
    { text: "zwei Nebelscheinwerfer (je 55 W) und zwei Schlussleuchten (je 10 W)", pGes: 130, u: 12 },
    { text: "eine Sitzheizung (96 W) und eine Lenkradheizung (48 W)", pGes: 144, u: 12 },
    { text: "ein Kühlerlüfter (260 W)", pGes: 260, u: 12 },
    { text: "eine Zusatz-Arbeitsleuchte mit 72 W", pGes: 72, u: 12 }
  ];
  const fall = waehle(faelle);
  const strom = fall.pGes / fall.u;
  const sicherung = naechsterNormwert(strom, NORM_SICHERUNGEN);

  return {
    text: `Über einen Stromkreis (U = ${mitEinheit(fall.u, 0, "V")}) laufen ${fall.text}. Welche Norm-Sicherung (5 / 7,5 / 10 / 15 / 20 / 25 / 30 A) wählst du mindestens aus?`,
    gegeben: [
      { zeichen: "P_ges", wert: fall.pGes, einheit: "W" },
      { zeichen: "U", wert: fall.u, einheit: "V" }
    ],
    gesucht: { zeichen: "I_Sich", einheit: "A", name: "Sicherungswert" },
    loesung: sicherung,
    stellen: 1,
    toleranzProzent: 0.5,
    schritte: [
      `Nennstrom berechnen: **I = P_ges / U** = ${mitEinheit(fall.pGes, 0, "W")} / ${mitEinheit(fall.u, 0, "V")} = **${mitEinheit(strom, 2, "A")}**`,
      "Nächstgrößeren Normwert aus 5 / 7,5 / 10 / 15 / 20 / 25 / 30 A auswählen",
      `Ergebnis: **I_Sich = ${mitEinheit(sicherung, 1, "A")}**`
    ],
    typischeFehler: [
      {
        wert: strom,
        hinweis: "Das ist der exakte Strom – gib den nächstgrößeren Normwert der Sicherung an."
      }
    ],
    merke: "Die Sicherung schützt die Leitung und liegt eine Stufe über dem regulären Betriebsstrom."
  };
}

/**
 * 3. Reihenschaltung
 */
export function erzeugeReihe(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const r1 = zufallsZahl(1.2, 12, 0.4);
    const r2 = zufallsZahl(0.8, 10, 0.4);
    const r3 = zufallsZahl(0.5, 6, 0.5);
    const rGes = r1 + r2 + r3;
    return {
      text: `In einem Gebläse-Vorwiderstand liegen drei Widerstände in Reihe: ${mitEinheit(r1, 1, "Ω")}, ${mitEinheit(r2, 1, "Ω")} und ${mitEinheit(r3, 1, "Ω")}. Berechne den Gesamtwiderstand.`,
      gegeben: [
        { zeichen: "R₁", wert: r1, einheit: "Ω" },
        { zeichen: "R₂", wert: r2, einheit: "Ω" },
        { zeichen: "R₃", wert: r3, einheit: "Ω" }
      ],
      gesucht: { zeichen: "R_ges", einheit: "Ω", name: "Gesamtwiderstand" },
      loesung: rGes,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **R_ges = R₁ + R₂ + R₃**",
        `Einsetzen: R_ges = ${mitEinheit(r1, 1, "Ω")} + ${mitEinheit(r2, 1, "Ω")} + ${mitEinheit(r3, 1, "Ω")}`,
        `Ergebnis: **R_ges = ${mitEinheit(rGes, 2, "Ω")}**`
      ],
      merke: "In einer Reihenschaltung ist R_ges immer größer als der größte Einzelwiderstand."
    };
  }

  if (s === 2) {
    const u = waehle([12, 12.6, 13.2]);
    const r1 = zufallsZahl(2, 8, 0.5);
    const r2 = zufallsZahl(1.5, 6.5, 0.5);
    const rGes = r1 + r2;
    const strom = u / rGes;
    const u1 = strom * r1;
    return {
      text: `Zwei Widerstände R₁ = ${mitEinheit(r1, 1, "Ω")} und R₂ = ${mitEinheit(r2, 1, "Ω")} sind in Reihe an ${mitEinheit(u, 1, "V")} geschaltet. Berechne die Teilspannung U₁ an R₁.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "R₁", wert: r1, einheit: "Ω" },
        { zeichen: "R₂", wert: r2, einheit: "Ω" }
      ],
      gesucht: { zeichen: "U₁", einheit: "V", name: "Teilspannung an R₁" },
      loesung: u1,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        `Gesamtwiderstand: **R_ges = R₁ + R₂** = ${mitEinheit(r1, 1, "Ω")} + ${mitEinheit(r2, 1, "Ω")} = **${mitEinheit(rGes, 1, "Ω")}**`,
        `Strom: **I = U / R_ges** = ${mitEinheit(u, 1, "V")} / ${mitEinheit(rGes, 1, "Ω")} = **${mitEinheit(strom, 2, "A")}**`,
        `Teilspannung: **U₁ = I · R₁** = ${mitEinheit(strom, 2, "A")} · ${mitEinheit(r1, 1, "Ω")}`,
        `Ergebnis: **U₁ = ${mitEinheit(u1, 2, "V")}**`
      ],
      typischeFehler: [
        { wert: strom * r2, hinweis: "Du hast U₂ (an R₂) berechnet – gefragt ist U₁ an R₁." }
      ],
      merke: "In der Reihenschaltung teilen sich die Spannungen im Verhältnis der Widerstände."
    };
  }

  // Stufe 3: Spannungsfall an Übergangswiderstand im Lampenkreis
  const uGes = zufallsZahl(12.2, 13.6, 0.2);
  const lampe = waehle([
    { name: "Bremsleuchte (21 W)", r: 6.86 },
    { name: "Abblendscheinwerfer (55 W)", r: 2.62 },
    { name: "Blinkleuchte (21 W)", r: 6.86 }
  ]);
  const rUe = zufallsZahl(0.5, 3.0, 0.5);
  const rGes = lampe.r + rUe;
  const strom = uGes / rGes;
  const uUe = strom * rUe;

  return {
    text: `Im Stromkreis einer ${lampe.name} (R_L = ${mitEinheit(lampe.r, 2, "Ω")}) liegt ein korrodierter Massepunkt mit R_ü = ${mitEinheit(rUe, 1, "Ω")} in Reihe. Bordspannung: ${mitEinheit(uGes, 1, "V")}. Berechne den Spannungsfall am Übergangswiderstand.`,
    gegeben: [
      { zeichen: "U_ges", wert: uGes, einheit: "V" },
      { zeichen: "R_L", wert: lampe.r, einheit: "Ω" },
      { zeichen: "R_ü", wert: rUe, einheit: "Ω" }
    ],
    gesucht: { zeichen: "U_ü", einheit: "V", name: "Spannungsfall am Übergangswiderstand" },
    loesung: uUe,
    stellen: 2,
    toleranzProzent: 1,
    schritte: [
      `Gesamtwiderstand: **R_ges = R_L + R_ü** = ${mitEinheit(lampe.r, 2, "Ω")} + ${mitEinheit(rUe, 1, "Ω")} = **${mitEinheit(rGes, 2, "Ω")}**`,
      `Strom: **I = U_ges / R_ges** = ${mitEinheit(uGes, 1, "V")} / ${mitEinheit(rGes, 2, "Ω")} = **${mitEinheit(strom, 2, "A")}**`,
      `Spannungsfall: **U_ü = I · R_ü** = ${mitEinheit(strom, 2, "A")} · ${mitEinheit(rUe, 1, "Ω")}`,
      `Ergebnis: **U_ü = ${mitEinheit(uUe, 2, "V")}**`
    ],
    typischeFehler: [
      {
        wert: strom * lampe.r,
        hinweis: "Du hast die Spannung an der Lampe berechnet – gesucht ist U_ü am Übergangswiderstand."
      }
    ],
    merke: "Diesen Spannungsfall misst man unter Last direkt parallel zur fehlerhaften Masseverbindung."
  };
}

/**
 * 4. Parallelschaltung
 */
export function erzeugeParallel(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const r1 = waehle([4, 6, 8, 10, 12, 15, 20]);
    const r2 = waehle([4, 6, 8, 10, 12, 15, 20]);
    const rGes = (r1 * r2) / (r1 + r2);
    return {
      text: `Zwei Widerstände mit R₁ = ${mitEinheit(r1, 0, "Ω")} und R₂ = ${mitEinheit(r2, 0, "Ω")} sind parallel geschaltet. Berechne den Gesamtwiderstand.`,
      gegeben: [
        { zeichen: "R₁", wert: r1, einheit: "Ω" },
        { zeichen: "R₂", wert: r2, einheit: "Ω" }
      ],
      gesucht: { zeichen: "R_ges", einheit: "Ω", name: "Gesamtwiderstand" },
      loesung: rGes,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel für zwei parallele Widerstände: **R_ges = (R₁ · R₂) / (R₁ + R₂)**",
        `Einsetzen: R_ges = (${r1} Ω · ${r2} Ω) / (${r1} Ω + ${r2} Ω)`,
        `Ergebnis: **R_ges = ${mitEinheit(rGes, 2, "Ω")}**`
      ],
      typischeFehler: [
        {
          wert: r1 + r2,
          hinweis: "R₁ + R₂ gilt nur in der Reihenschaltung – parallel ist R_ges kleiner als der kleinste Einzelwiderstand."
        },
        {
          wert: 1 / rGes,
          hinweis: "Du hast 1/R_ges berechnet – zum Schluss noch den Kehrwert bilden!"
        }
      ],
      merke: "In einer Parallelschaltung ist R_ges immer kleiner als der kleinste Einzelwiderstand."
    };
  }

  if (s === 2) {
    const u = waehle([12, 12.6, 13.8]);
    const r1 = zufallsZahl(3, 8, 0.5);
    const r2 = zufallsZahl(4, 12, 0.5);
    const i1 = u / r1;
    const i2 = u / r2;
    const iGes = i1 + i2;
    return {
      text: `Zwei Verbraucher mit R₁ = ${mitEinheit(r1, 1, "Ω")} und R₂ = ${mitEinheit(r2, 1, "Ω")} liegen parallel an ${mitEinheit(u, 1, "V")}. Berechne den Gesamtstrom I_ges.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "R₁", wert: r1, einheit: "Ω" },
        { zeichen: "R₂", wert: r2, einheit: "Ω" }
      ],
      gesucht: { zeichen: "I_ges", einheit: "A", name: "Gesamtstrom" },
      loesung: iGes,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        `Zweigstrom 1: **I₁ = U / R₁** = ${mitEinheit(u, 1, "V")} / ${mitEinheit(r1, 1, "Ω")} = ${mitEinheit(i1, 2, "A")}`,
        `Zweigstrom 2: **I₂ = U / R₂** = ${mitEinheit(u, 1, "V")} / ${mitEinheit(r2, 1, "Ω")} = ${mitEinheit(i2, 2, "A")}`,
        `Gesamtstrom: **I_ges = I₁ + I₂** = ${mitEinheit(i1, 2, "A")} + ${mitEinheit(i2, 2, "A")}`,
        `Ergebnis: **I_ges = ${mitEinheit(iGes, 2, "A")}**`
      ],
      typischeFehler: [
        {
          wert: u / (r1 + r2),
          hinweis: "Du hast wie bei einer Reihenschaltung gerechnet – parallel addieren sich die Zweigströme."
        }
      ],
      merke: "Fahrzeugverbraucher sind parallel geschaltet, damit jeder die volle Bordspannung bekommt."
    };
  }

  // Stufe 3: Zwei Scheinwerfer + zwei Standlichter parallel
  const u = waehle([12, 12.6, 13.5]);
  const pLampe = waehle([55, 60]);
  const pStand = waehle([5, 10]);
  const pGes = 2 * pLampe + 2 * pStand;
  const iGes = pGes / u;
  const rGes = u / iGes;

  return {
    text: `Zwei Abblendscheinwerfer (je ${mitEinheit(pLampe, 0, "W")}) und zwei Standlichter (je ${mitEinheit(pStand, 0, "W")}) leuchten parallel an ${mitEinheit(u, 1, "V")}. Berechne den Gesamtwiderstand dieser Beleuchtungsgruppe.`,
    gegeben: [
      { zeichen: "U", wert: u, einheit: "V" },
      { zeichen: "P_Abblend", wert: 2 * pLampe, einheit: "W" },
      { zeichen: "P_Stand", wert: 2 * pStand, einheit: "W" }
    ],
    gesucht: { zeichen: "R_ges", einheit: "Ω", name: "Gesamtwiderstand" },
    loesung: rGes,
    stellen: 2,
    toleranzProzent: 1,
    schritte: [
      `Gesamtleistung: **P_ges = 2 · ${pLampe} W + 2 · ${pStand} W = ${pGes} W**`,
      `Gesamtstrom: **I_ges = P_ges / U** = ${pGes} W / ${mitEinheit(u, 1, "V")} = **${mitEinheit(iGes, 2, "A")}**`,
      `Gesamtwiderstand: **R_ges = U / I_ges** = ${mitEinheit(u, 1, "V")} / ${mitEinheit(iGes, 2, "A")}`,
      `Ergebnis: **R_ges = ${mitEinheit(rGes, 2, "Ω")}**`
    ],
    typischeFehler: [
      {
        wert: iGes,
        hinweis: "Das ist der Gesamtstrom I_ges – gesucht ist R_ges = U / I_ges."
      }
    ],
    merke: "Jeder weitere parallele Verbraucher senkt R_ges und erhöht I_ges."
  };
}

/**
 * 5. Leitungswiderstand & Mindestquerschnitt
 */
export function erzeugeLeitung(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const l = zufallsZahl(2, 12, 0.5);
    const a = waehle([0.75, 1, 1.5, 2.5, 4]);
    const r = (RHO_KUPFER * l) / a;
    return {
      text: `Berechne den Widerstand einer ${mitEinheit(l, 1, "m")} langen Kupferleitung mit dem Querschnitt ${mitEinheit(a, 2, "mm²")} (ρ_Cu = 0,0178 Ω·mm²/m).`,
      gegeben: [
        { zeichen: "ρ", wert: RHO_KUPFER, einheit: "Ω·mm²/m" },
        { zeichen: "l", wert: l, einheit: "m" },
        { zeichen: "A", wert: a, einheit: "mm²" }
      ],
      gesucht: { zeichen: "R", einheit: "Ω", name: "Leitungswiderstand" },
      loesung: r,
      stellen: 3,
      toleranzProzent: 1.5,
      schritte: [
        "Formel: **R = ρ · l / A**",
        `Einsetzen: R = 0,0178 Ω·mm²/m · ${mitEinheit(l, 1, "m")} / ${mitEinheit(a, 2, "mm²")}`,
        `Ergebnis: **R = ${mitEinheit(r, 3, "Ω")}**`
      ],
      // bei l = A wäre der vertauschte Wert identisch mit der Lösung (Claude)
      typischeFehler: l !== a
        ? [{ wert: (RHO_KUPFER * a) / l, hinweis: "Prüfe die Formel: l steht im Zähler, A im Nenner (R = ρ · l / A)." }]
        : [],
      merke: "Größerer Querschnitt A verkleinert den Widerstand, größere Länge l vergrößert ihn."
    };
  }

  if (s === 2) {
    const l = zufallsZahl(3, 8, 0.5);
    const a = waehle([1, 1.5, 2.5, 4]);
    const i = zufallsZahl(8, 24, 2);
    const r = (RHO_KUPFER * l) / a;
    const uv = i * r;
    return {
      text: `Durch eine ${mitEinheit(l, 1, "m")} lange Kupferleitung (A = ${mitEinheit(a, 1, "mm²")}, ρ = 0,0178 Ω·mm²/m) fließt ein Strom von ${mitEinheit(i, 0, "A")}. Berechne den Spannungsfall U_v.`,
      gegeben: [
        { zeichen: "l", wert: l, einheit: "m" },
        { zeichen: "A", wert: a, einheit: "mm²" },
        { zeichen: "I", wert: i, einheit: "A" }
      ],
      gesucht: { zeichen: "U_v", einheit: "V", name: "Spannungsfall" },
      loesung: uv,
      stellen: 2,
      toleranzProzent: 1.5,
      schritte: [
        `Leitungswiderstand: **R = ρ · l / A** = 0,0178 · ${mitEinheit(l, 1, "m")} / ${mitEinheit(a, 1, "mm²")} = **${mitEinheit(r, 3, "Ω")}**`,
        `Spannungsfall: **U_v = I · R** = ${mitEinheit(i, 0, "A")} · ${mitEinheit(r, 3, "Ω")}`,
        `Ergebnis: **U_v = ${mitEinheit(uv, 2, "V")}**`
      ],
      typischeFehler: [
        { wert: r, hinweis: "Das ist nur der Leitungswiderstand R – noch mit I multiplizieren." }
      ],
      merke: "Bei zweiadriger Verlegung (Hin- und Rückleitung) zählt die doppelte einfache Länge."
    };
  }

  // Stufe 3: Mindestquerschnitt -> Normquerschnitt
  const lEinfach = zufallsZahl(2.5, 6.0, 0.5);
  const lGes = lEinfach * 2;
  const strom = zufallsZahl(10, 35, 5);
  const uvMax = waehle([0.3, 0.4, 0.5, 0.6]);
  const aMin = (RHO_KUPFER * lGes * strom) / uvMax;
  const aNorm = naechsterNormwert(aMin, NORM_QUERSCHNITTE);

  return {
    text: `Ein Verbraucher (${mitEinheit(strom, 0, "A")}) liegt ${mitEinheit(lEinfach, 1, "m")} von der Batterie entfernt und wird über Hin- und Rückleitung aus Kupfer (l_ges = ${mitEinheit(lGes, 1, "m")}) versorgt. Maximal zulässiger Spannungsfall: ${mitEinheit(uvMax, 1, "V")}. Welchen Normquerschnitt (0,5 / 0,75 / 1 / 1,5 / 2,5 / 4 / 6 / 10 / 16 / 25 / 35 / 50 mm²) wählst du?`,
    gegeben: [
      { zeichen: "l_ges", wert: lGes, einheit: "m" },
      { zeichen: "I", wert: strom, einheit: "A" },
      { zeichen: "U_v", wert: uvMax, einheit: "V" },
      { zeichen: "ρ", wert: RHO_KUPFER, einheit: "Ω·mm²/m" }
    ],
    gesucht: { zeichen: "A", einheit: "mm²", name: "Normquerschnitt" },
    loesung: aNorm,
    stellen: 2,
    toleranzProzent: 0.5,
    schritte: [
      "Formel umstellen: **A_min = (ρ · l_ges · I) / U_v**",
      `Einsetzen: A_min = (0,0178 · ${mitEinheit(lGes, 1, "m")} · ${mitEinheit(strom, 0, "A")}) / ${mitEinheit(uvMax, 1, "V")} = **${mitEinheit(aMin, 2, "mm²")}**`,
      "Auf den nächstgrößeren Normquerschnitt aufrunden",
      `Ergebnis: **A = ${mitEinheit(aNorm, 2, "mm²")}**`
    ],
    typischeFehler: [
      ...(Math.abs(aMin - aNorm) / aNorm > 0.01
        ? [{ wert: aMin, hinweis: "Du hast A_min genau berechnet – gefragt ist der nächstgrößere Normquerschnitt." }]
        : []),
      // nur, wenn sich der Fehler wirklich vom richtigen Normwert unterscheidet (Claude)
      ...(naechsterNormwert(aMin / 2, NORM_QUERSCHNITTE) !== aNorm
        ? [{ wert: naechsterNormwert(aMin / 2, NORM_QUERSCHNITTE), hinweis: "Beachte Hin- und Rückleitung: Die Gesamtlänge ist 2 · l." }]
        : [])
    ],
    merke: "Den berechneten Mindestquerschnitt immer auf den nächsten Normquerschnitt aufrunden, nie abrunden – sonst wird der Spannungsfall zu groß und die Leitung zu warm."
  };
}

/**
 * 6. Starterbatterie (Kapazität, Entladezeit, Ladezeit mit Ladefaktor, Energie)
 */
export function erzeugeBatterie(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    if (Math.random() < 0.5) {
      const i = zufallsZahl(2, 6, 0.5);
      const t = zufallsZahl(10, 20, 2);
      const q = i * t;
      return {
        text: `Bei einem Kapazitätstest wird eine Starterbatterie ${mitEinheit(t, 0, "h")} lang mit konstant ${mitEinheit(i, 1, "A")} entladen. Berechne die entnommene Kapazität Q.`,
        gegeben: [
          { zeichen: "I", wert: i, einheit: "A" },
          { zeichen: "t", wert: t, einheit: "h" }
        ],
        gesucht: { zeichen: "Q", einheit: "Ah", name: "Kapazität" },
        loesung: q,
        stellen: 1,
        toleranzProzent: 1,
        schritte: [
          "Formel: **Q = I · t**",
          `Einsetzen: Q = ${mitEinheit(i, 1, "A")} · ${mitEinheit(t, 0, "h")}`,
          `Ergebnis: **Q = ${mitEinheit(q, 1, "Ah")}**`
        ],
        merke: "Die Nennkapazität K20 gilt für eine 20-stündige Entladung bei 25 °C."
      };
    }

    const u = 12;
    const q = waehle([44, 54, 60, 70, 74, 80, 95]);
    const w = u * q;
    return {
      text: `Eine ${mitEinheit(u, 0, "V")}-Starterbatterie hat eine Nennkapazität von ${mitEinheit(q, 0, "Ah")}. Berechne die gespeicherte Energie W in Wh.`,
      gegeben: [
        { zeichen: "U", wert: u, einheit: "V" },
        { zeichen: "Q", wert: q, einheit: "Ah" }
      ],
      gesucht: { zeichen: "W", einheit: "Wh", name: "Energie" },
      loesung: w,
      stellen: 0,
      toleranzProzent: 1,
      schritte: [
        "Formel: **W = U · Q**",
        `Einsetzen: W = ${mitEinheit(u, 0, "V")} · ${mitEinheit(q, 0, "Ah")}`,
        `Ergebnis: **W = ${mitEinheit(w, 0, "Wh")}**`
      ],
      merke: "1000 Wh sind 1 kWh – eine 12-V-/60-Ah-Batterie speichert rund 0,72 kWh."
    };
  }

  if (s === 2) {
    const q = waehle([44, 52, 60, 70, 74, 80]);
    const i = zufallsZahl(1.2, 4.0, 0.2);
    const t = q / i;
    return {
      text: `Am abgestellten Fahrzeug bleibt ein Verbraucher mit ${mitEinheit(i, 1, "A")} eingeschaltet. Wie viele Stunden dauert es rechnerisch, bis eine volle ${mitEinheit(q, 0, "Ah")}-Batterie leer ist?`,
      gegeben: [
        { zeichen: "Q", wert: q, einheit: "Ah" },
        { zeichen: "I", wert: i, einheit: "A" }
      ],
      gesucht: { zeichen: "t", einheit: "h", name: "Entladezeit" },
      loesung: t,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **Q = I · t**",
        "Umstellen: **t = Q / I**",
        `Einsetzen: t = ${mitEinheit(q, 0, "Ah")} / ${mitEinheit(i, 1, "A")}`,
        `Ergebnis: **t = ${mitEinheit(t, 1, "h")}**`
      ],
      typischeFehler: [
        { wert: q * i, hinweis: "Prüfe, wie du die Formel umgestellt hast (t = Q / I)." }
      ],
      merke: "In der Praxis startet der Motor deutlich früher nicht mehr, da die Kaltstartleistung stark sinkt."
    };
  }

  // Stufe 3: Ladezeit mit Ladefaktor 1,1 oder 1,2
  const qNenn = waehle([50, 60, 70, 74, 80, 95]);
  const entladeProzent = waehle([40, 50, 60, 75]);
  const faktor = waehle([1.1, 1.2]);
  const iLade = waehle([4, 5, 6, 8]);
  const qNach = qNenn * (entladeProzent / 100);
  const tLade = (qNach * faktor) / iLade;

  return {
    text: `Eine ${mitEinheit(qNenn, 0, "Ah")}-Batterie ist zu ${entladeProzent} % entladen und wird mit ${mitEinheit(iLade, 0, "A")} geladen. Berechne die Ladezeit bei einem Ladefaktor von ${mitEinheit(faktor, 1, "")}.`,
    gegeben: [
      { zeichen: "Q_Nenn", wert: qNenn, einheit: "Ah" },
      { zeichen: "Entladung", wert: entladeProzent, einheit: "%" },
      { zeichen: "k", wert: faktor, einheit: "" },
      { zeichen: "I_Lade", wert: iLade, einheit: "A" }
    ],
    gesucht: { zeichen: "t_Lade", einheit: "h", name: "Ladezeit" },
    loesung: tLade,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `Nachzuladende Kapazität: **Q_nach = ${qNenn} Ah · ${formatiere(entladeProzent / 100, 2)} = ${mitEinheit(qNach, 1, "Ah")}**`,
      `Mit Ladefaktor: **Q_Lade = Q_nach · k** = ${mitEinheit(qNach, 1, "Ah")} · ${mitEinheit(faktor, 1, "")} = **${mitEinheit(qNach * faktor, 2, "Ah")}**`,
      `Ladezeit: **t_Lade = Q_Lade / I_Lade** = ${mitEinheit(qNach * faktor, 2, "Ah")} / ${mitEinheit(iLade, 0, "A")}`,
      `Ergebnis: **t_Lade = ${mitEinheit(tLade, 1, "h")}**`
    ],
    typischeFehler: [
      { wert: qNach / iLade, hinweis: "Den Ladefaktor für die Ladeverluste nicht vergessen!" },
      {
        wert: (qNenn * faktor) / iLade,
        hinweis: "Nur der entladene Anteil muss nachgeladen werden, nicht die volle Nennkapazität."
      }
    ],
    merke: "Faustregel für schonendes Normalladen: Ladestrom ≈ 10 % der Nennkapazität (Q / 10 h)."
  };
}
