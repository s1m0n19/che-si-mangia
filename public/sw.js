// Service worker di "Che si mangia?" (ARCHITETTURA §4.7, fase 10).
// Pagine: sempre dalla rete; se la rete manca, l'app offline (/offline), che sceglie la vista
// dall'indirizzo e legge la copia dei dati sul dispositivo.
// File statici con nome versionato (/_next/static, icone): prima la cache.
// I dati (API) non passano dal service worker: la copia offline la salva la pagina stessa
// nella cache "che-si-mangia-offline", che qui non si tocca.

const VERSIONE = "guscio-v3";
const CACHE_COPIA = "che-si-mangia-offline";
const GUSCIO = ["/accesso", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSIONE)
      .then((cache) => cache.addAll(GUSCIO))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => k !== VERSIONE && k !== CACHE_COPIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function statico(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await caches.match("/offline", { ignoreSearch: true })) ||
          (await caches.match(request)) ||
          (await caches.match("/accesso")) ||
          new Response("Senza rete", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }),
      ),
    );
    return;
  }

  if (statico(url)) {
    event.respondWith(
      caches.match(request).then(
        (inCache) =>
          inCache ||
          fetch(request).then((risposta) => {
            if (risposta.ok) {
              const copia = risposta.clone();
              caches.open(VERSIONE).then((cache) => cache.put(request, copia));
            }
            return risposta;
          }),
      ),
    );
  }
});
