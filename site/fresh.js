// Keeps returning visitors on the published version: a browser may hold an older copy of the page.
(() => {
  "use strict";
  const build = document.querySelector('meta[name="build"]')?.content || "";
  const folder = location.pathname.replace(/[^/]*$/, "");
  const get = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
  const set = (storage, key, value) => { try { storage.setItem(key, value); } catch { /* storage is blocked */ } };

  // The site itself uses neither cookies nor a service worker. Whatever an old version left under this
  // folder goes; other pages on the same domain keep theirs.
  async function dropLeftovers() {
    const paths = [folder, folder.replace(/\/$/, "")].filter(Boolean);
    for (const pair of document.cookie.split(";")) {
      const name = pair.split("=")[0].trim();
      if (name) paths.forEach((path) => { document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=" + path; });
    }
    const workers = await navigator.serviceWorker?.getRegistrations?.().catch(() => []) || [];
    await Promise.all(workers.filter((w) => w.scope.startsWith(location.origin + folder) && folder !== "/").map((w) => w.unregister()));
  }

  async function clearEverything() {
    await dropLeftovers();
    for (const storage of [localStorage, sessionStorage]) {
      Object.keys(storage).filter((key) => key.startsWith("free-monster-") || key === "fllm_theme").forEach((key) => storage.removeItem(key));
    }
    await refetch();
  }

  // cache:"reload" replaces the browser's stored copy of the page, so the reload shows the new one.
  async function refetch() {
    await fetch(folder, { cache: "reload" }).catch(() => null);
    location.reload();
  }

  async function check() {
    if (get(localStorage, "free-monster-build") !== build) {
      await dropLeftovers();
      set(localStorage, "free-monster-build", build);
    }
    try {
      const response = await fetch("version.json", { cache: "no-store" });
      const latest = response.ok ? (await response.json()).build : build;
      // One try per published build: never loop when the server itself still has the old page.
      if (!latest || latest === build || get(sessionStorage, "free-monster-refreshed") === latest) return;
      if (window.MonsterApi?.busy()) return;
      set(sessionStorage, "free-monster-refreshed", latest);
      if (get(sessionStorage, "free-monster-refreshed") === latest) await refetch();
    } catch { /* offline: keep the page that is open */ }
  }
  window.MonsterFresh = { clearEverything };
  check();
})();
