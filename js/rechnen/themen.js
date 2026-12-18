import {
  erzeugeOhm,
  erzeugeLeistung,
  erzeugeReihe,
  erzeugeParallel,
  erzeugeLeitung,
  erzeugeBatterie
} from "./generatoren/elektrik.js";
import {
  erzeugeHydraulik,
  erzeugeHebel,
  erzeugeDrehmoment,
  erzeugeUebersetzung,
  erzeugeGeschwindigkeit,
  erzeugeReifen
} from "./generatoren/mechanik.js";
import {
  erzeugeHubraum,
  erzeugeVerdichtung,
  erzeugeLeistungMotor,
  erzeugeVerbrauch
} from "./generatoren/motor.js";
import {
  erzeugeProzent,
  erzeugeRechnung,
  erzeugeLohn,
  erzeugeEinheiten
} from "./generatoren/betrieb.js";

export const GRUPPEN = ["Elektrik", "Mechanik", "Motor", "Betrieb"];

export const THEMEN = [
  // === ELEKTRIK ===
  {
    id: "ohm",
    titel: "Ohmsches Gesetz",
    gruppe: "Elektrik",
    lernfeld: "LF03",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "U = R · I",
          bedeutung: "U Spannung in V, R Widerstand in Ω, I Stromstärke in A"
        },
        {
          formel: "1 A = 1000 mA",
          bedeutung: "Strom: 1 Ampere sind 1000 Milliampere"
        },
        {
          formel: "1 kΩ = 1000 Ω",
          bedeutung: "Widerstand: 1 Kiloohm sind 1000 Ohm"
        }
      ],
      dreieck: { oben: "U", links: "R", rechts: "I" }
    },
    erzeuge: erzeugeOhm
  },
  {
    id: "leistung",
    titel: "Elektrische Leistung",
    gruppe: "Elektrik",
    lernfeld: "LF03",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "P = U · I",
          bedeutung: "P Leistung in W, U Spannung in V, I Stromstärke in A"
        },
        {
          formel: "P = I² · R = U² / R",
          bedeutung: "Leistung über Widerstand R in Ω"
        },
        {
          formel: "Sicherung ≥ I_Nenn",
          bedeutung: "Normwerte Kfz: 5 / 7,5 / 10 / 15 / 20 / 25 / 30 A"
        }
      ],
      dreieck: { oben: "P", links: "U", rechts: "I" }
    },
    erzeuge: erzeugeLeistung
  },
  {
    id: "reihe",
    titel: "Reihenschaltung",
    gruppe: "Elektrik",
    lernfeld: "LF03",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "R_ges = R₁ + R₂ + …",
          bedeutung: "Gesamtwiderstand ist die Summe aller Einzelwiderstände"
        },
        {
          formel: "I = U_ges / R_ges",
          bedeutung: "Der Strom ist überall gleich"
        },
        {
          formel: "U₁ = I · R₁",
          bedeutung: "Teilspannung an einem Widerstand – die Teilspannungen addieren sich"
        }
      ],
      dreieck: { oben: "U", links: "R", rechts: "I" }
    },
    erzeuge: erzeugeReihe
  },
  {
    id: "parallel",
    titel: "Parallelschaltung",
    gruppe: "Elektrik",
    lernfeld: "LF03",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "1 / R_ges = 1 / R₁ + 1 / R₂",
          bedeutung: "Bei zwei Widerständen: R_ges = (R₁ · R₂) / (R₁ + R₂)"
        },
        {
          formel: "I_ges = I₁ + I₂ + …",
          bedeutung: "An allen Zweigen liegt dieselbe Spannung U an"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeParallel
  },
  {
    id: "leitung",
    titel: "Leitungswiderstand & Querschnitt",
    gruppe: "Elektrik",
    lernfeld: "LF06",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "R = ρ · l / A",
          bedeutung: "ρ_Cu = 0,0178 Ω·mm²/m, l Länge in m, A Querschnitt in mm²"
        },
        {
          formel: "A_min = (ρ · l · I) / U_v",
          bedeutung: "Mindestquerschnitt bei zulässigem Spannungsfall U_v in V"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeLeitung
  },
  {
    id: "batterie",
    titel: "Starterbatterie & Kapazität",
    gruppe: "Elektrik",
    lernfeld: "LF06",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "Q = I · t",
          bedeutung: "Q Kapazität in Ah, I Strom in A, t Zeit in h"
        },
        {
          formel: "t_Lade = (Q_nach · k) / I_Lade",
          bedeutung: "Ladefaktor k = 1,1 bis 1,2 für Ladeverluste"
        },
        {
          formel: "W = U · Q",
          bedeutung: "Gespeicherte Energie W in Wh (bei U in V und Q in Ah)"
        }
      ],
      dreieck: { oben: "Q", links: "I", rechts: "t" }
    },
    erzeuge: erzeugeBatterie
  },

  // === MECHANIK ===
  {
    id: "hydraulik",
    titel: "Hydraulik & Bremsdruck",
    gruppe: "Mechanik",
    lernfeld: "LF02",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "p = F / A",
          bedeutung: "p Druck, F Kraft in N, A Kolbenfläche (1 bar = 10 N/cm² = 0,1 N/mm²)"
        },
        {
          formel: "A = π · d² / 4",
          bedeutung: "Kreisfläche aus Kolbendurchmesser d"
        },
        {
          formel: "F₂ = F₁ · A₂ / A₁",
          bedeutung: "Hydraulische Kraftübersetzung vom Haupt- zum Radzylinder"
        }
      ],
      dreieck: { oben: "F", links: "p", rechts: "A" }
    },
    erzeuge: erzeugeHydraulik
  },
  {
    id: "hebel",
    titel: "Hebelgesetz",
    gruppe: "Mechanik",
    lernfeld: "LF02",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "F₁ · l₁ = F₂ · l₂",
          bedeutung: "F₁, F₂ Kräfte in N; l₁, l₂ Hebelarme in gleicher Längeneinheit"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeHebel
  },
  {
    id: "drehmoment",
    titel: "Drehmoment",
    gruppe: "Mechanik",
    lernfeld: "LF02",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "M = F · r",
          bedeutung: "M Drehmoment in Nm, F Kraft in N, r wirksamer Hebelarm in m"
        },
        {
          formel: "M_ein = M_soll · l_S / (l_S + l_V)",
          bedeutung: "Einstellwert am Drehmomentschlüssel mit Verlängerung l_V"
        }
      ],
      dreieck: { oben: "M", links: "F", rechts: "r" }
    },
    erzeuge: erzeugeDrehmoment
  },
  {
    id: "uebersetzung",
    titel: "Übersetzung & Antrieb",
    gruppe: "Mechanik",
    lernfeld: "LF07",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "i = z₂ / z₁ = n₁ / n₂",
          bedeutung: "z₁ treibende, z₂ getriebene Zähne; n₁ Antriebs-, n₂ Abtriebsdrehzahl"
        },
        {
          formel: "i_ges = i_Getriebe · i_Achse",
          bedeutung: "Gesamtübersetzung im Antriebsstrang"
        },
        {
          formel: "M₂ = M₁ · i_ges · η",
          bedeutung: "Abtriebsdrehmoment mit Wirkungsgrad η"
        }
      ],
      dreieck: { oben: "n₁", links: "i", rechts: "n₂" }
    },
    erzeuge: erzeugeUebersetzung
  },
  {
    id: "geschwindigkeit",
    titel: "Geschwindigkeit & Weg",
    gruppe: "Mechanik",
    lernfeld: "LF07",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "v = s / t",
          bedeutung: "v Geschwindigkeit, s Weg, t Zeit (km/h ÷ 3,6 = m/s)"
        },
        {
          formel: "v = U · n_Rad · 60 / 1000",
          bedeutung: "v in km/h aus Abrollumfang U in m und Raddrehzahl n_Rad in 1/min"
        }
      ],
      dreieck: { oben: "s", links: "v", rechts: "t" }
    },
    erzeuge: erzeugeGeschwindigkeit
  },
  {
    id: "reifen",
    titel: "Reifenmaße & Abrollumfang",
    gruppe: "Mechanik",
    lernfeld: "LF01",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "H = B · (H/B) / 100",
          bedeutung: "Flankenhöhe H in mm aus Breite B (mm) und Querschnittsverhältnis (%)"
        },
        {
          formel: "d = d_Felge · 25,4 + 2 · H",
          bedeutung: "Außendurchmesser d in mm (1 Zoll = 25,4 mm)"
        },
        {
          formel: "U ≈ π · d",
          bedeutung: "Abrollumfang U in mm"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeReifen
  },

  // === MOTOR ===
  {
    id: "hubraum",
    titel: "Hubraum",
    gruppe: "Motor",
    lernfeld: "LF08",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "V_h = π · d² / 4 · s",
          bedeutung: "Einzelhubraum aus Bohrung d und Hub s (1 cm³ = 1000 mm³)"
        },
        {
          formel: "V_H = V_h · z",
          bedeutung: "Gesamthubraum für z Zylinder (1 l = 1000 cm³)"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeHubraum
  },
  {
    id: "verdichtung",
    titel: "Verdichtungsverhältnis",
    gruppe: "Motor",
    lernfeld: "LF08",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "ε = (V_h + V_c) / V_c",
          bedeutung: "ε Verdichtungsverhältnis, V_h Einzelhubraum, V_c Verdichtungsraum"
        },
        {
          formel: "V_c = V_h / (ε − 1)",
          bedeutung: "Verdichtungsraum aus Hubraum und Verdichtungsverhältnis"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeVerdichtung
  },
  {
    id: "leistungMotor",
    titel: "Motorleistung & Drehmoment",
    gruppe: "Motor",
    lernfeld: "LF08",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "P = (M · n) / 9550",
          bedeutung: "P Leistung in kW, M Drehmoment in Nm, n Drehzahl in 1/min"
        },
        {
          formel: "1 PS = 0,7355 kW · 1 kW ≈ 1,3596 PS",
          bedeutung: "Umrechnung zwischen Kilowatt und Pferdestärken"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeLeistungMotor
  },
  {
    id: "verbrauch",
    titel: "Kraftstoffverbrauch & Reichweite",
    gruppe: "Motor",
    lernfeld: "LF08",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "B = (V · 100) / s",
          bedeutung: "Verbrauch B in l/100 km, getankte Menge V in l, Strecke s in km"
        },
        {
          formel: "s = (V · 100) / B",
          bedeutung: "Reichweite s in km"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeVerbrauch
  },

  // === BETRIEB ===
  {
    id: "prozent",
    titel: "Prozentrechnung",
    gruppe: "Betrieb",
    lernfeld: "BB05",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "W = G · p / 100",
          bedeutung: "W Prozentwert, G Grundwert, p Prozentsatz in %"
        },
        {
          formel: "Endpreis = G · (1 ± p / 100)",
          bedeutung: "Minus bei Rabatt, Plus bei Aufschlag oder Mehrwertsteuer"
        }
      ],
      dreieck: {
        oben: "W",
        links: "G",
        rechts: "p/100",
        formeln: { oben: "W = G · p / 100", links: "G = W · 100 / p", rechts: "p = W · 100 / G" }
      }
    },
    erzeuge: erzeugeProzent
  },
  {
    id: "rechnung",
    titel: "Werkstattrechnung",
    gruppe: "Betrieb",
    lernfeld: "BB04",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "Lohn = AW · AW-Preis",
          bedeutung: "Arbeitswerte (1 AW = 5 Min. oder 6 Min., je nach Hersteller)"
        },
        {
          formel: "Brutto = Netto · 1,19",
          bedeutung: "19 % Mehrwertsteuer auf die Nettosumme"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeRechnung
  },
  {
    id: "lohn",
    titel: "Lohn & Überstunden",
    gruppe: "Betrieb",
    lernfeld: "BB05",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "Brutto = Stunden · Stundenlohn",
          bedeutung: "Grundlohn aus geleisteten Arbeitsstunden"
        },
        {
          formel: "Überstundenlohn = Stundenlohn · (1 + Zuschlag / 100)",
          bedeutung: "Übliche Zuschläge: 25 % Überstunden, 50 % Sonntag"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeLohn
  },
  {
    id: "einheiten",
    titel: "Einheiten umrechnen",
    gruppe: "Betrieb",
    lernfeld: "LF01",
    stufe: 1,
    formelkarte: {
      formeln: [
        {
          formel: "1 A = 1000 mA",
          bedeutung: "milli = 1/1000"
        },
        {
          formel: "1 kΩ = 1000 Ω",
          bedeutung: "kilo = 1000"
        },
        {
          formel: "1 cm² = 100 mm²",
          bedeutung: "Flächenumrechnung"
        },
        {
          formel: "1 l = 1000 cm³",
          bedeutung: "Volumenumrechnung"
        },
        {
          formel: "1 bar = 100 kPa",
          bedeutung: "Druck"
        },
        {
          formel: "1 m/s = 3,6 km/h",
          bedeutung: "Geschwindigkeit"
        }
      ],
      dreieck: null
    },
    erzeuge: erzeugeEinheiten
  }
];

/**
 * Sucht ein Thema anhand seiner ID.
 * @param {string} id
 */
export function findeThema(id) {
  return THEMEN.find((t) => t.id === id) || null;
}
