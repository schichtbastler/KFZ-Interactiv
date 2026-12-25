// app/sw.js
// WICHTIG: Bei jeder neuen Version VERSION erhöhen, sonst bekommt das iPhone die Änderungen nicht.
const VERSION = "v0.15.0";
const CACHE_NAME = `kfz-interactiv-${VERSION}`;

// Alle Kern-Dateien der App für das Vorab-Caching
const APP_DATEIEN = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./style.css",
  "./lektion.css",
  "./simulation.css",
  "./pruefung.css",
  "./pruefung-extra.css",
  "./rechnen.css",
  "./icons/icon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./js/app.js",
  "./js/pwa.js",
  "./js/speicher.js",
  "./js/daten.js",
  "./js/text.js",
  "./js/formel.js",
  "./js/lernpfad.js",
  "./js/rechnen/gefuehrt.js",
  "./js/bloecke-extra.js",
  "./js/pruefung/helfer.js",
  "./js/pruefung/aufgaben.js",
  "./js/pruefung/durchgang.js",
  "./js/pruefung/ergebnis.js",
  "./js/werkstatt/fall.js",
  "./js/pruefung/aufgaben-extra.js",
  "./js/pruefung/aufgaben-extra-dom.js",
  "./js/rechnen/zufall.js",
  "./js/rechnen/themen.js",
  "./js/rechnen/formeldreieck.js",
  "./js/rechnen/generatoren/elektrik.js",
  "./js/rechnen/generatoren/mechanik.js",
  "./js/rechnen/generatoren/motor.js",
  "./js/rechnen/generatoren/betrieb.js",
  "./js/simulationen/index.js",
  "./js/simulationen/stromkreis.js",
  "./js/simulationen/stromkreis-modell.js",
  "./js/simulationen/stromkreis-svg.js",
  "./js/simulationen/messschieber.js",
  "./js/simulationen/messschieber-svg.js",
  "./js/simulationen/animation/rahmen.js",
  "./js/simulationen/animation/viertakt.js",
  "./js/simulationen/animation/kaeltekreislauf.js",
  "./js/simulationen/animation/abs.js",
  "./js/simulationen/animation/differenzial.js",
  "./js/simulationen/animation/kupplung.js",
  "./js/simulationen/animation/bremshydraulik.js",
  "./js/simulationen/labor/rahmen.js",
  "./js/simulationen/labor/spannungsfall.js",
  "./js/simulationen/labor/fahrwerk.js",
  "./js/simulationen/labor/uebersetzung.js",
  "./js/simulationen/oszi/signale.js",
  "./js/simulationen/oszi/oszilloskop.js",
  "./js/glossar.js",
  "./js/fehlerbild.js",
  "./js/ansichten/start.js",
  "./js/ansichten/lernen.js",
  "./js/ansichten/werkstatt.js",
  "./js/ansichten/rechnen.js",
  "./js/ansichten/pruefung.js",
  "./js/ansichten/lektion.js",
  "./js/ansichten/fachgespraech.js",
  // Inhalte vorab laden, damit die App schon beim ersten Offline-Start vollständig ist
  "./inhalte/lernfelder.json",
  "./inhalte/lektionen/index.json",
  "./inhalte/pruefung/aufgaben.json",
  "./inhalte/werkstatt/index.json",
  "./inhalte/fachgespraech/index.json",
  "./inhalte/glossar-teil1.json",
  "./inhalte/glossar-teil2.json",
  "./inhalte/oszi-aufgaben.json"
];

/**
 * Lädt alle Lektionen und Grafiken, die in inhalte/lektionen/index.json stehen,
 * vorab in den Cache – so funktionieren alle Lektionen auch ohne Internet.
 */
async function cacheLektionen(cache) {
  const antwort = await fetch("./inhalte/lektionen/index.json", { cache: "reload" });
  if (!antwort.ok) {
    return;
  }
  const index = await antwort.json();
  const dateien = [
    ...(Array.isArray(index.lektionen) ? index.lektionen : []).map((l) => `./inhalte/lektionen/${l.id}.json`),
    ...(Array.isArray(index.grafiken) ? index.grafiken : []).map((g) => `./inhalte/grafiken/${g}`)
  ];
  await cache.addAll(dateien.map((url) => new Request(url, { cache: "reload" })));

  // Werkstatt-Fälle aus werkstatt/index.json ebenfalls offline verfügbar machen
  const wAntwort = await fetch("./inhalte/werkstatt/index.json", { cache: "reload" });
  if (wAntwort.ok) {
    const wIndex = await wAntwort.json();
    const faelle = (Array.isArray(wIndex.faelle) ? wIndex.faelle : []).map((f) => `./inhalte/werkstatt/${f.id}.json`);
    await cache.addAll(faelle.map((url) => new Request(url, { cache: "reload" })));
    // Grafiken, die in Werkstatt-Schritten vorkommen (Claude, v0.6)
    for (const url of faelle) {
      const r = await cache.match(url);
      if (r) await cacheGrafiken(cache, await r.json());
    }
  }

  // Fachgespräch-Szenarien (Claude, v0.14)
  const fgAntwort = await fetch("./inhalte/fachgespraech/index.json", { cache: "reload" });
  if (fgAntwort.ok) {
    const fgIndex = await fgAntwort.json();
    const fgTeile = (Array.isArray(fgIndex.teile) ? fgIndex.teile : [])
      .filter((t) => /^[A-Za-z0-9_-]+\.json$/.test(String(t)))
      .map((t) => `./inhalte/fachgespraech/${t}`);
    await cache.addAll(fgTeile.map((url) => new Request(url, { cache: "reload" })));
  }

  // Grafiken der Prüfungsaufgaben (z. B. Bild-Aufgaben) offline verfügbar machen (Claude, v0.6)
  const pAntwort = await fetch("./inhalte/pruefung/aufgaben.json", { cache: "reload" });
  if (pAntwort.ok) {
    await cache.put("./inhalte/pruefung/aufgaben.json", pAntwort.clone());
    const kopf = await pAntwort.json();
    await cacheGrafiken(cache, kopf);
    // Teildateien der Aufgaben (aufgaben-teil1.json …)
    for (const t of Array.isArray(kopf.teile) ? kopf.teile : []) {
      if (!/^[A-Za-z0-9_-]+\.json$/.test(String(t))) continue;
      const tAntwort = await fetch(`./inhalte/pruefung/${t}`, { cache: "reload" });
      if (tAntwort.ok) {
        await cache.put(`./inhalte/pruefung/${t}`, tAntwort.clone());
        await cacheGrafiken(cache, await tAntwort.json());
      }
    }
  }
}

/** Sucht alle Felder "grafik" in einem JSON-Objekt und legt die Bilder in den Cache. */
async function cacheGrafiken(cache, daten) {
  const namen = new Set();
  const suche = (o) => {
    if (Array.isArray(o)) o.forEach(suche);
    else if (o && typeof o === "object") {
      if (typeof o.grafik === "string" && /^[A-Za-z0-9._-]+\.svg$/.test(o.grafik)) namen.add(o.grafik);
      Object.values(o).forEach(suche);
    }
  };
  suche(daten);
  const fehlend = [];
  for (const n of namen) {
    const url = `./inhalte/grafiken/${n}`;
    if (!(await cache.match(url))) fehlend.push(new Request(url, { cache: "reload" }));
  }
  if (fehlend.length) await cache.addAll(fehlend);
}

/** Bei wackeligem Mobilfunk einen fehlgeschlagenen Schritt bis zu zweimal wiederholen (Claude, v0.10.1). */
async function mitWiederholung(schritt, versuche = 3) {
  for (let i = 1; ; i += 1) {
    try {
      return await schritt();
    } catch (fehler) {
      if (i >= versuche) throw fehler;
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // cache: "reload" umgeht den HTTP-Cache (GitHub Pages cacht bis zu 10 Min.),
      // damit eine neue Version nicht mit alten Dateien befüllt wird.
      mitWiederholung(() =>
        cache.addAll(APP_DATEIEN.map((url) => new Request(url, { cache: "reload" })))
      ).then(() => mitWiederholung(() => cacheLektionen(cache)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((schluessel) =>
        Promise.all(
          schluessel
            .filter((name) => name.startsWith("kfz-interactiv-") && name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.typ === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

/**
 * Stale-While-Revalidate für Dateien unter ./inhalte/
 */
async function staleWhileRevalidate(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  const gecachteAntwort = await cache.match(request);

  const netzwerkAnfrage = fetch(request)
    .then((netzwerkAntwort) => {
      if (netzwerkAntwort && netzwerkAntwort.ok) {
        return cache.put(request, netzwerkAntwort.clone()).then(() => netzwerkAntwort);
      }
      return netzwerkAntwort;
    })
    .catch(() => null);

  if (gecachteAntwort) {
    // Aktualisierung im Hintergrund zu Ende laufen lassen
    event.waitUntil(netzwerkAnfrage);
    return gecachteAntwort;
  }

  const frischeAntwort = await netzwerkAnfrage;
  if (frischeAntwort) {
    return frischeAntwort;
  }

  return new Response(
    JSON.stringify({ fehler: "Inhalt offline nicht verfügbar." }),
    {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    }
  );
}

/**
 * Cache-First für App-Dateien
 */
async function cacheFirst(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const gecachteAntwort = await cache.match(request, { ignoreSearch: request.mode === "navigate" });

  if (gecachteAntwort) {
    return gecachteAntwort;
  }

  try {
    const netzwerkAntwort = await fetch(request);
    if (netzwerkAntwort && netzwerkAntwort.ok) {
      // Worker erst beenden, wenn das Speichern fertig ist (Claude, v0.10.1)
      const speichern = cache.put(request, netzwerkAntwort.clone()).catch(() => {});
      if (event) event.waitUntil(speichern);
    }
    return netzwerkAntwort;
  } catch {
    // Fallback bei Navigation auf gecachte Startseite
    if (request.mode === "navigate") {
      const startseite = (await cache.match("./index.html")) || (await cache.match("./"));
      if (startseite) {
        return startseite;
      }
    }
    return new Response("Offline – Ressource nicht im Cache.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  const inhaltePfad = new URL("./inhalte/", self.registration.scope).pathname;

  if (url.pathname.startsWith(inhaltePfad)) {
    event.respondWith(staleWhileRevalidate(event));
  } else {
    event.respondWith(cacheFirst(request, event));
  }
});
