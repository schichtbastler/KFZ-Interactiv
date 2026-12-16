import {
  zufallsZahl,
  waehle,
  runde,
  mitEinheit,
  normalisiereStufe
} from "../zufall.js";

/**
 * 17. Prozentrechnung (Rabatt, Aufschlag, Grundwert/Prozentwert/Prozentsatz)
 */
export function erzeugeProzent(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const grundwert = zufallsZahl(80, 640, 20);
    const prozent = waehle([5, 8, 10, 12, 15, 20]);
    const wert = (grundwert * prozent) / 100;

    return {
      text: `Auf einen Ersatzteilsatz im Wert von ${mitEinheit(grundwert, 2, "€", true)} gewährt der Großhändler ${prozent} % Rabatt. Berechne den Rabattbetrag in €.`,
      gegeben: [
        { zeichen: "G", wert: grundwert, einheit: "€" },
        { zeichen: "p", wert: prozent, einheit: "%" }
      ],
      gesucht: { zeichen: "W", einheit: "€", name: "Rabattbetrag" },
      loesung: wert,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        "Formel: **W = G · p / 100**",
        `Einsetzen: W = ${mitEinheit(grundwert, 2, "€", true)} · ${prozent} / 100`,
        `Ergebnis: **W = ${mitEinheit(wert, 2, "€", true)}**`
      ],
      typischeFehler: [
        {
          wert: grundwert - wert,
          hinweis: "Du hast den Endpreis nach Rabatt berechnet – gefragt war nur der Rabattbetrag."
        }
      ],
      merke: "Der Grundwert G entspricht immer 100 %."
    };
  }

  if (s === 2) {
    if (Math.random() < 0.5) {
      const grundwert = zufallsZahl(120, 780, 20);
      const prozent = waehle([5, 10, 12, 15, 18, 20]);
      const faktor = 1 - prozent / 100;
      const endpreis = grundwert * faktor;

      return {
        text: `Ein Satz Bremsscheiben und Beläge kostet regulär ${mitEinheit(grundwert, 2, "€", true)}. Ein Stammkunde erhält ${prozent} % Rabatt. Berechne den neuen Preis in €.`,
        gegeben: [
          { zeichen: "G", wert: grundwert, einheit: "€" },
          { zeichen: "p", wert: prozent, einheit: "%" }
        ],
        gesucht: { zeichen: "Endpreis", einheit: "€", name: "Preis nach Rabatt" },
        loesung: endpreis,
        stellen: 2,
        toleranzProzent: 0.5,
        schritte: [
          `Restprozentsatz: **100 % − ${prozent} % = ${100 - prozent} %**`,
          `Formel: **Endpreis = G · (1 − p / 100)** = ${mitEinheit(grundwert, 2, "€", true)} · ${mitEinheit(faktor, 2, "")}`,
          `Ergebnis: **${mitEinheit(endpreis, 2, "€", true)}**`
        ],
        typischeFehler: [
          {
            wert: (grundwert * prozent) / 100,
            hinweis: "Das ist nur der Rabattbetrag – ziehe ihn vom Grundwert ab."
          },
          {
            wert: grundwert * (1 + prozent / 100),
            hinweis: "Ein Rabatt wird abgezogen, nicht aufgeschlagen."
          }
        ],
        merke: "Mit dem Faktor (1 − p / 100) berechnest du den rabattierten Preis in einem Schritt."
      };
    }

    const ek = zufallsZahl(60, 420, 20);
    const aufschlag = waehle([15, 20, 25, 30, 35]);
    const faktor = 1 + aufschlag / 100;
    const vk = ek * faktor;

    return {
      text: `Ein Ersatzteil wird für ${mitEinheit(ek, 2, "€", true)} eingekauft und mit ${aufschlag} % Aufschlag weiterverkauft. Berechne den Netto-Verkaufspreis in €.`,
      gegeben: [
        { zeichen: "EK", wert: ek, einheit: "€" },
        { zeichen: "p", wert: aufschlag, einheit: "%" }
      ],
      gesucht: { zeichen: "VK", einheit: "€", name: "Verkaufspreis" },
      loesung: vk,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        `Aufschlagsfaktor: **1 + ${aufschlag} / 100 = ${mitEinheit(faktor, 2, "")}**`,
        `Einsetzen: VK = ${mitEinheit(ek, 2, "€", true)} · ${mitEinheit(faktor, 2, "")}`,
        `Ergebnis: **VK = ${mitEinheit(vk, 2, "€", true)}**`
      ],
      merke: "Bei einem Aufschlag entspricht der Endpreis (100 % + p %)."
    };
  }

  // Stufe 3: Grundwert rückwärts berechnen (Brutto -> Netto oder Endpreis -> Listenpreis)
  if (Math.random() < 0.5) {
    const nettoZiel = zufallsZahl(120, 850, 10);
    const brutto = runde(nettoZiel * 1.19, 2);
    const netto = brutto / 1.19;

    return {
      text: `Auf einer Quittung steht ein Bruttobetrag von ${mitEinheit(brutto, 2, "€", true)} (inkl. 19 % MwSt). Berechne den Nettobetrag in €.`,
      gegeben: [
        { zeichen: "Brutto", wert: brutto, einheit: "€" },
        { zeichen: "MwSt", wert: 19, einheit: "%" }
      ],
      gesucht: { zeichen: "Netto", einheit: "€", name: "Nettobetrag" },
      loesung: netto,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        "Brutto entspricht **119 %** (100 % Netto + 19 % MwSt)",
        "Formel: **Netto = Brutto / 1,19**",
        `Einsetzen: Netto = ${mitEinheit(brutto, 2, "€", true)} / 1,19`,
        `Ergebnis: **Netto = ${mitEinheit(netto, 2, "€", true)}**`
      ],
      typischeFehler: [
        {
          wert: brutto * 0.81,
          hinweis: "Achtung Prüfungsfalle: Brutto sind 119 %, nicht 100 % – teile durch 1,19 statt × 0,81."
        }
      ],
      merke: "Aus Brutto wird Netto immer durch ÷ 1,19 berechnet, niemals durch − 19 %."
    };
  }

  const listenZiel = zufallsZahl(150, 750, 25);
  const rabatt = waehle([10, 15, 20, 25]);
  const faktor = 1 - rabatt / 100;
  const gezahlt = runde(listenZiel * faktor, 2);
  const listenpreis = gezahlt / faktor;

  return {
    text: `Nach Abzug von ${rabatt} % Rabatt zahlt ein Kunde ${mitEinheit(gezahlt, 2, "€", true)} für ein Diagnosegerät. Wie hoch war der ursprüngliche Listenpreis in €?`,
    gegeben: [
      { zeichen: "Endpreis", wert: gezahlt, einheit: "€" },
      { zeichen: "Rabatt", wert: rabatt, einheit: "%" }
    ],
    gesucht: { zeichen: "G", einheit: "€", name: "Listenpreis" },
    loesung: listenpreis,
    stellen: 2,
    toleranzProzent: 0.5,
    schritte: [
      `Der gezahlte Betrag entspricht **${100 - rabatt} %** des Listenpreises`,
      "Formel umstellen: **G = Endpreis / (1 − p / 100)**",
      `Einsetzen: G = ${mitEinheit(gezahlt, 2, "€", true)} / ${mitEinheit(faktor, 2, "")}`,
      `Ergebnis: **G = ${mitEinheit(listenpreis, 2, "€", true)}**`
    ],
    typischeFehler: [
      {
        wert: gezahlt * (1 + rabatt / 100),
        hinweis: "Rabatt rückwärts rechnen geht nicht mit + p % – teile durch (1 − p / 100)."
      }
    ],
    merke: "Prüfe beim Grundwert immer, welchem Prozentsatz der gegebene Betrag entspricht."
  };
}

/**
 * 18. Werkstattrechnung (AW, Teile, Rabatt, 19 % MwSt -> Brutto)
 */
export function erzeugeRechnung(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const netto = zufallsZahl(85, 640, 5);
    const mwst = netto * 0.19;
    const brutto = netto * 1.19;

    return {
      text: `Eine Werkstattrechnung weist eine Nettosumme von ${mitEinheit(netto, 2, "€", true)} aus. Berechne den Bruttobetrag inkl. 19 % MwSt.`,
      gegeben: [
        { zeichen: "Netto", wert: netto, einheit: "€" },
        { zeichen: "MwSt", wert: 19, einheit: "%" }
      ],
      gesucht: { zeichen: "Brutto", einheit: "€", name: "Bruttobetrag" },
      loesung: brutto,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        `Mehrwertsteuer: **MwSt = ${mitEinheit(netto, 2, "€", true)} · 0,19 = ${mitEinheit(mwst, 2, "€", true)}**`,
        `Bruttobetrag: **Brutto = Netto · 1,19** = ${mitEinheit(netto, 2, "€", true)} · 1,19`,
        `Ergebnis: **Brutto = ${mitEinheit(brutto, 2, "€", true)}**`
      ],
      typischeFehler: [
        {
          wert: mwst,
          hinweis: "Das ist nur die Mehrwertsteuer – für Brutto noch zum Netto addieren."
        }
      ],
      merke: "Auf Werkstattrechnungen werden Lohn und Teile zuerst netto addiert, am Ende kommen 19 % MwSt dazu."
    };
  }

  if (s === 2) {
    const minProAw = waehle([5, 6]);
    const aw = zufallsZahl(8, 24, 2);
    const awPreis =
      minProAw === 5
        ? zufallsZahl(8.5, 11.5, 0.5)
        : zufallsZahl(9.5, 13.5, 0.5);
    const teile = zufallsZahl(65, 320, 5);
    const lohn = aw * awPreis;
    const netto = lohn + teile;
    const brutto = netto * 1.19;

    return {
      text: `Für eine Inspektion werden ${aw} AW (1 AW = ${minProAw} Min.) zu je ${mitEinheit(awPreis, 2, "€", true)} netto sowie Ersatzteile für ${mitEinheit(teile, 2, "€", true)} netto berechnet. Berechne den Bruttobetrag inkl. 19 % MwSt.`,
      gegeben: [
        { zeichen: "AW", wert: aw, einheit: "AW" },
        { zeichen: "AW-Preis", wert: awPreis, einheit: "€" },
        { zeichen: "Teile", wert: teile, einheit: "€" }
      ],
      gesucht: { zeichen: "Brutto", einheit: "€", name: "Rechnungsbetrag brutto" },
      loesung: brutto,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        `Arbeitslohn: **${aw} AW · ${mitEinheit(awPreis, 2, "€", true)} = ${mitEinheit(lohn, 2, "€", true)}**`,
        `Nettosumme: **${mitEinheit(lohn, 2, "€", true)} + ${mitEinheit(teile, 2, "€", true)} = ${mitEinheit(netto, 2, "€", true)}**`,
        `Mit 19 % MwSt: **Brutto = ${mitEinheit(netto, 2, "€", true)} · 1,19**`,
        `Ergebnis: **Brutto = ${mitEinheit(brutto, 2, "€", true)}**`
      ],
      typischeFehler: [
        {
          wert: netto,
          hinweis: "Du hast die Nettosumme berechnet – die 19 % MwSt fehlen noch."
        }
      ],
      merke: `Bei 1 AW = ${minProAw} Min. entspricht eine Arbeitsstunde genau ${60 / minProAw} AW.`
    };
  }

  // Stufe 3: Arbeitszeit in Minuten -> AW + Teile mit Rabatt + 19 % MwSt
  const minProAw = waehle([5, 6]);
  const aw = zufallsZahl(10, 26, 2);
  const minuten = aw * minProAw;
  const awPreis =
    minProAw === 5 ? zufallsZahl(9, 12, 0.5) : zufallsZahl(10, 14, 0.5);
  const teile = zufallsZahl(120, 420, 10);
  const rabattProzent = waehle([5, 10, 15]);
  const rabattFaktor = 1 - rabattProzent / 100;

  const lohn = aw * awPreis;
  const teileNachRabatt = teile * rabattFaktor;
  const netto = lohn + teileNachRabatt;
  const brutto = netto * 1.19;

  return {
    text: `Eine Reparatur dauert ${mitEinheit(minuten, 0, "Min.")} (1 AW = ${minProAw} Min., Preis pro AW: ${mitEinheit(awPreis, 2, "€", true)} netto). Die Ersatzteile kosten ${mitEinheit(teile, 2, "€", true)} netto; auf die Ersatzteile erhält der Kunde ${rabattProzent} % Rabatt. Berechne den Bruttobetrag (inkl. 19 % MwSt).`,
    gegeben: [
      { zeichen: "Zeit", wert: minuten, einheit: "Min." },
      { zeichen: "AW-Preis", wert: awPreis, einheit: "€" },
      { zeichen: "Teile", wert: teile, einheit: "€" },
      { zeichen: "Rabatt Teile", wert: rabattProzent, einheit: "%" }
    ],
    gesucht: { zeichen: "Brutto", einheit: "€", name: "Rechnungsbetrag brutto" },
    loesung: brutto,
    stellen: 2,
    toleranzProzent: 0.5,
    schritte: [
      `Arbeitswerte: **${minuten} Min. / ${minProAw} Min. = ${aw} AW**`,
      `Arbeitslohn: **${aw} AW · ${mitEinheit(awPreis, 2, "€", true)} = ${mitEinheit(lohn, 2, "€", true)}**`,
      `Teile nach ${rabattProzent} % Rabatt: **${mitEinheit(teile, 2, "€", true)} · ${mitEinheit(rabattFaktor, 2, "")} = ${mitEinheit(teileNachRabatt, 2, "€", true)}**`,
      `Netto gesamt: **${mitEinheit(lohn, 2, "€", true)} + ${mitEinheit(teileNachRabatt, 2, "€", true)} = ${mitEinheit(netto, 2, "€", true)}**`,
      `Brutto (+ 19 % MwSt): **${mitEinheit(netto, 2, "€", true)} · 1,19 = ${mitEinheit(brutto, 2, "€", true)}**`
    ],
    typischeFehler: [
      {
        wert: netto,
        hinweis: "Du hast die Nettosumme berechnet – die 19 % MwSt noch aufschlagen."
      },
      {
        wert: (lohn + teile) * rabattFaktor * 1.19,
        hinweis: "Der Rabatt gilt hier nur auf die Ersatzteile, nicht auf den Arbeitslohn."
      }
    ],
    merke: "Prüfe immer genau, ob ein Rabatt nur für Teile oder für die gesamte Nettosumme gilt."
  };
}

/**
 * 19. Lohn & Überstunden
 */
export function erzeugeLohn(stufe = 1) {
  const s = normalisiereStufe(stufe);

  if (s === 1) {
    const stunden = zufallsZahl(148, 172, 4);
    const stundenlohn = zufallsZahl(16.5, 24.5, 0.5);
    const brutto = stunden * stundenlohn;

    return {
      text: `Ein Kfz-Mechatroniker arbeitet im Monat ${mitEinheit(stunden, 0, "h")} zu einem Stundenlohn von ${mitEinheit(stundenlohn, 2, "€/h", true)}. Berechne den Bruttolohn in €.`,
      gegeben: [
        { zeichen: "t", wert: stunden, einheit: "h" },
        { zeichen: "Lohn", wert: stundenlohn, einheit: "€/h" }
      ],
      gesucht: { zeichen: "Brutto", einheit: "€", name: "Bruttolohn" },
      loesung: brutto,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        "Formel: **Brutto = Stunden · Stundenlohn**",
        `Einsetzen: Brutto = ${mitEinheit(stunden, 0, "h")} · ${mitEinheit(stundenlohn, 2, "€/h", true)}`,
        `Ergebnis: **Brutto = ${mitEinheit(brutto, 2, "€", true)}**`
      ],
      merke: "Vom Bruttolohn werden Lohnsteuer und Arbeitnehmeranteile der Sozialversicherung abgezogen."
    };
  }

  if (s === 2) {
    const ueberstunden = zufallsZahl(4, 14, 2);
    const stundenlohn = zufallsZahl(17, 24, 1);
    const zuschlag = waehle([25, 50]);
    const faktor = 1 + zuschlag / 100;
    const stundensatzNeu = stundenlohn * faktor;
    const betrag = ueberstunden * stundensatzNeu;

    return {
      text: `Bei einem regulären Stundenlohn von ${mitEinheit(stundenlohn, 2, "€/h", true)} fallen ${mitEinheit(ueberstunden, 0, "h")} Überstunden mit ${zuschlag} % Zuschlag an. Berechne die Bruttovergütung für diese Überstunden in €.`,
      gegeben: [
        { zeichen: "t_Ü", wert: ueberstunden, einheit: "h" },
        { zeichen: "Lohn", wert: stundenlohn, einheit: "€/h" },
        { zeichen: "Zuschlag", wert: zuschlag, einheit: "%" }
      ],
      gesucht: { zeichen: "L_Ü", einheit: "€", name: "Überstundenvergütung" },
      loesung: betrag,
      stellen: 2,
      toleranzProzent: 0.5,
      schritte: [
        `Überstunden-Stundensatz: **${mitEinheit(stundenlohn, 2, "€/h", true)} · ${mitEinheit(faktor, 2, "")} = ${mitEinheit(stundensatzNeu, 2, "€/h", true)}**`,
        `Vergütung: **${mitEinheit(ueberstunden, 0, "h")} · ${mitEinheit(stundensatzNeu, 2, "€/h", true)}**`,
        `Ergebnis: **${mitEinheit(betrag, 2, "€", true)}**`
      ],
      typischeFehler: [
        {
          wert: ueberstunden * stundenlohn * (zuschlag / 100),
          hinweis: "Du hast nur den Zuschlag berechnet – der Grundlohn für die Überstunden kommt dazu."
        }
      ],
      merke: "Überstundenzuschläge werden im Tarifvertrag oder Arbeitsvertrag festgelegt."
    };
  }

  // Stufe 3: Monatlicher Gesamtbruttolohn (Normalstunden + Überstunden mit Zuschlag)
  const normalStunden = waehle([152, 160, 168]);
  const ueberStunden = zufallsZahl(6, 14, 2);
  const stundenlohn = zufallsZahl(17.5, 24.0, 0.5);
  const zuschlag = waehle([25, 50]);
  const faktor = 1 + zuschlag / 100;

  const normalLohn = normalStunden * stundenlohn;
  const ueberLohn = ueberStunden * stundenlohn * faktor;
  const gesamt = normalLohn + ueberLohn;

  return {
    text: `Ein Geselle verdient ${mitEinheit(stundenlohn, 2, "€/h", true)} brutto. Im Oktober arbeitet er ${mitEinheit(normalStunden, 0, "h")} regulär und zusätzlich ${mitEinheit(ueberStunden, 0, "h")} Überstunden mit ${zuschlag} % Zuschlag. Berechne den gesamten Bruttolohn in €.`,
    gegeben: [
      { zeichen: "t_norm", wert: normalStunden, einheit: "h" },
      { zeichen: "t_Ü", wert: ueberStunden, einheit: "h" },
      { zeichen: "Lohn", wert: stundenlohn, einheit: "€/h" },
      { zeichen: "Zuschlag", wert: zuschlag, einheit: "%" }
    ],
    gesucht: { zeichen: "Brutto", einheit: "€", name: "Gesamtbruttolohn" },
    loesung: gesamt,
    stellen: 2,
    toleranzProzent: 0.5,
    schritte: [
      `Regulärer Lohn: **${normalStunden} h · ${mitEinheit(stundenlohn, 2, "€/h", true)} = ${mitEinheit(normalLohn, 2, "€", true)}**`,
      `Überstundenlohn: **${ueberStunden} h · ${mitEinheit(stundenlohn, 2, "€/h", true)} · ${mitEinheit(faktor, 2, "")} = ${mitEinheit(ueberLohn, 2, "€", true)}**`,
      `Summe: **${mitEinheit(normalLohn, 2, "€", true)} + ${mitEinheit(ueberLohn, 2, "€", true)}**`,
      `Ergebnis: **Brutto = ${mitEinheit(gesamt, 2, "€", true)}**`
    ],
    typischeFehler: [
      {
        wert: (normalStunden + ueberStunden) * stundenlohn,
        hinweis: "Du hast den Überstundenzuschlag vergessen."
      }
    ],
    merke: "Nach dem Arbeitszeitgesetz liegt die werktägliche Arbeitszeit im Schnitt bei höchstens 8 Stunden."
  };
}

/**
 * 20. Gemischtes Umrechnen (mA/A, kΩ/Ω, mm²/cm², cm³/l, bar/kPa, Nm, km/h/m/s, min/h)
 */
export function erzeugeEinheiten(stufe = 1) {
  const s = normalisiereStufe(stufe);

  const stufe1Faelle = [
    () => {
      const mA = zufallsZahl(80, 950, 10);
      return {
        text: `Rechne den Ruhestrom **${mitEinheit(mA, 0, "mA")}** in Ampere (A) um.`,
        gegeben: [{ zeichen: "I", wert: mA, einheit: "mA" }],
        gesucht: { zeichen: "I", einheit: "A", name: "Stromstärke" },
        loesung: mA / 1000,
        stellen: 3,
        schritte: [
          "Umrechnung: **1 A = 1000 mA** (also ÷ 1000)",
          `Rechnung: ${mA} / 1000`,
          `Ergebnis: **${mitEinheit(mA / 1000, 3, "A")}**`
        ],
        merke: "Ein unauffälliger Ruhestrom beim Pkw liegt meist unter 50 mA (0,05 A)."
      };
    },
    () => {
      const kOhm = zufallsZahl(1.2, 8.6, 0.2);
      return {
        text: `Rechne den Sensorwiderstand **${mitEinheit(kOhm, 1, "kΩ")}** in Ohm (Ω) um.`,
        gegeben: [{ zeichen: "R", wert: kOhm, einheit: "kΩ" }],
        gesucht: { zeichen: "R", einheit: "Ω", name: "Widerstand" },
        loesung: kOhm * 1000,
        stellen: 0,
        schritte: [
          "Umrechnung: **1 kΩ = 1000 Ω** (also × 1000)",
          `Rechnung: ${mitEinheit(kOhm, 1, "")} · 1000`,
          `Ergebnis: **${mitEinheit(kOhm * 1000, 0, "Ω")}**`
        ],
        merke: "Der Vorsatz „kilo“ (k) steht immer für das Tausendfache."
      };
    },
    () => {
      const cm3 = zufallsZahl(1200, 3200, 50);
      return {
        text: `Rechne den Hubraum **${mitEinheit(cm3, 0, "cm³")}** in Liter (l) um.`,
        gegeben: [{ zeichen: "V", wert: cm3, einheit: "cm³" }],
        gesucht: { zeichen: "V", einheit: "l", name: "Hubraum" },
        loesung: cm3 / 1000,
        stellen: 3,
        schritte: [
          "Umrechnung: **1 l = 1000 cm³** (also ÷ 1000)",
          `Rechnung: ${cm3} / 1000`,
          `Ergebnis: **${mitEinheit(cm3 / 1000, 3, "l")}**`
        ],
        merke: "1 cm³ entspricht genau 1 Milliliter (ml)."
      };
    },
    () => {
      const bar = zufallsZahl(1.8, 3.4, 0.1);
      return {
        text: `Rechne den Reifenfülldruck **${mitEinheit(bar, 1, "bar")}** in Kilopascal (kPa) um.`,
        gegeben: [{ zeichen: "p", wert: bar, einheit: "bar" }],
        gesucht: { zeichen: "p", einheit: "kPa", name: "Druck" },
        loesung: bar * 100,
        stellen: 0,
        schritte: [
          "Umrechnung: **1 bar = 100 kPa** (also × 100)",
          `Rechnung: ${mitEinheit(bar, 1, "")} · 100`,
          `Ergebnis: **${mitEinheit(bar * 100, 0, "kPa")}**`
        ],
        merke: "RDKS-Tester zeigen den Reifendruck häufig direkt in kPa an (2,4 bar = 240 kPa)."
      };
    }
  ];

  const stufe2Faelle = [
    () => {
      const cm2 = zufallsZahl(2.5, 18.5, 0.5);
      return {
        text: `Rechne die Kolbenfläche **${mitEinheit(cm2, 1, "cm²")}** in mm² um.`,
        gegeben: [{ zeichen: "A", wert: cm2, einheit: "cm²" }],
        gesucht: { zeichen: "A", einheit: "mm²", name: "Fläche" },
        loesung: cm2 * 100,
        stellen: 0,
        schritte: [
          "Umrechnung: **1 cm² = 100 mm²** (10 mm · 10 mm)",
          `Rechnung: ${mitEinheit(cm2, 1, "")} · 100`,
          `Ergebnis: **${mitEinheit(cm2 * 100, 0, "mm²")}**`
        ],
        merke: "Bei Flächen ist der Umrechnungsfaktor zwischen Nachbareinheiten 100, nicht 10."
      };
    },
    () => {
      const kmh = waehle([36, 54, 72, 90, 108, 126, 144]);
      return {
        text: `Rechne die Geschwindigkeit **${mitEinheit(kmh, 0, "km/h")}** in m/s um.`,
        gegeben: [{ zeichen: "v", wert: kmh, einheit: "km/h" }],
        gesucht: { zeichen: "v", einheit: "m/s", name: "Geschwindigkeit" },
        loesung: kmh / 3.6,
        stellen: 2,
        schritte: [
          "Umrechnung: **km/h ÷ 3,6 = m/s**",
          `Rechnung: ${kmh} / 3,6`,
          `Ergebnis: **${mitEinheit(kmh / 3.6, 2, "m/s")}**`
        ],
        merke: "1 km/h = 1000 m / 3600 s = 1 / 3,6 m/s."
      };
    },
    () => {
      const min = waehle([15, 24, 30, 36, 45, 75, 90, 105]);
      return {
        text: `Rechne die Arbeitszeit **${mitEinheit(min, 0, "Min.")}** in Industriestunden (h) um.`,
        gegeben: [{ zeichen: "t", wert: min, einheit: "Min." }],
        gesucht: { zeichen: "t", einheit: "h", name: "Zeit in Stunden" },
        loesung: min / 60,
        stellen: 2,
        schritte: [
          "Umrechnung: **1 h = 60 Min.** (also ÷ 60)",
          `Rechnung: ${min} / 60`,
          `Ergebnis: **${mitEinheit(min / 60, 2, "h")}**`
        ],
        merke: "1,5 h sind 1 Stunde 30 Minuten – nicht 1 Stunde 50 Minuten."
      };
    },
    () => {
      const ncm = zufallsZahl(800, 3500, 100);
      return {
        text: `Rechne das Anzugsdrehmoment **${mitEinheit(ncm, 0, "N·cm")}** in Nm um.`,
        gegeben: [{ zeichen: "M", wert: ncm, einheit: "N·cm" }],
        gesucht: { zeichen: "M", einheit: "Nm", name: "Drehmoment" },
        loesung: ncm / 100,
        stellen: 1,
        schritte: [
          "Umrechnung: **1 Nm = 100 N·cm** (da 1 m = 100 cm)",
          `Rechnung: ${ncm} / 100`,
          `Ergebnis: **${mitEinheit(ncm / 100, 1, "Nm")}**`
        ],
        merke: "Kleine Verschraubungen am Ventildeckel liegen oft bei 8 bis 12 Nm."
      };
    }
  ];

  const stufe3Faelle = [
    () => {
      const bar = zufallsZahl(35, 115, 5);
      return {
        text: `Rechne den Bremsdruck **${mitEinheit(bar, 0, "bar")}** in N/mm² um.`,
        gegeben: [{ zeichen: "p", wert: bar, einheit: "bar" }],
        gesucht: { zeichen: "p", einheit: "N/mm²", name: "Druck in N/mm²" },
        loesung: bar * 0.1,
        stellen: 2,
        schritte: [
          "Umrechnung: **1 bar = 10 N/cm² = 0,1 N/mm²**",
          `Rechnung: ${bar} · 0,1`,
          `Ergebnis: **${mitEinheit(bar * 0.1, 2, "N/mm²")}**`
        ],
        merke: "Bei Hydraulik-Aufgaben mit mm-Durchmessern ist 1 bar = 0,1 N/mm² am schnellsten."
      };
    },
    () => {
      const ms = zufallsZahl(12, 35, 1);
      return {
        text: `Ein Sensor misst **${mitEinheit(ms, 0, "m/s")}**. Rechne die Geschwindigkeit in km/h um.`,
        gegeben: [{ zeichen: "v", wert: ms, einheit: "m/s" }],
        gesucht: { zeichen: "v", einheit: "km/h", name: "Geschwindigkeit" },
        loesung: ms * 3.6,
        stellen: 1,
        schritte: [
          "Umrechnung: **m/s · 3,6 = km/h**",
          `Rechnung: ${ms} · 3,6`,
          `Ergebnis: **${mitEinheit(ms * 3.6, 1, "km/h")}**`
        ],
        merke: "Der Zahlenwert in km/h ist immer um den Faktor 3,6 größer als in m/s."
      };
    },
    () => {
      const mm2 = zufallsZahl(150, 950, 25);
      return {
        text: `Rechne eine Querschnittsfläche von **${mitEinheit(mm2, 0, "mm²")}** in cm² um.`,
        gegeben: [{ zeichen: "A", wert: mm2, einheit: "mm²" }],
        gesucht: { zeichen: "A", einheit: "cm²", name: "Fläche" },
        loesung: mm2 / 100,
        stellen: 2,
        schritte: [
          "Umrechnung: **1 cm² = 100 mm²** (also ÷ 100)",
          `Rechnung: ${mm2} / 100`,
          `Ergebnis: **${mitEinheit(mm2 / 100, 2, "cm²")}**`
        ],
        merke: "Für Flächen gilt Faktor 100, für Volumen (cm³ ↔ mm³) Faktor 1000."
      };
    },
    () => {
      const mm3 = zufallsZahl(320000, 560000, 15000);
      return {
        text: `Rechne das Zylindervolumen **${mitEinheit(mm3, 0, "mm³")}** in cm³ um.`,
        gegeben: [{ zeichen: "V", wert: mm3, einheit: "mm³" }],
        gesucht: { zeichen: "V", einheit: "cm³", name: "Volumen" },
        loesung: mm3 / 1000,
        stellen: 1,
        schritte: [
          "Umrechnung: **1 cm³ = 1000 mm³** (10 · 10 · 10)",
          `Rechnung: ${mm3} / 1000`,
          `Ergebnis: **${mitEinheit(mm3 / 1000, 1, "cm³")}**`
        ],
        merke: "Für den Hubraum rechnet mm³ ÷ 1000 direkt in cm³ um."
      };
    }
  ];

  const generator =
    s === 1
      ? waehle(stufe1Faelle)
      : s === 2
        ? waehle(stufe2Faelle)
        : waehle(stufe3Faelle);

  return {
    ...generator(),
    toleranzProzent: 0.5
  };
}
