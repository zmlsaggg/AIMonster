(() => {
  "use strict";
  const pageExists = (name) => typeof name === "string" && Boolean(document.getElementById("page-" + name));
  function applyPage(name, options = {}) {
    if (!pageExists(name)) name = "playground";
    const page = document.getElementById("page-" + name);
    document.querySelectorAll(".page").forEach((section) => {
      section.classList.toggle("active", section === page);
      section.setAttribute("aria-hidden", section === page ? "false" : "true");
    });
    document.querySelectorAll("nav a[data-p]").forEach((link) => {
      const active = link.dataset.p === name;
      link.classList.toggle("on", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.getElementById("sidebar")?.classList.remove("open");
    if (options.writeHistory !== false && window.location.hash !== "#" + name) {
      window.history.pushState({ page: name }, "", "#" + name);
    }
    window.dispatchEvent(new CustomEvent("free-monster:navigate", { detail: { page: name } }));
    return true;
  }
  function syncFromUrl() {
    const name = (window.location.hash || "#playground").slice(1).split("?")[0];
    applyPage(name, { writeHistory: false });
  }
  document.addEventListener("click", (event) => {
    const trigger = event.target?.closest?.("a[data-p], [data-goto]");
    if (!trigger) return;
    const name = trigger.dataset.p || trigger.dataset.goto;
    if (!pageExists(name)) return;
    event.preventDefault();
    applyPage(name);
  }, true);
  window.addEventListener("popstate", syncFromUrl);
  window.addEventListener("hashchange", syncFromUrl);
  window.FreeMonsterNavigation = {
    navigate: (name) => applyPage(name),
    sync: syncFromUrl,
  };
  syncFromUrl();
})();