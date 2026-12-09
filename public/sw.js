// runtime-caching service worker for the GitHub Pages deployment.
// asset filenames are content-hashed by expo export, so anything under
// _expo/static/ and assets/ is immutable: cache-first is safe and keeps
// the app fully offline after a successful load. the document and manifest go
// network-first with a cached fallback so a deploy's new bundle names take
// effect at once. registered only when not inside the tauri desktop shell
// (public/index.html skips registration there), because a stale worker
// inside the webview would keep serving an old embedded bundle after an
// app update on windows, where tauri serves http://tauri.localhost.
(() => {
  // dev bundles are unversioned, so a caching worker replays stale revisions and
  // loops reloads; a worker installed on a dev host uninstalls itself instead
  const isDev =
    self.location.hostname === "localhost" ||
    self.location.hostname === "127.0.0.1" ||
    self.location.port === "8081";
  if (isDev) {
    self.addEventListener("install", () => self.skipWaiting());
    self.addEventListener("activate", () => {
      self.registration.unregister();
    });
    return;
  }

  const VERSION = "v4";
  const CACHE = `bcp-${VERSION}`;

  self.addEventListener("install", (event) => {
    event.waitUntil(precache());
    self.skipWaiting();
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        for (const name of await caches.keys()) {
          if (name !== CACHE) await caches.delete(name);
        }
        await self.clients.claim();
      })(),
    );
  });

  function isImmutable(url) {
    return (
      url.pathname.includes("/_expo/static/") ||
      url.pathname.includes("/assets/") ||
      /\.(woff2?|png|svg|ico)$/.test(url.pathname)
    );
  }

  // warm the shell and the hashed bundles referenced by index.html so the app
  // is usable offline after the first successful visit, not only after a second
  // load that happens to pass through the worker
  async function precache() {
    const cache = await caches.open(CACHE);
    const scope = self.registration.scope;
    const indexUrl = new URL("./index.html", scope).toString();
    const rootUrl = new URL("./", scope).toString();
    const urls = new Set([
      indexUrl,
      rootUrl,
      new URL("./manifest.webmanifest", scope).toString(),
      new URL("./icons/cross-192.png", scope).toString(),
    ]);
    try {
      const response = await fetch(indexUrl, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`shell precache failed: ${response.status}`);
      }
      await cache.put(indexUrl, response.clone());
      await cache.put(rootUrl, response.clone());
      const html = await response.text();
      for (const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
        const raw = match[1];
        if (
          !raw ||
          raw.startsWith("data:") ||
          /^(?:https?:|mailto:|#)/.test(raw)
        ) {
          continue;
        }
        const url = new URL(raw, indexUrl);
        if (url.origin !== self.location.origin) continue;
        if (
          isImmutable(url) ||
          url.pathname.endsWith(".js") ||
          url.pathname.endsWith(".css")
        ) {
          urls.add(url.toString());
        }
      }
    } catch (error) {
      // keep the old worker if we cannot guarantee a usable offline shell
      const cached = await cache.match(indexUrl);
      if (!cached) throw error;
    }
    await Promise.allSettled(
      [...urls].map(async (url) => {
        const hit = await cache.match(url);
        if (hit) return;
        try {
          await cache.add(url);
        } catch {
          // best-effort: runtime caching fills gaps on later visits
        }
      }),
    );
  }

  async function cacheFirst(request) {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request);
    if (hit) return hit;
    const response = await fetch(request);
    // await the write: the worker can be stopped as soon as respondWith settles
    if (response.ok) await cache.put(request, response.clone());
    return response;
  }

  // the document names hashed bundles, so fetch fresh; the cache is offline-only
  async function networkFirst(request) {
    const cache = await caches.open(CACHE);
    // when the device is clearly offline, skip the network wait for navigations
    if (request.mode === "navigate" && self.navigator?.onLine === false) {
      const scope = self.registration.scope;
      const cached =
        (await cache.match(request)) ??
        (await cache.match(new URL("./index.html", scope).toString())) ??
        (await cache.match(new URL("./", scope).toString()));
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      // await the write: the worker can be stopped as soon as respondWith settles
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        const scope = self.registration.scope;
        const shell =
          (await cache.match(new URL("./index.html", scope).toString())) ??
          (await cache.match(new URL("./", scope).toString()));
        if (shell) return shell;
      }
      throw error;
    }
  }

  self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    if (event.request.method !== "GET" || url.origin !== location.origin) {
      return;
    }
    if (isImmutable(url)) {
      event.respondWith(cacheFirst(event.request));
      return;
    }
    // index.html, manifest, and other app-shell requests: network first
    event.respondWith(networkFirst(event.request));
  });
})();
