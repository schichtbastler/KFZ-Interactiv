import {
  formatiere,
  zufallsZahl,
  waehle,
  mitEinheit,
  normalisiereStufe
} from "../zufall.js";

/**
 * 7. Hydraulik & Bremsdruck (p = F / A, A = π·d²/4, Kraftübersetzung)
 */
export function erzeugeHydraulik(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const f = zufallsZahl(800, 3200, 100);
    const a = zufallsZahl(2.5, 6.0, 0.5);
    const pNcm2 = f / a;
    const pBar = pNcm2 / 10;
    return {
      text: `Auf einen Hauptbremszylinder mit der Kolbenfläche ${mitEinheit(a, 1, "cm²")} wirkt eine Kraft von ${mitEinheit(f, 0, "N")}. Berechne den entstehenden Bremsdruck in bar.`,
      gegeben: [
        { zeichen: "F", wert: f, einheit: "N" },
        { zeichen: "A", wert: a, einheit: "cm²" }
      ],
      gesucht: { zeichen: "p", einheit: "bar", name: "Bremsdruck" },
      loesung: pBar,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Formel: **p = F / A** = ${mitEinheit(f, 0, "N")} / ${mitEinheit(a, 1, "cm²")} = **${mitEinheit(pNcm2, 1, "N/cm²")}**`,
        "2. Umrechnen: **1 bar = 10 N/cm²**",
        `Ergebnis: **p = ${mitEinheit(pBar, 1, "bar")}**`
      ],
      typischeFehler: [
        { wert: pNcm2, hinweis: "Prüfe die Einheit: 10 N/cm² entsprechen 1 bar (durch 10 teilen)." }
      ],
      merke: "Bei einer Vollbremsung entstehen in modernen Pkw-Bremsanlagen Drücke von 80 bis über 120 bar."
    };
  }

  if (s === 2) {
    const pBar = zufallsZahl(40, 100, 5);
    const dMm = waehle([38, 42, 48, 52, 54, 57, 60]);
    const aMm2 = (Math.PI * dMm * dMm) / 4;
    const pNmm2 = pBar * 0.1;
    const f = pNmm2 * aMm2;
    return {
      text: `In einem Bremssattel (Kolbendurchmesser d = ${mitEinheit(dMm, 0, "mm")}) herrscht ein Bremsdruck von ${mitEinheit(pBar, 0, "bar")}. Berechne die Spannkraft F des Bremskolbens in N.`,
      gegeben: [
        { zeichen: "p", wert: pBar, einheit: "bar" },
        { zeichen: "d", wert: dMm, einheit: "mm" }
      ],
      gesucht: { zeichen: "F", einheit: "N", name: "Kolbenkraft" },
      loesung: f,
      stellen: 0,
      toleranzProzent: 1,
      schritte: [
        `1. Kolbenfläche: **A = π · d² / 4** = π · (${dMm} mm)² / 4 = **${mitEinheit(aMm2, 1, "mm²")}**`,
        `2. Druck umrechnen: ${mitEinheit(pBar, 0, "bar")} = **${mitEinheit(pNmm2, 1, "N/mm²")}** (1 bar = 0,1 N/mm²)`,
        `3. Formel umstellen: **F = p · A** = ${mitEinheit(pNmm2, 1, "N/mm²")} · ${mitEinheit(aMm2, 1, "mm²")}`,
        `Ergebnis: **F = ${mitEinheit(f, 0, "N")}**`
      ],
      typischeFehler: [
        { wert: pBar * aMm2, hinweis: "Prüfe die Einheiten: 1 bar = 0,1 N/mm² (nicht 1 N/mm²)." }
      ],
      merke: "Eine Kolbenkraft von 15.000 N entspricht ungefähr der Gewichtskraft von 1,5 Tonnen auf einen einzelnen Bremsbelag."
    };
  }

  // Stufe 3: Kraftübersetzung Hauptzylinder -> Bremskolben
  const d1 = waehle([19, 20, 22, 24]);
  const d2 = waehle([42, 48, 52, 54, 57, 60]);
  const f1 = zufallsZahl(1200, 2800, 100);
  const a1 = (Math.PI * d1 * d1) / 4;
  const a2 = (Math.PI * d2 * d2) / 4;
  const f2 = (f1 * a2) / a1;

  return {
    text: `Der Hauptbremszylinder (d₁ = ${mitEinheit(d1, 0, "mm")}) wird mit F₁ = ${mitEinheit(f1, 0, "N")} betätigt. Welche Kolbenkraft F₂ wirkt an einem Radbremskolben mit d₂ = ${mitEinheit(d2, 0, "mm")}?`,
    gegeben: [
      { zeichen: "F₁", wert: f1, einheit: "N" },
      { zeichen: "d₁", wert: d1, einheit: "mm" },
      { zeichen: "d₂", wert: d2, einheit: "mm" }
    ],
    gesucht: { zeichen: "F₂", einheit: "N", name: "Radkolbenkraft" },
    loesung: f2,
    stellen: 0,
    toleranzProzent: 1,
    schritte: [
      `1. Fläche Hauptzylinder: **A₁ = π · d₁² / 4** = **${mitEinheit(a1, 1, "mm²")}**`,
      `2. Fläche Radkolben: **A₂ = π · d₂² / 4** = **${mitEinheit(a2, 1, "mm²")}**`,
      `3. Kraftübersetzung: **F₂ = F₁ · A₂ / A₁** = ${mitEinheit(f1, 0, "N")} · ${mitEinheit(a2, 1, "mm²")} / ${mitEinheit(a1, 1, "mm²")}`,
      `Ergebnis: **F₂ = ${mitEinheit(f2, 0, "N")}**`
    ],
    typischeFehler: [
      { wert: (f1 * d2) / d1, hinweis: "Die Fläche wächst mit dem Quadrat des Durchmessers (d₂² / d₁², nicht d₂ / d₁)!" }
    ],
    merke: "Nach dem Pascalschen Gesetz ist der Druck in der gesamten Hydraulik gleich – doppelter Durchmesser bringt vierfache Kraft."
  };
}

/**
 * 8. Hebelgesetz (F1 · l1 = F2 · l2)
 */
export function erzeugeHebel(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const f1 = zufallsZahl(120, 320, 20);
    const l1 = zufallsZahl(200, 320, 20);
    const l2 = zufallsZahl(40, 80, 10);
    const f2 = (f1 * l1) / l2;
    return {
      text: `Ein Bremspedal hat die Hebelarme l₁ = ${mitEinheit(l1, 0, "mm")} und l₂ = ${mitEinheit(l2, 0, "mm")}. Der Fahrer tritt mit F₁ = ${mitEinheit(f1, 0, "N")}. Berechne die Kraft F₂ an der Druckstange.`,
      gegeben: [
        { zeichen: "F₁", wert: f1, einheit: "N" },
        { zeichen: "l₁", wert: l1, einheit: "mm" },
        { zeichen: "l₂", wert: l2, einheit: "mm" }
      ],
      gesucht: { zeichen: "F₂", einheit: "N", name: "Druckstangenkraft" },
      loesung: f2,
      stellen: 0,
      toleranzProzent: 1,
      schritte: [
        "Formel: **F₁ · l₁ = F₂ · l₂**",
        "Umstellen: **F₂ = (F₁ · l₁) / l₂**",
        `Einsetzen: F₂ = (${mitEinheit(f1, 0, "N")} · ${mitEinheit(l1, 0, "mm")}) / ${mitEinheit(l2, 0, "mm")}`,
        `Ergebnis: **F₂ = ${mitEinheit(f2, 0, "N")}**`
      ],
      typischeFehler: [
        { wert: (f1 * l2) / l1, hinweis: "Prüfe das Umstellen: Der längere Hebelarm verstärkt die Kraft (F₂ > F₁)." }
      ],
      merke: "Was man am Hebel an Kraft gewinnt, muss man an Weg zulegen (Goldene Regel der Mechanik)."
    };
  }

  if (s === 2) {
    const f2 = zufallsZahl(900, 1800, 100);
    const l1Cm = zufallsZahl(24, 36, 2);
    const l2Mm = zufallsZahl(45, 75, 5);
    const l1Mm = l1Cm * 10;
    const f1 = (f2 * l2Mm) / l1Mm;
    return {
      text: `Am Handbremshebel (l₁ = ${mitEinheit(l1Cm, 0, "cm")}, l₂ = ${mitEinheit(l2Mm, 0, "mm")}) soll eine Seilkraft von F₂ = ${mitEinheit(f2, 0, "N")} erreicht werden. Welche Handkraft F₁ ist nötig?`,
      gegeben: [
        { zeichen: "F₂", wert: f2, einheit: "N" },
        { zeichen: "l₁", wert: l1Cm, einheit: "cm" },
        { zeichen: "l₂", wert: l2Mm, einheit: "mm" }
      ],
      gesucht: { zeichen: "F₁", einheit: "N", name: "Handkraft" },
      loesung: f1,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Gleiche Einheit herstellen: l₁ = ${mitEinheit(l1Cm, 0, "cm")} = **${mitEinheit(l1Mm, 0, "mm")}**`,
        "2. Formel umstellen: **F₁ = (F₂ · l₂) / l₁**",
        `3. Einsetzen: F₁ = (${mitEinheit(f2, 0, "N")} · ${mitEinheit(l2Mm, 0, "mm")}) / ${mitEinheit(l1Mm, 0, "mm")}`,
        `Ergebnis: **F₁ = ${mitEinheit(f1, 1, "N")}**`
      ],
      typischeFehler: [
        { wert: (f2 * l2Mm) / l1Cm, hinweis: "Prüfe die Einheiten: cm und mm vor dem Rechnen angleichen!" }
      ],
      merke: "Im Hebelgesetz kürzen sich die Längeneinheiten nur dann weg, wenn l₁ und l₂ in derselben Einheit stehen."
    };
  }

  // Stufe 3: Bremspedal + Bremskraftverstärker
  const fFuss = zufallsZahl(140, 260, 20);
  const l1 = zufallsZahl(220, 300, 20);
  const l2 = zufallsZahl(50, 75, 5);
  const faktor = waehle([3, 3.5, 4, 4.5]);
  const fPedal = (fFuss * l1) / l2;
  const fGes = fPedal * faktor;

  return {
    text: `Ein Bremspedal (l₁ = ${mitEinheit(l1, 0, "mm")}, l₂ = ${mitEinheit(l2, 0, "mm")}) wird mit F₁ = ${mitEinheit(fFuss, 0, "N")} getreten. Der Bremskraftverstärker verstärkt die Pedalkraft um den Faktor ${mitEinheit(faktor, 1, "")}. Welche Gesamtkraft wirkt auf den Hauptbremszylinder?`,
    gegeben: [
      { zeichen: "F₁", wert: fFuss, einheit: "N" },
      { zeichen: "l₁", wert: l1, einheit: "mm" },
      { zeichen: "l₂", wert: l2, einheit: "mm" },
      { zeichen: "i_BKV", wert: faktor, einheit: "" }
    ],
    gesucht: { zeichen: "F_ges", einheit: "N", name: "Kraft am Hauptbremszylinder" },
    loesung: fGes,
    stellen: 0,
    toleranzProzent: 1,
    schritte: [
      `1. Pedalkraft: **F₂ = (F₁ · l₁) / l₂** = (${mitEinheit(fFuss, 0, "N")} · ${mitEinheit(l1, 0, "mm")}) / ${mitEinheit(l2, 0, "mm")} = **${mitEinheit(fPedal, 1, "N")}**`,
      `2. Mit Bremskraftverstärker: **F_ges = F₂ · i_BKV** = ${mitEinheit(fPedal, 1, "N")} · ${mitEinheit(faktor, 1, "")}`,
      `Ergebnis: **F_ges = ${mitEinheit(fGes, 0, "N")}**`
    ],
    typischeFehler: [
      { wert: fPedal, hinweis: "Du hast nur die Hebelkraft berechnet – den Faktor des Bremskraftverstärkers noch berücksichtigen!" }
    ],
    merke: "Fällt der Bremskraftverstärker aus, muss der Fahrer für dieselbe Bremswirkung die drei- bis fünffache Fußkraft aufbringen."
  };
}

/**
 * 9. Drehmoment (M = F · r, Verlängerung am Drehmomentschlüssel)
 */
export function erzeugeDrehmoment(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const f = zufallsZahl(120, 320, 20);
    const r = zufallsZahl(0.25, 0.55, 0.05);
    const m = f * r;
    return {
      text: `Auf einen Schraubenschlüssel mit dem wirksamen Hebelarm r = ${mitEinheit(r, 2, "m")} wirkt senkrecht eine Handkraft von F = ${mitEinheit(f, 0, "N")}. Berechne das Drehmoment M.`,
      gegeben: [
        { zeichen: "F", wert: f, einheit: "N" },
        { zeichen: "r", wert: r, einheit: "m" }
      ],
      gesucht: { zeichen: "M", einheit: "Nm", name: "Drehmoment" },
      loesung: m,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **M = F · r**",
        `Einsetzen: M = ${mitEinheit(f, 0, "N")} · ${mitEinheit(r, 2, "m")}`,
        `Ergebnis: **M = ${mitEinheit(m, 1, "Nm")}**`
      ],
      typischeFehler: [
        { wert: f / r, hinweis: "Prüfe die Formel: Drehmoment ist Kraft mal Hebelarm (M = F · r)." }
      ],
      merke: "Ein Drehmoment von 1 Nm entsteht, wenn 1 N Kraft an einem 1 m langen Hebelarm angreift."
    };
  }

  if (s === 2) {
    const m = waehle([90, 110, 120, 130, 140, 160]);
    const rCm = zufallsZahl(35, 55, 5);
    const rM = rCm / 100;
    const f = m / rM;
    return {
      text: `Eine Radschraube soll mit ${mitEinheit(m, 0, "Nm")} angezogen werden. Der Drehmomentschlüssel hat einen Hebelarm von ${mitEinheit(rCm, 0, "cm")}. Berechne die nötige Handkraft F.`,
      gegeben: [
        { zeichen: "M", wert: m, einheit: "Nm" },
        { zeichen: "r", wert: rCm, einheit: "cm" }
      ],
      gesucht: { zeichen: "F", einheit: "N", name: "Handkraft" },
      loesung: f,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Hebelarm umrechnen: r = ${mitEinheit(rCm, 0, "cm")} = **${mitEinheit(rM, 2, "m")}**`,
        "2. Formel umstellen: **F = M / r**",
        `3. Einsetzen: F = ${mitEinheit(m, 0, "Nm")} / ${mitEinheit(rM, 2, "m")}`,
        `Ergebnis: **F = ${mitEinheit(f, 1, "N")}**`
      ],
      typischeFehler: [
        { wert: m / rCm, hinweis: "Prüfe die Einheiten: cm zuerst in m umrechnen (÷ 100)." }
      ],
      merke: "Drehmomentschlüssel immer genau an der markierten Griffmitte anfassen, sonst stimmt der wirksame Hebelarm nicht."
    };
  }

  // Stufe 3: Drehmomentschlüssel mit geradem Verlängerungsadapter (Krähenfuß)
  const mSoll = waehle([40, 50, 60, 80, 100, 120]);
  const lSchluessel = waehle([30, 35, 40, 45]);
  const lAdapter = waehle([5, 6, 8, 10]);
  const lGes = lSchluessel + lAdapter;
  const mEin = (mSoll * lSchluessel) / lGes;

  return {
    text: `Eine schwer zugängliche Verschraubung soll mit M_soll = ${mitEinheit(mSoll, 0, "Nm")} angezogen werden. Am Drehmomentschlüssel (l_S = ${mitEinheit(lSchluessel, 0, "cm")}) wird ein gerader Krähenfuß-Adapter (l_V = ${mitEinheit(lAdapter, 0, "cm")}) aufgesteckt. Welches Drehmoment M_ein musst du am Schlüssel einstellen?`,
    gegeben: [
      { zeichen: "M_soll", wert: mSoll, einheit: "Nm" },
      { zeichen: "l_S", wert: lSchluessel, einheit: "cm" },
      { zeichen: "l_V", wert: lAdapter, einheit: "cm" }
    ],
    gesucht: { zeichen: "M_ein", einheit: "Nm", name: "Einstellwert am Schlüssel" },
    loesung: mEin,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `1. Gesamthebelarm: **l_ges = l_S + l_V** = ${lSchluessel} cm + ${lAdapter} cm = **${lGes} cm**`,
      "2. Umrechnungsformel: **M_ein = M_soll · l_S / (l_S + l_V)**",
      `3. Einsetzen: M_ein = ${mitEinheit(mSoll, 0, "Nm")} · ${lSchluessel} cm / ${lGes} cm`,
      `Ergebnis: **M_ein = ${mitEinheit(mEin, 1, "Nm")}**`
    ],
    typischeFehler: [
      { wert: (mSoll * lGes) / lSchluessel, hinweis: "Durch die Verlängerung wirkt an der Schraube MEHR Moment – am Schlüssel musst du daher WENIGER einstellen!" }
    ],
    merke: "Wird der Krähenfuß im 90°-Winkel zum Schlüssel angesetzt, bleibt der wirksame Hebelarm unverändert (keine Umrechnung nötig)."
  };
}

/**
 * 10. Übersetzung & Antrieb
 */
export function erzeugeUebersetzung(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const z1 = zufallsZahl(16, 30, 2);
    const z2 = zufallsZahl(36, 68, 2);
    const i = z2 / z1;
    return {
      text: `In einem Schaltgetriebe treibt ein Zahnrad mit z₁ = ${z1} Zähnen ein Zahnrad mit z₂ = ${z2} Zähnen an. Berechne das Übersetzungsverhältnis i.`,
      gegeben: [
        { zeichen: "z₁", wert: z1, einheit: "" },
        { zeichen: "z₂", wert: z2, einheit: "" }
      ],
      gesucht: { zeichen: "i", einheit: "", name: "Übersetzungsverhältnis" },
      loesung: i,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **i = z₂ / z₁**",
        `Einsetzen: i = ${z2} / ${z1}`,
        `Ergebnis: **i = ${mitEinheit(i, 2, "")}**`
      ],
      typischeFehler: [
        { wert: z1 / z2, hinweis: "Prüfe die Formel: getriebene Zähne durch treibende Zähne (i = z₂ / z₁)." }
      ],
      merke: "i > 1 bedeutet Übersetzung ins Langsame (Drehmoment steigt, Drehzahl sinkt)."
    };
  }

  if (s === 2) {
    const iGang = waehle([3.45, 2.1, 1.45, 1.05, 0.82]);
    const iAchse = waehle([3.38, 3.65, 3.92, 4.11]);
    const nMotor = zufallsZahl(1800, 4200, 200);
    const iGes = iGang * iAchse;
    const nRad = nMotor / iGes;
    return {
      text: `Ein Motor dreht mit n₁ = ${mitEinheit(nMotor, 0, "1/min")}. Die Gangübersetzung beträgt i_G = ${mitEinheit(iGang, 2, "")}, die Achsübersetzung i_A = ${mitEinheit(iAchse, 2, "")}. Berechne die Raddrehzahl n_Rad.`,
      gegeben: [
        { zeichen: "n₁", wert: nMotor, einheit: "1/min" },
        { zeichen: "i_G", wert: iGang, einheit: "" },
        { zeichen: "i_A", wert: iAchse, einheit: "" }
      ],
      gesucht: { zeichen: "n_Rad", einheit: "1/min", name: "Raddrehzahl" },
      loesung: nRad,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Gesamtübersetzung: **i_ges = i_G · i_A** = ${mitEinheit(iGang, 2, "")} · ${mitEinheit(iAchse, 2, "")} = **${mitEinheit(iGes, 2, "")}**`,
        `2. Raddrehzahl: **n_Rad = n₁ / i_ges** = ${mitEinheit(nMotor, 0, "1/min")} / ${mitEinheit(iGes, 2, "")}`,
        `Ergebnis: **n_Rad = ${mitEinheit(nRad, 1, "1/min")}**`
      ],
      typischeFehler: [
        { wert: nMotor / (iGang + iAchse), hinweis: "Einzelübersetzungen werden multipliziert, nicht addiert (i_ges = i_G · i_A)!" }
      ],
      merke: "Gesamtübersetzungen hintereinander geschalteter Stufen werden immer multipliziert."
    };
  }

  // Stufe 3: Raddrehmoment mit Wirkungsgrad
  const mMotor = zufallsZahl(180, 360, 20);
  const iGang = waehle([3.5, 2.2, 1.5]);
  const iAchse = waehle([3.4, 3.8, 4.1]);
  const eta = waehle([0.9, 0.92, 0.94]);
  const iGes = iGang * iAchse;
  const mRad = mMotor * iGes * eta;

  return {
    text: `Ein Motor liefert M₁ = ${mitEinheit(mMotor, 0, "Nm")}. Im gewählten Gang ist i_G = ${mitEinheit(iGang, 1, "")} und i_A = ${mitEinheit(iAchse, 1, "")}. Der Antriebsstrang hat einen Wirkungsgrad von η = ${mitEinheit(eta, 2, "")}. Berechne das Gesamtdrehmoment M₂ an der Antriebsachse.`,
    gegeben: [
      { zeichen: "M₁", wert: mMotor, einheit: "Nm" },
      { zeichen: "i_G", wert: iGang, einheit: "" },
      { zeichen: "i_A", wert: iAchse, einheit: "" },
      { zeichen: "η", wert: eta, einheit: "" }
    ],
    gesucht: { zeichen: "M₂", einheit: "Nm", name: "Achsdrehmoment" },
    loesung: mRad,
    stellen: 0,
    toleranzProzent: 1,
    schritte: [
      `1. Gesamtübersetzung: **i_ges = i_G · i_A** = ${mitEinheit(iGang, 1, "")} · ${mitEinheit(iAchse, 1, "")} = **${mitEinheit(iGes, 2, "")}**`,
      `2. Achsdrehmoment: **M₂ = M₁ · i_ges · η** = ${mitEinheit(mMotor, 0, "Nm")} · ${mitEinheit(iGes, 2, "")} · ${mitEinheit(eta, 2, "")}`,
      `Ergebnis: **M₂ = ${mitEinheit(mRad, 0, "Nm")}**`
    ],
    typischeFehler: [
      { wert: mMotor * iGes, hinweis: "Den Wirkungsgrad η nicht vergessen (Reibungsverluste in Getriebe und Achsantrieb)." }
    ],
    merke: "Im 1. Gang vervielfacht das Getriebe das Motordrehmoment oft um mehr als das Zwölffache zum Anfahren."
  };
}

/**
 * 11. Geschwindigkeit & Weg
 */
export function erzeugeGeschwindigkeit(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const t = zufallsZahl(1.5, 4.5, 0.5);
    const v = zufallsZahl(60, 120, 10);
    const strecke = v * t;
    return {
      text: `Ein Fahrzeug legt bei einer Probefahrt ${mitEinheit(strecke, 0, "km")} in ${mitEinheit(t, 1, "h")} zurück. Berechne die Durchschnittsgeschwindigkeit v in km/h.`,
      gegeben: [
        { zeichen: "s", wert: strecke, einheit: "km" },
        { zeichen: "t", wert: t, einheit: "h" }
      ],
      gesucht: { zeichen: "v", einheit: "km/h", name: "Geschwindigkeit" },
      loesung: v,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        "Formel: **v = s / t**",
        `Einsetzen: v = ${mitEinheit(strecke, 0, "km")} / ${mitEinheit(t, 1, "h")}`,
        `Ergebnis: **v = ${mitEinheit(v, 1, "km/h")}**`
      ],
      merke: "Durchschnittsgeschwindigkeit ist Gesamtstrecke geteilt durch Gesamtzeit."
    };
  }

  if (s === 2) {
    const vKmh = waehle([36, 50, 72, 90, 100, 108, 126, 130]);
    const tReak = waehle([0.8, 1.0, 1.2]);
    const vMs = vKmh / 3.6;
    const sReak = vMs * tReak;
    return {
      text: `Ein Pkw fährt mit ${mitEinheit(vKmh, 0, "km/h")}. Welchen Reaktionsweg s legt das Fahrzeug während einer Reaktionszeit von ${mitEinheit(tReak, 1, "s")} zurück?`,
      gegeben: [
        { zeichen: "v", wert: vKmh, einheit: "km/h" },
        { zeichen: "t", wert: tReak, einheit: "s" }
      ],
      gesucht: { zeichen: "s", einheit: "m", name: "Reaktionsweg" },
      loesung: sReak,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Umrechnen: **v = ${vKmh} km/h ÷ 3,6 = ${mitEinheit(vMs, 2, "m/s")}**`,
        `2. Weg: **s = v · t** = ${mitEinheit(vMs, 2, "m/s")} · ${mitEinheit(tReak, 1, "s")}`,
        `Ergebnis: **s = ${mitEinheit(sReak, 1, "m")}**`
      ],
      typischeFehler: [
        { wert: vKmh * tReak, hinweis: "Geschwindigkeit zuerst von km/h in m/s umrechnen (÷ 3,6)!" },
        // nur sinnvoll, wenn t ≠ 1 s – sonst wäre der „Fehler“ die richtige Lösung (Claude)
        ...(tReak !== 1 ? [{ wert: vMs, hinweis: "Du hast nur v in m/s berechnet – noch mit der Zeit t multiplizieren." }] : [])
      ],
      merke: "Faustregel aus der Fahrschule: Reaktionsweg in m ≈ (v in km/h ÷ 10) · 3 – das entspricht etwa 1 s Reaktionszeit. In dieser Zeit fährt das Auto ungebremst weiter."
    };
  }

  // Stufe 3: Fahrzeuggeschwindigkeit aus Raddrehzahl und Abrollumfang
  const umfangMm = zufallsZahl(1850, 2150, 50);
  const nRad = zufallsZahl(450, 1100, 50);
  const umfangM = umfangMm / 1000;
  const vKmh = (umfangM * nRad * 60) / 1000;

  return {
    text: `Ein Rad mit dem Abrollumfang U = ${mitEinheit(umfangMm, 0, "mm")} dreht sich mit n_Rad = ${mitEinheit(nRad, 0, "1/min")}. Berechne die Fahrzeuggeschwindigkeit v in km/h.`,
    gegeben: [
      { zeichen: "U", wert: umfangMm, einheit: "mm" },
      { zeichen: "n_Rad", wert: nRad, einheit: "1/min" }
    ],
    gesucht: { zeichen: "v", einheit: "km/h", name: "Fahrzeuggeschwindigkeit" },
    loesung: vKmh,
    stellen: 1,
    toleranzProzent: 1,
    schritte: [
      `1. Umfang in Meter: U = ${mitEinheit(umfangMm, 0, "mm")} = **${mitEinheit(umfangM, 2, "m")}**`,
      `2. Weg pro Minute: s_min = U · n_Rad = ${mitEinheit(umfangM, 2, "m")} · ${nRad} 1/min = **${mitEinheit(umfangM * nRad, 1, "m/min")}**`,
      `3. Umrechnen in km/h: **v = (U · n_Rad · 60) / 1000**`,
      `Ergebnis: **v = ${mitEinheit(vKmh, 1, "km/h")}**`
    ],
    typischeFehler: [
      { wert: (umfangM * nRad) / 60, hinweis: "Das ist die Geschwindigkeit in m/s – noch mal 3,6 für km/h!" }
    ],
    merke: "ABS-Raddrehzahlsensoren liefern dem Kombiinstrument genau über diesen Zusammenhang das Geschwindigkeitssignal."
  };
}

/**
 * 12. Reifenmaße & Abrollumfang
 */
export function erzeugeReifen(stufe = 1) {
  const s = normalisiereStufe(stufe);
  const reifen = waehle([
    { b: 185, q: 65, zoll: 15 },
    { b: 195, q: 65, zoll: 15 },
    { b: 205, q: 55, zoll: 16 },
    { b: 205, q: 60, zoll: 16 },
    { b: 215, q: 55, zoll: 17 },
    { b: 225, q: 45, zoll: 17 },
    { b: 225, q: 40, zoll: 18 },
    { b: 235, q: 45, zoll: 18 }
  ]);
  const bezeichnung = `${reifen.b}/${reifen.q} R${reifen.zoll}`;
  const flanke = (reifen.b * reifen.q) / 100;
  const felgeMm = reifen.zoll * 25.4;
  const durchmesser = felgeMm + 2 * flanke;
  const umfang = Math.PI * durchmesser;

  if (s === 1) {
    return {
      text: `Berechne die Flankenhöhe H eines Reifens der Größe **${bezeichnung}** in mm.`,
      gegeben: [
        { zeichen: "B", wert: reifen.b, einheit: "mm" },
        { zeichen: "H/B", wert: reifen.q, einheit: "%" }
      ],
      gesucht: { zeichen: "H", einheit: "mm", name: "Flankenhöhe" },
      loesung: flanke,
      stellen: 2,
      toleranzProzent: 1,
      schritte: [
        "Formel: **H = B · (H/B) / 100**",
        `Einsetzen: H = ${mitEinheit(reifen.b, 0, "mm")} · ${reifen.q} / 100`,
        `Ergebnis: **H = ${mitEinheit(flanke, 2, "mm")}**`
      ],
      merke: `Die zweite Zahl (${reifen.q}) ist keine Millimeterangabe, sondern das prozentuale Verhältnis von Höhe zu Breite.`
    };
  }

  if (s === 2) {
    return {
      text: `Berechne den theoretischen Außendurchmesser d eines Reifens der Größe **${bezeichnung}** in mm (1 Zoll = 25,4 mm).`,
      gegeben: [
        { zeichen: "B", wert: reifen.b, einheit: "mm" },
        { zeichen: "H/B", wert: reifen.q, einheit: "%" },
        { zeichen: "d_Felge", wert: reifen.zoll, einheit: "Zoll" }
      ],
      gesucht: { zeichen: "d", einheit: "mm", name: "Außendurchmesser" },
      loesung: durchmesser,
      stellen: 1,
      toleranzProzent: 1,
      schritte: [
        `1. Flankenhöhe: **H = ${reifen.b} mm · ${formatiere(reifen.q / 100, 2)} = ${mitEinheit(flanke, 2, "mm")}**`,
        `2. Felgendurchmesser: **d_Felge = ${reifen.zoll} · 25,4 mm = ${mitEinheit(felgeMm, 1, "mm")}**`,
        `3. Außendurchmesser (2 Flanken!): **d = d_Felge + 2 · H** = ${mitEinheit(felgeMm, 1, "mm")} + 2 · ${mitEinheit(flanke, 2, "mm")}`,
        `Ergebnis: **d = ${mitEinheit(durchmesser, 1, "mm")}**`
      ],
      typischeFehler: [
        { wert: felgeMm + flanke, hinweis: "Der Reifen hat oben UND unten eine Flanke: d = d_Felge + 2 · H!" }
      ],
      merke: "Bei einer Umrüstung auf größere Felgen muss das Querschnittsverhältnis sinken, damit der Außendurchmesser fast gleich bleibt."
    };
  }

  // Stufe 3: Abrollumfang in mm
  return {
    text: `Berechne den theoretischen Abrollumfang U eines Reifens der Größe **${bezeichnung}** in mm (1 Zoll = 25,4 mm).`,
    gegeben: [
      { zeichen: "B", wert: reifen.b, einheit: "mm" },
      { zeichen: "H/B", wert: reifen.q, einheit: "%" },
      { zeichen: "d_Felge", wert: reifen.zoll, einheit: "Zoll" }
    ],
    gesucht: { zeichen: "U", einheit: "mm", name: "Abrollumfang" },
    loesung: umfang,
    stellen: 0,
    toleranzProzent: 1,
    schritte: [
      `1. Flankenhöhe: **H = ${reifen.b} mm · ${formatiere(reifen.q / 100, 2)} = ${mitEinheit(flanke, 2, "mm")}**`,
      `2. Felgendurchmesser: **d_Felge = ${reifen.zoll} · 25,4 mm = ${mitEinheit(felgeMm, 1, "mm")}**`,
      `3. Außendurchmesser: **d = d_Felge + 2 · H = ${mitEinheit(durchmesser, 1, "mm")}**`,
      `4. Abrollumfang: **U = π · d** = π · ${mitEinheit(durchmesser, 1, "mm")}`,
      `Ergebnis: **U = ${mitEinheit(umfang, 0, "mm")}**`
    ],
    typischeFehler: [
      { wert: Math.PI * (felgeMm + flanke), hinweis: "Beim Außendurchmesser beide Flanken addieren: d = d_Felge + 2 · H!" },
      { wert: umfang / 1000, hinweis: "Das Ergebnis ist in mm gefragt (nicht in Metern)." }
    ],
    merke: "Der dynamische Abrollumfang liegt unter Last durch die Reifenabplattung etwa 2–3 % unter dem theoretischen Wert."
  };
}
