// The Plugins page: a directory of the plugins people use most, a search, filters and a personal shelf.
// Nothing here sends keys anywhere. A plugin is either built in (AI Monster signs in to the account in Connections)
// or a shortcut that opens the plugin's own page, where the account is connected.
(() => {
  "use strict";
  const ADDED_KEY = "aimonster-plugins-v1";
  const MAX_MENU = 5;
  const $ = (id) => document.getElementById(id);
  const catalog = window.MonsterPluginCatalog || { types: {}, plugins: [] };
  const plugins = Array.isArray(catalog.plugins) ? catalog.plugins : [];
  const byId = new Map(plugins.map((p) => [p.id, p]));
  const say = (key, fallback, values) => {
    const value = window.MonsterI18n?.t?.(key, values);
    return value && value !== key ? value : fallback;
  };
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const mono = (name) => String(name || "?").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 1).toUpperCase() || "?";
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(ADDED_KEY) || "null");
      const list = Array.isArray(value?.added) ? value.added.filter((id) => byId.has(id)) : [];
      return { added: [...new Set(list)] };
    } catch { return { added: [] }; }
  };
  const write = (state) => {
    try { localStorage.setItem(ADDED_KEY, JSON.stringify({ added: state.added, updated: Date.now() })); }
    catch { window.MonsterApi?.toast?.("Browser storage is full. This plugin was not saved."); }
  };
  let state = read();
  const added = () => new Set(state.added);
  const isAdded = (id) => added().has(id);

  function toggle(id, on) {
    const next = added();
    if (on === undefined) { if (next.has(id)) next.delete(id); else next.add(id); }
    else if (on) next.add(id); else next.delete(id);
    state = { added: [...next] };
    write(state);
    draw();
    drawMenu();
  }

  // ---------- page ----------
  let tab = "popular", tag = "all", query = "";
  const tags = () => {
    const counts = new Map();
    for (const plugin of plugins) for (const name of plugin.tags || []) counts.set(name, (counts.get(name) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const matches = (plugin) => {
    const q = query.trim().toLowerCase();
    if (tag !== "all" && !(plugin.tags || []).includes(tag)) return false;
    if (!q) return true;
    return (plugin.name + " " + plugin.by + " " + plugin.desc + " " + (plugin.tags || []).join(" ")).toLowerCase().includes(q);
  };
  const list = () => {
    if (tab === "added") {
      const order = added();
      return plugins.filter((p) => order.has(p.id));
    }
    return plugins.filter(matches);
  };

  function card(plugin) {
    const item = el("article", "plugin");
    item.dataset.plugin = plugin.id;
    const head = el("div", "plugin-head");
    const iconHosts = { "google-drive":"https://drive.google.com/", "google-sheets":"https://sheets.google.com/", github:"https://github.com/", vercel:"https://vercel.com/", "yandex-disk":"https://disk.yandex.com/" };
    head.append(window.MonsterProviders?.providerIcon(plugin.name, iconHosts[plugin.id] || plugin.url) || el("span", "provider-monogram", mono(plugin.name)));
    const title = el("div", "plugin-title");
    const name = el("b", "", plugin.name);
    const meta = el("small", "muted", (catalog.types[plugin.type] || plugin.type) + " · " + plugin.by);
    title.append(name, meta);
    head.append(title);
    if (plugin.builtin) head.append(el("span", "chip ok", say("plugins.builtinChip", "Built in")));
    item.append(head, el("p", "plugin-desc", plugin.desc));
    const foot = el("div", "plugin-actions");
    const add = el("button", "btn s " + (isAdded(plugin.id) ? "" : "p"), isAdded(plugin.id) ? say("plugins.added", "Added") : say("plugins.add", "Add"));
    add.type = "button";
    add.setAttribute("aria-pressed", String(isAdded(plugin.id)));
    add.addEventListener("click", (event) => { event.stopPropagation(); toggle(plugin.id); });
    const open = el("button", "btn s ghost", say("plugins.connect", "Connect"));
    open.type = "button";
    open.addEventListener("click", (event) => { event.stopPropagation(); connectBuiltin(plugin); });
    foot.append(add, open);
    item.append(foot);
    item.addEventListener("click", (event) => { if (!event.target.closest("button")) showDetail(plugin); });
    return item;
  }

  function draw() {
    const grid = $("pluginDirectory");
    if (!grid) return;
    const items = list();
    grid.replaceChildren();
    const count = $("pluginAddedCount");
    if (count) count.textContent = state.added.length ? " · " + state.added.length : "";
    document.querySelectorAll("[data-plugin-tab]").forEach((button) => {
      const on = button.dataset.pluginTab === tab;
      button.classList.toggle("on", on);
      button.setAttribute("aria-selected", String(on));
    });
    $("pluginTags")?.classList.toggle("hide", tab === "added");
    $("pluginDirectory")?.classList.toggle("hide", tab === "accounts");
    $("pluginAccounts")?.classList.toggle("hide", tab !== "accounts");
    if (tab === "accounts") return;
    if (!items.length) {
      const empty = el("div", "empty plugin-empty");
      empty.textContent = tab === "added"
        ? say("plugins.noneAdded", "No plugins added yet. Add one from Popular or All plugins: it appears here and in the chat menu.")
        : say("plugins.noneFound", "No plugins match this search.");
      grid.append(empty);
      return;
    }
    if (tab !== "added" && !query && tag === "all" && tab === "popular") {
      grid.append(el("h2", "plugin-section", say("plugins.popularHeading", "Most popular")));
    }
    items.forEach((plugin) => grid.append(card(plugin)));
    if (tab === "popular" && !query && tag === "all" && items.length < plugins.length) {
      const more = el("button", "btn plugin-more", say("plugins.showAll", "Show all {n} plugins", { n: plugins.length }));
      more.type = "button";
      more.addEventListener("click", () => setTab("all"));
      grid.append(more);
    }
  }

  function drawTags() {
    const box = $("pluginTags");
    if (!box) return;
    box.replaceChildren();
    const make = (name, label) => {
      const b = el("button", "chip" + (tag === name ? " on" : ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(tag === name));
      b.addEventListener("click", () => { tag = name; drawTags(); draw(); });
      return b;
    };
    box.append(make("all", say("plugins.allTags", "All")));
    for (const [name, n] of tags().slice(0, 10)) box.append(make(name, name + " " + n));
  }

  function setTab(next) {
    tab = next;
    if (next === "accounts") window.MonsterApi?.openConnections?.();
    draw();
  }

  function showDetail(plugin) {
    const dialog = $("pluginDialog");
    if (!dialog) return;
    const body = $("pluginDialogBody");
    body.replaceChildren();
    const head = el("div", "plugin-head");
    head.append(el("span", "provider-monogram", mono(plugin.name)));
    const title = el("div", "plugin-title");
    title.append(el("b", "", plugin.name), el("small", "muted", (catalog.types[plugin.type] || plugin.type) + " · " + plugin.by));
    head.append(title);
    body.append(head, el("p", "", plugin.desc));
    if (plugin.note) body.append(el("p", "notice small", plugin.note));
    const facts = el("dl", "plugin-facts");
    const fact = (name, value) => { facts.append(el("dt", "", name), el("dd", "", value)); };
    fact(say("plugins.developer", "Developer"), plugin.by);
    fact(say("plugins.type", "Type"), catalog.types[plugin.type] || plugin.type);
    fact(say("plugins.account", "Needs"), plugin.builtin ? say("plugins.accountBuiltin", "Nothing extra: sign in here in AI Monster") : say("plugins.accountOwn", "An account on the service, connected on its own page"));
    if ((plugin.tags || []).length) fact(say("plugins.tags", "Tags"), (plugin.tags || []).join(", "));
    body.append(facts);
    const row = el("div", "row plugin-dialog-actions");
    const add = el("button", "btn " + (isAdded(plugin.id) ? "" : "p"), isAdded(plugin.id) ? say("plugins.remove", "Remove from my plugins") : say("plugins.addToMine", "Add to my plugins"));
    add.type = "button";
    add.addEventListener("click", () => { toggle(plugin.id); showDetail(plugin); });
    const link = el("button", "btn", say("plugins.connect", "Connect"));
    link.type = "button";
    link.addEventListener("click", () => { dialog.close(); connectBuiltin(plugin); });
    row.append(add, link);
    if (!plugin.builtin) row.append(el("span", "muted small", say("plugins.shortcutNote", "This page is a shortcut: connect the account there, and keep the plugin one click away here.")));
    body.append(row);
    if (plugin.builtin) body.append(el("p", "muted small", say("plugins.builtinNote", "Accounts are signed in and stored by the AI Monster Router on your computer, never by this website.")));
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
  }

  /** Sends the user to the account row of the built-in connection and highlights it. */
  function connectBuiltin(plugin) {
    setTab("accounts");
    if (!plugin.builtin) return;
    const find = () => document.querySelector('[data-conn="' + plugin.builtin + '"]');
    window.MonsterApi?.openConnections?.();
    let tries = 0;
    const look = () => {
      const row = find();
      if (row) {
        row.scrollIntoView({ block: "center", behavior: "smooth" });
        row.classList.add("conn-target");
        setTimeout(() => row.classList.remove("conn-target"), 2200);
        return;
      }
      if (tries++ < 12) setTimeout(look, 250);
    };
    look();
  }

  // ---------- the shelf in the chat menu ----------
  function drawMenu() {
    const block = $("pluginMenu"), items = $("pluginMenuItems");
    if (!block || !items) return;
    const chosen = state.added.map((id) => byId.get(id)).filter(Boolean).slice(0, MAX_MENU);
    block.hidden = !chosen.length;
    items.replaceChildren();
    for (const plugin of chosen) {
      const b = el("button", "plugin-menu-item");
      b.type = "button";
      b.title = plugin.desc;
      b.append(el("span", "plugin-dot", mono(plugin.name)), el("span", "", plugin.name));
      b.addEventListener("click", () => {
        window.MonsterApi?.closeMenus?.();
        if (plugin.builtin) { window.MonsterApi?.navigate?.("connections"); connectBuiltin(plugin); }
        else window.open(plugin.url, "_blank", "noopener,noreferrer");
      });
      items.append(b);
    }
  }

  function bind() {
    document.querySelectorAll("[data-plugin-tab]").forEach((button) => button.addEventListener("click", () => setTab(button.dataset.pluginTab)));
    $("pluginSearch")?.addEventListener("input", (event) => { query = event.target.value; if (tab === "added") tab = "popular"; draw(); });
    $("pluginDialogClose")?.addEventListener("click", () => $("pluginDialog")?.close());
    $("pluginDialog")?.addEventListener("click", (event) => { if (event.target === $("pluginDialog")) $("pluginDialog").close(); });
    document.addEventListener("click", (event) => {
      const browse = event.target.closest("[data-plugin-browse]");
      if (!browse) return;
      window.MonsterApi?.closeMenus?.();
      window.MonsterApi?.navigate?.("connections");
      setTab("popular");
    });
    window.addEventListener("aimonster:language-change", () => { draw(); drawTags(); drawMenu(); });
    drawTags();
    draw();
    drawMenu();
  }

  window.MonsterPlugins = {
    mount: bind,
    catalog,
    added: () => [...state.added],
    plugins: (id) => byId.get(id),
    add: (id) => toggle(id, true),
    remove: (id) => toggle(id, false),
    open: (id) => { const plugin = byId.get(id); if (plugin) showDetail(plugin); },
    accounts: () => { setTab("accounts"); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind, { once: true });
  else bind();
})();
