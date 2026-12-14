/* Lighthouse Youth Camp service worker (hand-written, no build step).
 * - Pages: network first (4 s), then the saved copy, then /offline.html. So the
 *   programme and event info still open at camp with no signal.
 * - /_next/static: cache first (file names change with every build).
 * - Images: stale-while-revalidate, capped.
 * - Never cached: /admin, /api, /booking, /consent (personal or staff data).
 */
const V = "v1";
const PAGES = `lyc-pages-${V}`;
const STATIC = `lyc-static-${V}`;
const IMAGES = `lyc-img-${V}`;
const KEEP = [PAGES, STATIC, IMAGES];
const WARM = ["/", "/events", "/what-to-bring", "/faq", "/code-of-conduct", "/contact", "/programme"];
const PRIVATE = /^\/(admin|api|booking|consent|auth)(\/|$)/;
const PROGRAMME = /^\/events\/[^/]+\/programme$/;

// A redirected response can't answer a navigation, so store a clean copy.
async function clean(res) {
  const body = await res.blob();
  const headers = new Headers(res.headers);
  headers.set("x-lyc-saved-at", String(Date.now()));
  return new Response(body, { status: res.status, statusText: res.statusText, headers });
}

// Also keep the JS/CSS/fonts a saved page needs, or it can't start offline.
async function saveAssets(html) {
  const urls = [...new Set(html.match(/\/_next\/static\/[^"'\s\\)]+\.(?:js|css|woff2)/g) || [])];
  const cache = await caches.open(STATIC);
  await Promise.all(
    urls.map(async (u) => {
      if (await cache.match(u)) return;
      const r = await fetch(u).catch(() => null);
      if (r && r.ok) await cache.put(u, r);
    }),
  );
}

async function savePage(url, res) {
  if (!res.ok || res.type === "opaque" || !(res.headers.get("content-type") || "").includes("text/html")) return;
  const path = new URL(url).pathname;
  if (PRIVATE.test(path)) return;
  const cache = await caches.open(PAGES);
  const copy = await clean(res);
  await cache.put(path, copy.clone());
  await saveAssets(await copy.text());
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC);
      await cache.addAll(["/offline.html", "/brand/horizontal-full-colour.svg", "/icons/icon-192.png", "/manifest.webmanifest"]).catch(() => {});
      await Promise.all(WARM.map((u) => fetch(u, { credentials: "omit" }).then((r) => savePage(r.url, r)).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("lyc-") && !KEEP.includes(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

async function page(req) {
  const url = new URL(req.url);
  try {
    const res = await Promise.race([fetch(req), timeout(4000)]);
    savePage(res.url || req.url, res.clone()).catch(() => {});
    return res;
  } catch {
    const cache = await caches.open(PAGES);
    const hit = await cache.match(url.pathname);
    if (hit) return hit;
    // Redirect (not serve) another saved page: Next.js needs the URL to match the page.
    if (url.pathname === "/programme") {
      // The most recently saved programme (normally the current camp's).
      let best = null;
      for (const r of await cache.keys()) {
        const p = new URL(r.url).pathname;
        if (!PROGRAMME.test(p)) continue;
        const at = Number((await cache.match(r)).headers.get("x-lyc-saved-at")) || 0;
        if (!best || at > best.at) best = { p, at };
      }
      if (best) return Response.redirect(best.p, 302);
    }
    return (
      (await caches.match("/offline.html")) ||
      new Response("You're offline.", { status: 503, headers: { "content-type": "text/plain" } })
    );
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (PRIVATE.test(url.pathname)) return;
  // Next.js client navigations fetch RSC data: let those go to the network. If they
  // fail, Next.js does a full page load, which the page handler below can answer.
  if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (req.mode === "navigate") {
    event.respondWith(page(req));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  if (req.destination === "image" || url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(IMAGES).then(async (cache) => {
        const hit = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone()).then(() => trim(IMAGES, 80));
            return res;
          })
          .catch(() => hit);
        return hit || fresh;
      }),
    );
  }
});
