// app/js/simulationen/stromkreis-modell.js

export const U0_MIN = 10.5;
export const U0_MAX = 14.4;
export const U0_STANDARD = 12.6;

export const R_BATTERIE = 0.01;
export const R_SICHERUNG = 0.005;
export const R_SCHALTER = 0.01;
export const R_PLUS = 0.05;
export const R_LAMPE = 6.86;
export const R_MASSE = 0.05;
export const R_UEBERGANG_MASSE = 3.0;
export const R_UEBERGANG_STECKER = 2.0;
export const R_KURZSCHLUSS = 0.02;

export const SICHERUNG_AUSLOESESTROM = 15;
export const LAMPE_NENNLEISTUNG = 21;

export const MESSPUNKTE = [
  { id: "M1", bezeichnung: "Batterie-Plus" },
  { id: "M2", bezeichnung: "nach Sicherung" },
  { id: "M3", bezeichnung: "nach Schalter" },
  { id: "M4", bezeichnung: "Lampe-Plus" },
  { id: "M5", bezeichnung: "Lampe-Minus" },
  { id: "M6", bezeichnung: "Karosserie-Masse" },
  { id: "M7", bezeichnung: "Batterie-Minus" }
];

export const FEHLER_LISTE = [
  {
    id: "unterbrechung_plus",
    titel: "Unterbrechung in der Plusleitung (zwischen Schalter und Lampe)"
  },
  {
    id: "lampe_defekt",
    titel: "Bremsleuchte defekt (Glühfaden durchgebrannt)"
  },
  {
    id: "uebergang_masse",
    titel: "Korrodierter Massepunkt (Übergangswiderstand +3 Ω in der Masseleitung)"
  },
  {
    id: "uebergang_stecker",
    titel: "Korrodierter Stecker an Lampe-Plus (Übergangswiderstand +2 Ω)"
  },
  {
    id: "kurzschluss",
    titel: "Kurzschluss zur Karosserie in der Plusleitung nach dem Schalter"
  },
  {
    id: "schalter_defekt",
    titel: "Bremslichtschalter defekt (schließt nicht)"
  }
];

export const FEHLER_IDS = FEHLER_LISTE.map((f) => f.id);

/**
 * Formatiert eine Zahl mit deutschem Komma und verhindert "-0,00".
 * @param {number} wert
 * @param {number} [stellen=2]
 * @returns {string}
 */
export function formatiereZahlDE(wert, stellen = 2) {
  if (!Number.isFinite(wert)) {
    return "--";
  }
  const gerundet = Number(wert.toFixed(stellen));
  const sauber = Object.is(gerundet, -0) ? 0 : gerundet;
  return sauber.toFixed(stellen).replace(".", ",");
}

/**
 * Erstellt die Messpunkt-Potenziale für einen offenen Stromkreis.
 * Alle Punkte vor der Unterbrechung liegen auf U0, alle danach auf 0 V.
 * @param {number} u0
 * @param {number} anzahlVorUnterbrechung Anzahl der Messpunkte auf U0 (1..4)
 */
function erstelleOffenePotenziale(u0, anzahlVorUnterbrechung) {
  const ergebnis = {};
  for (let i = 0; i < MESSPUNKTE.length; i += 1) {
    ergebnis[MESSPUNKTE[i].id] = i < anzahlVorUnterbrechung ? u0 : 0;
  }
  return ergebnis;
}

/**
 * Berechnet Strom, Potenziale an M1–M7, Lampenleistung, Helligkeit
 * und das Auslösen der 10-A-Sicherung.
 *
 * @param {{
 *   u0: number,
 *   bremseGetreten: boolean,
 *   fehler: string|null,
 *   sicherungDurchgebrannt: boolean
 * }} zustand
 */
export function berechneStromkreis(zustand) {
  const u0 = Math.max(U0_MIN, Math.min(U0_MAX, Number(zustand.u0) || U0_STANDARD));
  const bremseGetreten = Boolean(zustand.bremseGetreten);
  const fehler = zustand.fehler || null;
  let sicherungDurchgebrannt = Boolean(zustand.sicherungDurchgebrannt);
  let sicherungNeuDurchgebrannt = false;

  const schalterElektrischZu = bremseGetreten && fehler !== "schalter_defekt";

  // Kurzschluss prüfen, sobald Schalter schließt und Sicherung noch intakt ist
  if (!sicherungDurchgebrannt && schalterElektrischZu && fehler === "kurzschluss") {
    const rKurz = R_BATTERIE + R_SICHERUNG + R_SCHALTER + R_KURZSCHLUSS;
    const iKurz = u0 / rKurz;
    if (iKurz > SICHERUNG_AUSLOESESTROM) {
      sicherungDurchgebrannt = true;
      sicherungNeuDurchgebrannt = true;
    }
  }

  // 1. Sicherung offen (zwischen M1 und M2)
  if (sicherungDurchgebrannt) {
    return {
      u0,
      strom: 0,
      sicherungDurchgebrannt: true,
      sicherungNeuDurchgebrannt,
      schalterElektrischZu,
      spannungLampe: 0,
      leistungLampe: 0,
      helligkeit: 0,
      potenziale: erstelleOffenePotenziale(u0, 1)
    };
  }

  // 2. Schalter offen oder defekt (zwischen M2 und M3)
  if (!schalterElektrischZu) {
    return {
      u0,
      strom: 0,
      sicherungDurchgebrannt: false,
      sicherungNeuDurchgebrannt: false,
      schalterElektrischZu: false,
      spannungLampe: 0,
      leistungLampe: 0,
      helligkeit: 0,
      potenziale: erstelleOffenePotenziale(u0, 2)
    };
  }

  // 3. Unterbrechung in der Plusleitung (zwischen M3 und M4)
  if (fehler === "unterbrechung_plus") {
    return {
      u0,
      strom: 0,
      sicherungDurchgebrannt: false,
      sicherungNeuDurchgebrannt: false,
      schalterElektrischZu: true,
      spannungLampe: 0,
      leistungLampe: 0,
      helligkeit: 0,
      potenziale: erstelleOffenePotenziale(u0, 3)
    };
  }

  // 4. Glühfaden der Lampe durchgebrannt (zwischen M4 und M5)
  if (fehler === "lampe_defekt") {
    return {
      u0,
      strom: 0,
      sicherungDurchgebrannt: false,
      sicherungNeuDurchgebrannt: false,
      schalterElektrischZu: true,
      spannungLampe: 0,
      leistungLampe: 0,
      helligkeit: 0,
      potenziale: erstelleOffenePotenziale(u0, 4)
    };
  }

  // 5. Geschlossener Stromkreis (intakt oder mit Übergangswiderstand)
  const rPlus =
    R_PLUS + (fehler === "uebergang_stecker" ? R_UEBERGANG_STECKER : 0);
  const rMasse =
    R_MASSE + (fehler === "uebergang_masse" ? R_UEBERGANG_MASSE : 0);

  const rGesamt =
    R_BATTERIE + R_SICHERUNG + R_SCHALTER + rPlus + R_LAMPE + rMasse;
  const strom = u0 / rGesamt;

  // Sicherheitsprüfung für Sicherungsauslösung
  if (strom > SICHERUNG_AUSLOESESTROM) {
    return {
      u0,
      strom: 0,
      sicherungDurchgebrannt: true,
      sicherungNeuDurchgebrannt: true,
      schalterElektrischZu: true,
      spannungLampe: 0,
      leistungLampe: 0,
      helligkeit: 0,
      potenziale: erstelleOffenePotenziale(u0, 1)
    };
  }

  const m1 = u0 - strom * R_BATTERIE;
  const m2 = m1 - strom * R_SICHERUNG;
  const m3 = m2 - strom * R_SCHALTER;
  const m4 = m3 - strom * rPlus;
  const m5 = m4 - strom * R_LAMPE;
  const m6Roh = m5 - strom * rMasse;
  const m6 = Math.abs(m6Roh) < 1e-9 ? 0 : m6Roh;
  const m7 = 0;

  const spannungLampe = m4 - m5;
  const leistungLampe = strom * strom * R_LAMPE;
  const helligkeit = Math.max(
    0,
    Math.min(100, (leistungLampe / LAMPE_NENNLEISTUNG) * 100)
  );

  return {
    u0,
    strom,
    sicherungDurchgebrannt: false,
    sicherungNeuDurchgebrannt: false,
    schalterElektrischZu: true,
    spannungLampe,
    leistungLampe,
    helligkeit,
    potenziale: {
      M1: m1,
      M2: m2,
      M3: m3,
      M4: m4,
      M5: m5,
      M6: m6,
      M7: m7
    }
  };
}

/**
 * Liefert eine fachliche Erklärung für die Fehlersuche inklusive konkreter Messwerte.
 * @param {string} fehlerId
 * @param {number} u0
 * @returns {string}
 */
export function erklaereFehler(fehlerId, u0) {
  const referenz = berechneStromkreis({
    u0,
    bremseGetreten: true,
    fehler: fehlerId,
    sicherungDurchgebrannt: false
  });
  const u0Text = `${formatiereZahlDE(u0)} V`;

  switch (fehlerId) {
    case "unterbrechung_plus":
      return `Bei getretenem Bremspedal liegen an M3 noch ${u0Text} gegen Masse (M7) an, an M4 (Lampe-Plus) jedoch 0,00 V. Zwischen M3 und M4 fällt die volle Batteriespannung ab – die Plusleitung ist unterbrochen.`;

    case "lampe_defekt":
      return `An M4 (Lampe-Plus) liegen ${u0Text} an und an M5 (Lampe-Minus) 0,00 V, es fließt aber kein Strom (0,00 A) und die Lampe bleibt dunkel. Die Spannung steht an der Lampe an – der Glühfaden ist durchgebrannt.`;

    case "uebergang_masse": {
      const abfall = referenz.potenziale.M5 - referenz.potenziale.M6;
      return `Zwischen M5 und M6 fallen ${formatiereZahlDE(
        abfall
      )} V ab – an einer intakten Masseleitung dürften es nur wenige Hundertstel Volt sein. Die fehlende Spannung fehlt an der Bremsleuchte.`;
    }

    case "uebergang_stecker": {
      const abfall = referenz.potenziale.M3 - referenz.potenziale.M4;
      return `Zwischen M3 und M4 fallen ${formatiereZahlDE(
        abfall
      )} V ab – über eine intakte Plusleitung und Steckverbindung dürften es nur ca. 0,1 V sein. Der hohe Übergangswiderstand am Stecker schwächt die Bremsleuchte.`;
    }

    case "kurzschluss":
      return `Die 10-A-Sicherung ist durchgebrannt: An M1 liegen ${u0Text} an, hinter der Sicherung an M2 jedoch 0,00 V. Nach dem Ersetzen brennt die Sicherung beim Treten des Bremspedals sofort wieder durch – Ursache ist ein Kurzschluss zur Karosserie nach dem Schalter.`;

    case "schalter_defekt":
      return `Bei getretenem Bremspedal liegen vor dem Schalter an M2 ${u0Text} gegen Masse an, hinter dem Schalter an M3 jedoch 0,00 V. Der Bremslichtschalter schließt den Kontakt nicht.`;

    default:
      return "Der Stromkreis ist in Ordnung.";
  }
}
