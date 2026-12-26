(() => {
  "use strict";
  const pageExists = (name) => typeof name === "string" &&
    (Boolean(document.getElementById("page-" + name)) ||
      name === "agent" && Boolean(document.getElementById("page-playground") && document.getElementById("page-agent")));

  function applyPage(name, options = {}) {
    if (!pageExists(name)) name = "playground";
    const requestedPage = name;
    const mode = requestedPage === "agent" ? "agent" : "chat";
    const pageName = requestedPage === "agent" ? "playground" : requestedPage;
    const page = document.getElementById("page-" + pageName);
    if (!page) return false;

    document.querySelectorAll(".page").forEach((section) => {
      const active = section === page;
      section.classList.toggle("active", active);
      section.setAttribute("aria-hidden", active ? "false" : "true");
    });

    if (pageName === "playground") {
      page.dataset.mode = mode;
      page.classList.toggle("agent-mode", mode === "agent");
      const agentView = document.getElementById("page-agent");
      if (agentView) agentView.hidden = mode !== "agent";
      document.querySelectorAll("[data-playground-mode]").forEach((button) => {
        const active = button.dataset.playgroundMode === mode;
        button.classList.toggle("on", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }

    document.querySelectorAll("nav a[data-p]").forEach((link) => {
      const active = link.dataset.p === requestedPage;
      link.classList.toggle("on", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.getElementById("sidebar")?.classList.remove("open");

    const destinationHash = "#" + requestedPage;
    if (options.writeHistory !== false && window.location.hash !== destinationHash) {
      window.history.pushState({ page: requestedPage }, "", destinationHash);
    } else if (options.replaceHistory && window.location.hash !== destinationHash) {
      window.history.replaceState({ page: requestedPage }, "", destinationHash);
    }

    window.dispatchEvent(new CustomEvent("free-monster:navigate", {
      detail: { page: pageName, mode: pageName === "playground" ? mode : null, nav: requestedPage }
    }));
    return true;
  }

  function syncFromUrl() {
    const name = (window.location.hash || "#playground").slice(1).split("?")[0];
    applyPage(name, { writeHistory: false });
  }

  document.addEventListener("click", (event) => {
    const modeTrigger = event.target?.closest?.("[data-playground-mode]");
    if (modeTrigger) {
      event.preventDefault();
      applyPage(modeTrigger.dataset.playgroundMode === "agent" ? "agent" : "playground", {
        writeHistory: false,
        replaceHistory: true
      });
      return;
    }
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
    setMode: (mode) => applyPage(mode === "agent" ? "agent" : "playground", { writeHistory: false, replaceHistory: true }),
    sync: syncFromUrl
  };
  syncFromUrl();
})();
