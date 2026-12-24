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

  const dismissed = () => get(sessionStorage, "free-monster-update-later");
  /** Someone is using the page: say that a new version is out and let them choose the moment. */
  function offer(latest) {
    if (document.querySelector(".updatebar") || dismissed() === latest) return;
    const bar = document.createElement("div"), text = document.createElement("p"), title = document.createElement("b");
    bar.className = "updatebar"; bar.setAttribute("role", "status");
    title.textContent = "A new version is out. ";
    text.append(title, "Reload the page to get it. Chats and keys stay.");
    const button = (label, className, onClick) => { const b = document.createElement("button"); b.type = "button"; b.className = className; b.textContent = label; b.addEventListener("click", onClick); return b; };
    bar.append(text, button("Later", "btn s ghost", () => { set(sessionStorage, "free-monster-update-later", latest); bar.remove(); }), button("Reload", "btn s p", refetch));
    document.body.append(bar);
  }

  const EVERY = 5 * 60000;
  let last = 0;
  async function look(opening) {
    last = Date.now();
    try {
      const response = await fetch("version.json", { cache: "no-store" });
      const latest = response.ok ? (await response.json()).build : build;
      if (!latest || latest === build) return;
      // Just opened and nothing started: load the new version right away. One try per published build,
      // so it never loops when the server itself still has the old page.
      if (opening && !window.MonsterApi?.busy() && get(sessionStorage, "free-monster-refreshed") !== latest) {
        set(sessionStorage, "free-monster-refreshed", latest);
        if (get(sessionStorage, "free-monster-refreshed") === latest) return void await refetch();
      }
      offer(latest);
    } catch { /* offline: keep the page that is open */ }
  }

  async function check() {
    if (get(localStorage, "free-monster-build") !== build) {
      await dropLeftovers();
      set(localStorage, "free-monster-build", build);
    }
    await look(true);
    setInterval(() => { if (!document.hidden) look(false); }, EVERY);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - last > 60000) look(false); });
  }
  window.MonsterFresh = { clearEverything };
  check();
})();
