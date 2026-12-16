// app/js/pwa.js

/**
 * Registriert den Service Worker und ruft den Callback auf,
 * sobald eine neue Version im Zustand "waiting" bereitsteht.
 * Der Callback erhält eine Funktion `aktualisieren()`, die SKIP_WAITING sendet.
 *
 * @param {(aktualisieren: () => void) => void} [onUpdateVerfuegbar]
 * @returns {Promise<ServiceWorkerRegistration|null>}
 */
export async function registriereServiceWorker(onUpdateVerfuegbar) {
  if (!("serviceWorker" in navigator)) {
    return null;
  }

  // Nur neu laden, wenn vorher schon eine Version aktiv war (also bei einem Update).
  // Beim allerersten Start übernimmt der Service Worker per clients.claim() die Seite –
  // dort soll die Einrichtung nicht durch ein Neuladen unterbrochen werden.
  const hatteController = Boolean(navigator.serviceWorker.controller);
  let wirdNeuGeladen = false;

  // Neu laden, wenn ein Update angefordert wurde – auch dann, wenn die App beim
  // ersten Start noch keinen Controller hatte und lange offen blieb (Claude, v0.10.1)
  let updateAngefordert = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if ((!hatteController && !updateAngefordert) || wirdNeuGeladen) {
      return;
    }
    wirdNeuGeladen = true;
    window.location.reload();
  });

  const meldeWartendenWorker = (worker) => {
    if (!worker || typeof onUpdateVerfuegbar !== "function") {
      return;
    }
    onUpdateVerfuegbar(() => {
      updateAngefordert = true;
      worker.postMessage({ typ: "SKIP_WAITING" });
    });
  };

  try {
    const registrierung = await navigator.serviceWorker.register("./sw.js", {
      scope: "./"
    });

    // Falls bereits eine aktualisierte Version wartet
    if (registrierung.waiting && navigator.serviceWorker.controller) {
      meldeWartendenWorker(registrierung.waiting);
    }

    // Auf zukünftige Updates achten
    registrierung.addEventListener("updatefound", () => {
      const neuerWorker = registrierung.installing;
      if (!neuerWorker) {
        return;
      }

      neuerWorker.addEventListener("statechange", () => {
        if (
          neuerWorker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          meldeWartendenWorker(registrierung.waiting || neuerWorker);
        }
      });
    });

    // Installierte iPhone-Apps bleiben oft tagelang im Hintergrund offen.
    // Beim Zurückholen in den Vordergrund deshalb aktiv nach Updates suchen.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        registrierung.update().catch(() => {});
      }
    });

    return registrierung;
  } catch (fehler) {
    console.warn("Service Worker konnte nicht registriert werden:", fehler);
    return null;
  }
}

/**
 * Prüft, ob die Web-App im Vollbild-/Standalone-Modus (installiert) läuft.
 * Berücksichtigt iOS Safari (`navigator.standalone`) und Standard-Media-Query.
 *
 * @returns {boolean}
 */
export function istInstalliert() {
  const iosStandalone = window.navigator.standalone === true;
  const displayStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;

  return iosStandalone || displayStandalone;
}

/**
 * Fordert dauerhaften lokalen Speicher an, falls vom Browser unterstützt.
 * Fehler werden stillschweigend abgefangen.
 *
 * @returns {Promise<boolean>}
 */
export async function fordereDauerhaftenSpeicherAn() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === "function") {
      return await navigator.storage.persist();
    }
  } catch {
    // Fehler absichtlich ignorieren
  }
  return false;
}

// ---- Android/Chrome/Edge: Installations-Aufforderung abfangen (Claude, v0.10.1) ----
let installEreignis = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installEreignis = event;
    window.dispatchEvent(new CustomEvent("kfz-installierbar"));
  });
  window.addEventListener("appinstalled", () => {
    installEreignis = null;
  });
}

/** true, wenn der Browser (z. B. Chrome auf Android) eine Installation anbieten kann. */
export function kannInstallieren() {
  return installEreignis !== null;
}

/** Zeigt den Installationsdialog des Browsers. */
export async function installieren() {
  if (!installEreignis) return false;
  const ereignis = installEreignis;
  installEreignis = null;
  try {
    await ereignis.prompt();
    const wahl = await ereignis.userChoice;
    return wahl && wahl.outcome === "accepted";
  } catch {
    return false;
  }
}
