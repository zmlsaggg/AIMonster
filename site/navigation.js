export function createPageNavigator({ document: doc, window: win, onNavigate = () => {} }) {
  if (!doc || !win) throw new TypeError("A document and window are required.");

  let currentPage = null;

  function exists(page) {
    return typeof page === "string" && Boolean(doc.getElementById("page-" + page));
  }

  function navigate(page, { writeHistory = true } = {}) {
    if (!exists(page)) return false;

    doc.querySelectorAll(".page").forEach((section) => {
      section.classList.toggle("active", section.id === "page-" + page);
    });
    doc.querySelectorAll("nav a[data-p]").forEach((link) => {
      const active = link.dataset.p === page;
      link.classList.toggle("on", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    doc.getElementById("sidebar")?.classList.remove("open");

    if (writeHistory && win.location.hash !== "#" + page) {
      win.history.pushState({ page }, "", "#" + page);
    }

    if (currentPage !== page) {
      currentPage = page;
      onNavigate(page);
    }
    return true;
  }

  function syncFromLocation() {
    const requested = (win.location.hash || "#playground").slice(1);
    navigate(exists(requested) ? requested : "playground", { writeHistory: false });
  }

  function handleClick(event) {
    const target = event.target?.closest?.("a[data-p], [data-goto]");
    if (!target) return;
    const page = target.dataset.p || target.dataset.goto;
    if (!exists(page)) return;
    event.preventDefault();
    navigate(page);
  }

  doc.addEventListener("click", handleClick);
  win.addEventListener("hashchange", syncFromLocation);
  win.addEventListener("popstate", syncFromLocation);

  return {
    navigate,
    syncFromLocation,
    dispose() {
      doc.removeEventListener("click", handleClick);
      win.removeEventListener("hashchange", syncFromLocation);
      win.removeEventListener("popstate", syncFromLocation);
    },
  };
}
