// Service worker di "Che si mangia?" — guscio dell'app in cache (ARCHITETTURA §4.7).
// Pagine: prima la rete, poi la copia in cache se la rete manca.
// File statici con nome versionato (/_next/static, icone, caratteri): prima la cache.
// I dati (API) non passano mai dalla cache.

const VERSIONE = "guscio-v2";
// Le pagine protette entrano in cache quando vengono visitate (dopo l'accesso).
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
      .then((chiavi) => Promise.all(chiavi.filter((k) => k !== VERSIONE).map((k) => caches.delete(k))))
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
      fetch(request)
        .then((risposta) => {
          if (risposta.ok && !risposta.redirected) {
            const copia = risposta.clone();
            caches.open(VERSIONE).then((cache) => cache.put(request, copia));
          }
          return risposta;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/")) || caches.match("/accesso")),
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
