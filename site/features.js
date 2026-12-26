(() => {
  "use strict";
  const LIBRARY_KEY = "aimonster-library-v1";
  const REASONING_KEY = "aimonster-reasoning-effort-v1";
  const PROJECTS_EVENT = "aimonster:projects-changed";
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, cls, handler) => {
    const node = el("button", cls, text);
    node.type = "button";
    node.addEventListener("click", handler);
    return node;
  };
  const readJson = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value ?? fallback; }
    catch { return fallback; }
  };
  const writeJson = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { window.MonsterApi?.toast?.("Browser storage is full. This item was not saved."); return false; }
  };
  const uid = () => (crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 9));
  const esc = (value) => String(value ?? "").trim();
  const tr = (key, fallback, values) => window.MonsterI18n?.t(key, values) || fallback;
  let publicPrompts = null, publicPromptsRequest = null, publicPromptLimit = 24;
  let publicPromptProgress = { loadedFiles: 0, totalFiles: 0, loadedPrompts: 0, complete: false, error: null, stage: "idle" };

  const starterPrompts = [
    { title: "Code review", prompt: "Review the code I provide for correctness, security, and maintainability. Prioritize concrete bugs, explain their impact, and suggest the smallest safe fix.", tags: ["Code", "Review"] },
    { title: "Research brief", prompt: "Research this topic carefully. Separate verified facts from assumptions, compare credible sources, identify uncertainty, and finish with a concise evidence-based summary.", tags: ["Research"] },
    { title: "Project plan", prompt: "Turn this idea into a practical project plan: target users, core problem, key workflows, architecture, milestones, risks, and a small first release. Avoid unnecessary complexity.", tags: ["Planning"] },
    { title: "Explain simply", prompt: "Explain the subject step by step in plain language. Start with the mental model, use one concrete example, and check for likely misunderstandings.", tags: ["Learning"] },
    { title: "Improve a draft", prompt: "Improve the text I provide while preserving its intent and voice. Remove repetition, make the structure clearer, and explain the most important edits.", tags: ["Writing"] }
  ];

  function getLibrary() {
    let list = readJson(LIBRARY_KEY, null);
    if (!Array.isArray(list)) {
      list = starterPrompts.map((item) => ({ id: uid(), ...item, createdAt: Date.now() }));
      writeJson(LIBRARY_KEY, list);
    }
    return list.filter((item) => item && item.id && typeof item.prompt === "string");
  }
  function saveLibrary(list) { writeJson(LIBRARY_KEY, list.slice(0, 250)); }
  function useText(text, destination = "chat") {
    const value = String(text || "");
    if (destination === "swarm") {
      window.MonsterSwarm?.focusTask(value);
      return;
    }
    if (destination === "agent") {
      window.MonsterApi?.navigate("agent");
      const input = $("agentTask");
      if (input) {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      }
      return;
    }
    window.MonsterApi?.navigate("playground");
    const input = $("promptInput");
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    }
  }

  function renderLibrary() {
    const list = $("libraryList");
    if (!list) return;
    const query = esc($("librarySearch")?.value).toLowerCase();
    const items = getLibrary().filter((item) => !query || (item.title + " " + item.prompt + " " + (item.tags || []).join(" ")).toLowerCase().includes(query));
    list.replaceChildren();
    if (!items.length) {
      list.append(el("div", "empty", tr("common.noPromptMatches", "No matching saved prompts. Add one above or clear the search.")));
      return;
    }
    items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).forEach((item) => {
      const card = el("article", "card library-card");
      const head = el("div", "library-card-head");
      const title = el("h3", "", item.title || "Untitled prompt");
      const tags = el("span", "chip", (item.tags || []).join(" · ") || "Prompt");
      head.append(title, tags);
      const content = el("p", "library-prompt", item.prompt);
      const actions = el("div", "row library-actions");
      actions.append(
        button(tr("library.useChat", "Use in chat"), "btn s p", () => useText(item.prompt, "chat")),
        button(tr("library.useAgent", "Use in Agent"), "btn s", () => useText(item.prompt, "agent")),
        button(tr("swarm.use", "Use in Swarm"), "btn s", () => useText(item.prompt, "swarm")),
        button(tr("library.delete", "Delete"), "btn s ghost", () => {
          saveLibrary(getLibrary().filter((entry) => entry.id !== item.id));
          renderLibrary();
        })
      );
      card.append(head, content, actions);
      list.append(card);
    });
  }

  function parsePromptCsv(text) {
    const rows = [];
    let row = [], field = "", quoted = false;
    const source = String(text || "").replace(/^\uFEFF/, "");
    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      if (quoted) {
        if (char === '"' && source[i + 1] === '"') { field += '"'; i++; }
        else if (char === '"') quoted = false;
        else field += char;
      } else if (char === '"') quoted = true;
      else if (char === ",") { row.push(field); field = ""; }
      else if (char === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
      else field += char;
    }
    if (field.length || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
    const header = (rows.shift() || []).map((value) => value.trim());
    return rows.filter((values) => values.some((value) => String(value || "").trim())).map((values) =>
      Object.fromEntries(header.map((key, index) => [key, values[index] || ""]))
    );
  }

  function promptTitleCase(value) {
    return String(value || "").replace(/[_-]+/g, " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  function categoryForCommunityPrompt(item) {
    const type = String(item.type || "").toUpperCase();
    const text = (String(item.act || "") + " " + String(item.prompt || "")).toLowerCase();
    if (type === "IMAGE") return "Image generation";
    if (item.for_devs === "TRUE") return "Development";
    const rules = [
      [/marketing|advertis|brand strategy|social media|seo|campaign|copywrit|sales funnel/, "Marketing"],
      [/translate|translator|translation|language learning/, "Translation"],
      [/research|analy|evaluate|compare|summariz|fact check|report/, "Research & analysis"],
      [/teach|tutor|lesson|student|curriculum|learn/, "Education"],
      [/business|startup|entrepreneur|product launch|pricing|strategy/, "Business"],
      [/data|spreadsheet|sql|database|statistics|dashboard/, "Data & analytics"],
      [/customer support|customer service|help desk/, "Customer support"],
      [/story|fiction|poem|novel|screenplay|creative writing/, "Creative writing"],
      [/email|schedule|organize|plan|workflow|productivity/, "Productivity"],
      [/write|writing|edit|proofread|essay|article|blog/, "Writing"]
    ];
    for (const [pattern, category] of rules) if (pattern.test(text)) return category;
    return type === "STRUCTURED" ? "Structured output" : "General";
  }

  function promptTensorCategory(domain) {
    const categories = {
      product_reviews: "Product reviews",
      marketing: "Marketing",
      science_tech: "Science & technology",
      business: "Business",
      education: "Education",
      academic_research: "Research & analysis",
      customer_support: "Customer support",
      creative_writing: "Creative writing",
      legal_policy: "Legal & policy",
      health: "Health & wellness",
      legal: "Legal & policy",
      policy: "Legal & policy",
      software_engineering: "Development",
      writing: "Writing",
      machine_learning: "Development"
    };
    return categories[domain] || promptTitleCase(domain || "General");
  }

  let publicPromptRenderSequence = 0;

  function parsePublicPromptFile(source, text, baseIndex) {
    const prompts = [];
    const make = (row) => {
      const prompt = String(row.prompt || "").trim();
      if (prompt.length <= 30) return;
      const index = baseIndex + prompts.length;
      prompts.push({
        id: "prompts-chat-" + index,
        title: String(row.act || "Untitled prompt").trim(),
        prompt,
        category: categoryForCommunityPrompt(row),
        author: String(row.contributor || source.attribution || source.name).trim(),
        sourceId: source.id,
        sourceName: source.name,
        sourceUrl: source.dataUrl,
        license: source.license,
        licenseLabel: source.licenseLabel,
        licenseUrl: source.licenseUrl,
        kind: row.type || "TEXT",
        forDevs: row.for_devs === "TRUE"
      });
    };
    if (source.format === "csv") {
      parsePromptCsv(text).forEach(make);
    } else if (source.format === "jsonl") {
      String(text).split(/\r?\n/).forEach((line) => {
        if (!line.trim()) return;
        const row = JSON.parse(line);
        const prompt = String(row.prompt_text || "").trim();
        const rowLicense = String(row.license || "").trim();
        if (prompt.length <= 30 || !["CC-BY-4.0", "CC0-1.0"].includes(rowLicense)) return;
        const promptLicense = rowLicense === "CC0-1.0" ? "CC0-1.0" : "CC-BY-4.0";
        prompts.push({
          id: "prompttensor-" + row.prompt_id,
          title: promptTitleCase(row.subdomain || row.domain || "Prompt") + " · " +
            promptTitleCase(row.intent || "Prompt") + " (" + row.prompt_id + ")",
          prompt,
          category: promptTensorCategory(row.domain),
          author: source.attribution,
          sourceId: source.id,
          sourceName: source.name,
          sourceUrl: source.dataUrl,
          license: promptLicense,
          licenseLabel: promptLicense === "CC0-1.0" ? "CC0 1.0" : "CC BY 4.0",
          licenseUrl: promptLicense === "CC0-1.0"
            ? "https://creativecommons.org/publicdomain/zero/1.0/"
            : "https://creativecommons.org/licenses/by/4.0/",
          domain: row.domain,
          subdomain: row.subdomain,
          intent: row.intent,
          difficulty: row.difficulty,
          outputStyle: row.output_style,
          lengthTarget: row.length_target,
          constraints: Array.isArray(row.constraints) ? row.constraints : []
        });
      });
    } else if (source.format === "json") {
      const records = JSON.parse(text);
      if (!Array.isArray(records)) throw new Error(source.name + " must contain a JSON array.");
      records.forEach((row) => {
        const prompt = String(row?.prompt || "").trim();
        if (prompt.length <= 30) return;
        prompts.push({
          id: "awesome-prompt-" + String(row.id || prompts.length + 1),
          title: String(row.title || "Untitled prompt").trim(),
          prompt,
          category: String(row.category || "General"),
          author: String(row.author || source.attribution || source.name),
          sourceId: source.id,
          sourceName: source.name,
          sourceUrl: source.dataUrl,
          license: source.license,
          licenseLabel: source.licenseLabel,
          licenseUrl: source.licenseUrl,
          variables: Array.isArray(row.variables) ? row.variables : [],
          upstreamPath: String(row.path || "")
        });
      });
    } else {
      throw new Error("Unsupported prompt dataset format: " + source.format);
    }
    return prompts;
  }

  function updatePromptFilters(manifest) {
    const categories = [...new Set((publicPrompts || []).map((item) => item.category).filter(Boolean))].sort();
    const categorySelect = $("publicPromptCategory");
    if (categorySelect) {
      const selected = categorySelect.value;
      const desired = ["", ...categories];
      const current = Array.from(categorySelect.options).map((option) => option.value);
      if (current.join("\u001f") !== desired.join("\u001f")) {
        categorySelect.replaceChildren(new Option(tr("library.allCategories", "All categories"), ""),
          ...categories.map((category) => new Option(category, category)));
        if (desired.includes(selected)) categorySelect.value = selected;
      }
    }
    const sourceSelect = $("publicPromptSource");
    if (sourceSelect && manifest) {
      const selected = sourceSelect.value;
      const desired = ["", ...manifest.sources.map((source) => source.id)];
      const current = Array.from(sourceSelect.options).map((option) => option.value);
      if (current.join("\u001f") !== desired.join("\u001f")) {
        sourceSelect.replaceChildren(new Option("All databases", ""),
          ...manifest.sources.map((source) => new Option(source.name + " · " + source.licenseLabel, source.id)));
        if (desired.includes(selected)) sourceSelect.value = selected;
      }
    }
  }

  function announcePromptProgress() {
    const badge = $("publicPromptDatasetBadge");
    if (badge) {
      badge.textContent = publicPromptProgress.complete
        ? (publicPrompts || []).length.toLocaleString() + " prompts · 3 open datasets"
        : (publicPrompts || []).length.toLocaleString() + " prompts · " +
          publicPromptProgress.loadedFiles + "/" + publicPromptProgress.totalFiles + " parts loaded";
    }
    window.dispatchEvent(new CustomEvent("aimonster:prompts-updated", {
      detail: { ...publicPromptProgress, loadedPrompts: (publicPrompts || []).length }
    }));
  }

  async function loadPublicPrompts() {
    if (publicPromptProgress.complete) return publicPrompts || [];
    if (publicPromptsRequest) return publicPromptsRequest;
    if (publicPromptProgress.error) throw publicPromptProgress.error;
    publicPrompts = [];
    publicPromptProgress = { loadedFiles: 0, totalFiles: 0, loadedPrompts: 0, complete: false, error: null, stage: "manifest" };
    publicPromptLimit = Math.max(publicPromptLimit, 24);
    announcePromptProgress();
    publicPromptsRequest = (async () => {
      const catalogUrl = new URL("./data/prompts.json", document.baseURI);
      catalogUrl.searchParams.set("v", "20261226-r33");
      const manifestResponse = await fetch(catalogUrl.href, {
        cache: "no-cache", signal: AbortSignal.timeout(120000)
      });
      if (!manifestResponse.ok) throw new Error("Prompt catalog manifest returned HTTP " + manifestResponse.status);
      const manifest = await manifestResponse.json();
      if (manifest.schema !== 2 || !Array.isArray(manifest.sources) || !manifest.sources.length) {
        throw new Error("Prompt catalog manifest has an unsupported format.");
      }
      publicPromptProgress.totalFiles = manifest.sources.reduce((total, source) =>
        total + (Array.isArray(source.files) ? source.files.length : 0), 0);
      if (!publicPromptProgress.totalFiles) throw new Error("The prompt catalog contains no data files.");
      publicPromptProgress.stage = "loading";
      updatePromptFilters(manifest);
      announcePromptProgress();

      for (const source of manifest.sources) {
        if (!Array.isArray(source.files) || !source.files.length) throw new Error(source.name + " has no data files.");
        let sourceCount = 0;
        for (const file of source.files) {
          const filePath = String(file).startsWith("./") ? String(file).slice(2) : String(file);
          const dataUrl = new URL(filePath, new URL("./", document.baseURI));
          dataUrl.searchParams.set("v", "20261226-r33");
          const response = await fetch(dataUrl.href, {
            cache: "force-cache", signal: AbortSignal.timeout(120000)
          });
          if (!response.ok) throw new Error(dataUrl.pathname + " returned HTTP " + response.status);
          const text = await response.text();
          const rows = parsePublicPromptFile(source, text, sourceCount);
          sourceCount += rows.length;
          publicPrompts.push(...rows);
          publicPromptProgress.loadedFiles++;
          publicPromptProgress.loadedPrompts = publicPrompts.length;
          publicPromptProgress.stage = source.name;
          publicPromptLimit = Math.min(120, Math.max(publicPromptLimit, 24 + publicPromptProgress.loadedFiles * 12));
          updatePromptFilters(manifest);
          announcePromptProgress();
          // Yield once after each file so the browser can paint the newly arrived cards.
          await new Promise((resolve) => requestAnimationFrame(() => resolve()));
        }
        if (source.count && sourceCount !== source.count) {
          throw new Error(source.name + " contains " + sourceCount + " usable prompts; expected " + source.count + ".");
        }
      }
      if (manifest.count && publicPrompts.length !== manifest.count) {
        throw new Error("Prompt catalog count mismatch: received " + publicPrompts.length + ", expected " + manifest.count + ".");
      }
      publicPromptProgress.complete = true;
      publicPromptProgress.stage = "complete";
      publicPromptProgress.loadedPrompts = publicPrompts.length;
      updatePromptFilters(manifest);
      announcePromptProgress();
      return publicPrompts;
    })().catch((error) => {
      publicPromptProgress.error = error;
      publicPromptProgress.stage = "error";
      announcePromptProgress();
      throw error;
    }).finally(() => { publicPromptsRequest = null; });
    return publicPromptsRequest;
  }

  function filterPublicPrompts(query = "", category = "", source = "") {
    const search = esc(query).toLowerCase();
    return (publicPrompts || []).filter((item) =>
      (!category || item.category === category) &&
      (!source || item.sourceId === source) &&
      (!search || (item.title + " " + item.prompt + " " + item.category + " " +
        item.author + " " + item.sourceName + " " + item.license + " " +
        (item.domain || "") + " " + (item.subdomain || "")).toLowerCase().includes(search))
    );
  }

  function searchPublicPrompts(query, limit = 8) {
    const items = filterPublicPrompts(query);
    return {
      items: items.slice(0, Math.max(1, Math.min(20, Number(limit) || 8))),
      total: items.length,
      progress: { ...publicPromptProgress, loadedPrompts: (publicPrompts || []).length }
    };
  }

  function startPromptCatalog() {
    if (!publicPromptProgress.complete && !publicPromptsRequest && !publicPromptProgress.error) {
      return loadPublicPrompts().catch((error) => ({ error }));
    }
    return publicPromptsRequest || Promise.resolve(publicPrompts || []);
  }

  function savePublicPrompt(item) {
    const id = item.id || ("public-prompt-" + uid());
    const saved = getLibrary();
    if (saved.some((entry) => entry.id === id)) {
      window.MonsterApi?.toast?.(tr("library.alreadySaved", "This prompt is already in your Library."));
      return;
    }
    saved.unshift({
      id, title: item.title, prompt: item.prompt,
      tags: [item.category || "General", item.sourceName || "Open prompts", item.license || ""].filter(Boolean),
      sourceName: item.sourceName, sourceUrl: item.sourceUrl, license: item.license, author: item.author,
      createdAt: Date.now()
    });
    saveLibrary(saved);
    renderLibrary();
    window.MonsterApi?.toast?.(tr("library.saved", "Added to your Library."));
  }

  function createPublicPromptCard(item) {
    const card = el("article", "card public-prompt-card");
    const head = el("div", "library-card-head");
    head.append(el("h3", "", item.title), el("span", "chip", item.category || "General"));
    const body = el("p", "library-prompt public-prompt-text", item.prompt);
    const credit = el("p", "muted xs public-prompt-credit");
    credit.append(document.createTextNode((item.author ? "By " + item.author : item.sourceName) + " · " +
      (item.licenseLabel || item.license || "License not specified") + " · "));
    const sourceLink = el("a", "prompt-source-link", item.sourceName || "Source");
    sourceLink.href = item.sourceUrl;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    credit.append(sourceLink);
    const actions = el("div", "row library-actions");
    actions.append(
      button(tr("library.useChat", "Use in chat"), "btn s p", () => useText(item.prompt, "chat")),
      button(tr("library.useAgent", "Use in Agent"), "btn s", () => useText(item.prompt, "agent")),
      button(tr("swarm.use", "Use in Swarm"), "btn s", () => useText(item.prompt, "swarm")),
      button(tr("library.addToLibrary", "Add to my Library"), "btn s ghost", () => savePublicPrompt(item))
    );
    card.append(head, body, credit, actions);
    return card;
  }

  function renderPublicPrompts() {
    const list = $("publicPromptList");
    if (!list) return;
    if (!publicPrompts && !publicPromptsRequest && !publicPromptProgress.error) {
      loadPublicPrompts().catch(() => {});
    }
    const count = $("publicPromptCount"), more = $("publicPromptMore");
    const filtered = filterPublicPrompts(
      $("publicPromptSearch")?.value || "",
      $("publicPromptCategory")?.value || "",
      $("publicPromptSource")?.value || ""
    );
    const shown = filtered.slice(0, publicPromptLimit);
    const progressSuffix = publicPromptProgress.complete ? "" :
      " · " + publicPromptProgress.loadedFiles + "/" + publicPromptProgress.totalFiles + " parts loaded";
    if (count) count.textContent = filtered.length.toLocaleString() + " " +
      tr("library.savedPrompts", "prompts") + progressSuffix;
    const fragment = document.createDocumentFragment();
    if (!shown.length) {
      const message = publicPromptProgress.error
        ? tr("library.loadFailed", "Could not load the prompt collection: ") + publicPromptProgress.error.message
        : publicPromptProgress.complete
          ? tr("common.noPromptMatches", "No matching prompts. Try another search or category.")
          : "Preparing the open prompt collection…";
      fragment.append(el("div", "empty", message));
    } else {
      shown.forEach((item) => fragment.append(createPublicPromptCard(item)));
      if (!publicPromptProgress.complete && shown.length < filtered.length) {
        fragment.append(el("p", "muted xs prompt-progress-note",
          "More prompts are being added as each source file is processed."));
      }
    }
    list.replaceChildren(fragment);
    if (more) {
      more.hidden = shown.length >= filtered.length || !filtered.length;
      more.disabled = shown.length >= filtered.length;
    }
  }

  function renderProjects() {
    const list = $("projectGrid");
    if (!list) return;
    list.replaceChildren();
    const agentProjects = window.MonsterAgent?.projects;
    if (!agentProjects?.list) {
      list.append(el("div", "empty", "Projects need a browser that supports saved folder access. You can still open a folder from Agent."));
      return;
    }
    agentProjects.list().then((items) => {
      list.replaceChildren();
      if (!items.length) {
        const empty = el("div", "empty projects-empty");
        empty.append(el("b", "", "Your workspaces will appear here"), el("p", "", "Open a folder in Agent. AI Monster will remember the project, its instructions, and Agent conversation on this browser."));
        list.append(empty);
        return;
      }
      items.forEach((project) => {
        const card = el("article", "card project-card");
        const head = el("div", "project-card-head");
        const meta = el("div");
        meta.append(el("h3", "", project.name || "Untitled project"), el("p", "muted small", "Last opened " + new Date(project.updatedAt || Date.now()).toLocaleString()));
        const actions = el("div", "row");
        actions.append(
          button("Open", "btn s p", async () => {
            try {
              await agentProjects.resume(project.id);
              window.MonsterApi?.navigate("agent");
            } catch (error) { window.MonsterApi?.toast?.(error.message || "Could not reopen this project."); }
          }),
          button("Remove", "btn s ghost", async () => {
            if (!confirm("Remove this workspace from the recent list? The files on disk will not be deleted.")) return;
            await agentProjects.remove(project.id);
            renderProjects();
          })
        );
        head.append(meta, actions);
        const info = el("p", "project-instructions-preview", project.instructions || "No project-specific instructions yet.");
        card.append(head, info);
        list.append(card);
      });
    }).catch((error) => list.append(el("div", "empty", "Could not load projects: " + error.message)));
  }

  let searchSequence = 0, activeSearchIndex = -1;
  function showSearch() {
    const overlay = $("globalSearch");
    if (!overlay) return;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    $("globalSearchInput").value = "";
    renderSearch("");
    $("globalSearchInput").focus();
  }
  function closeSearch() {
    const overlay = $("globalSearch");
    if (!overlay) return;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    activeSearchIndex = -1;
  }
  async function renderSearch(query) {
    const token = ++searchSequence;
    activeSearchIndex = -1;
    const list = $("globalSearchResults");
    if (!list) return;
    list.replaceChildren();
    // Search text is user data; do not HTML-escape it before comparing strings.
    const q = String(query || "").trim().toLowerCase();
    const tr = (key, fallback) => {
      const value = window.MonsterI18n?.t(key);
      return !value || value === key ? fallback : value;
    };
    const rows = [];
    const commands = [
      [tr("nav.new", "New chat"), tr("search.newChatDesc", "Start a new conversation"), "newchat"],
      [tr("menu.overview", "Overview"), tr("search.overviewDesc", "Workspace summary and setup"), "overview"],
      [tr("nav.providers", "Providers"), tr("search.providersDesc", "Manage API keys and enabled providers"), "providers"],
      [tr("nav.plugins", "Connections"), tr("search.connectionsDesc", "Connected accounts and integrations"), "connections"],
      [tr("nav.models", "Models"), tr("search.modelsDesc", "Browse available models"), "models"],
      [tr("nav.chats", "Chats"), tr("search.chatsDesc", "Find saved conversations"), "chats"],
      [tr("nav.agent", "Agent"), tr("search.agentDesc", "Edit a local project folder"), "agent"],
      [tr("nav.swarm", "Swarm"), tr("search.swarmDesc", "Run a coordinated team of agents"), "swarm"],
      [tr("nav.connectTools", "Connect tools"), tr("search.connectDesc", "Connect AI Monster to coding tools"), "connect"],
      [tr("nav.activity", "Activity"), tr("search.activityDesc", "Recent requests and model usage"), "activity"],
      [tr("nav.projects", "Projects"), tr("search.projectsDesc", "Open saved workspaces"), "projects"],
      [tr("nav.library", "Library"), tr("search.libraryDesc", "Saved prompts and templates"), "library"],
      [tr("menu.routerStatus", "Router status"), tr("search.routerDesc", "Local Router status and health"), "router"],
      [tr("menu.settings", "Settings"), tr("search.settingsDesc", "Preferences, privacy, and local server"), "settings"]
    ];
    const common = new Set(["newchat", "chats", "providers", "models", "agent", "swarm", "activity", "projects"]);
    commands.filter(([name, desc, route]) => q
      ? (name + " " + desc + " " + route).toLowerCase().includes(q)
      : common.has(route))
      .forEach(([name, desc, route]) => rows.push({
        type: "command", name, desc,
        run: () => { closeSearch(); if (route === "newchat") window.MonsterApi?.createChat?.(); else window.MonsterApi?.navigate(route); }
      }));
    const catalog = window.MonsterApi?.searchCatalog?.(q) || { providers: [], models: [] };
    catalog.providers.forEach(provider => rows.push({ type: "provider", name: provider.name, desc: provider.desc, run: () => { closeSearch(); window.MonsterApi?.openProviderCatalog?.(provider.slug); } }));
    catalog.models.forEach(model => rows.push({ type: "model", name: model.name, desc: model.desc, run: () => { closeSearch(); window.MonsterApi?.openModelCatalog?.(model.id); } }));
    const chats = window.MonsterApi?.searchChats?.(q) || [];
    chats.forEach(chat => rows.push({
      type: "chat", name: chat.title || "Untitled chat", desc: chat.excerpt || "Conversation",
      run: () => { closeSearch(); window.MonsterApi?.openChatById?.(chat.id); }
    }));
    getLibrary().filter(item => !q || (item.title + " " + item.prompt).toLowerCase().includes(q)).slice(0, 6)
      .forEach(item => rows.push({ type: "library", name: item.title, desc: item.prompt.slice(0, 130), run: () => { closeSearch(); useText(item.prompt); } }));
    // Opening the empty palette should be instant; only search saved workspaces for a real query.
    const projects = q ? (await window.MonsterAgent?.projects?.list?.().catch?.(() => []) || []) : [];
    if (token !== searchSequence) return;
    projects.filter(item => (item.name + " " + item.instructions).toLowerCase().includes(q)).slice(0, 6)
      .forEach(item => rows.push({ type: "project", name: item.name, desc: item.instructions || "Saved workspace", run: async () => { closeSearch(); try { await window.MonsterAgent.projects.resume(item.id); window.MonsterApi?.navigate("agent"); } catch (error) { window.MonsterApi?.toast?.(error.message); } } }));
    const filtered = rows.slice(0, 18);
    if (!filtered.length) { list.append(el("div", "empty", tr("search.noResults", "No results found."))); return; }
    filtered.forEach(row => {
      const item = button("", "global-search-result", row.run);
      const body = el("span", "global-search-copy");
      body.append(el("b", "", row.name), el("small", "", row.desc));
      item.append(el("span", "global-search-kind", row.type), body, el("span", "global-search-arrow", "↵"));
      list.append(item);
    });
  }

  function getReasoningMap() {
    const value = readJson(REASONING_KEY, {});
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }
  function activeModel() {
    try { return window.MonsterApi?.config?.().model || $("chatModel")?.value || "auto"; }
    catch { return $("chatModel")?.value || "auto"; }
  }
  function supportedReasoningModel(model) {
    return /(^|[/:_-])(gpt-5(?:[-./:]|$)|o[134](?:[-./:]|$))/i.test(String(model || ""));
  }
  function reasoningEffort(model) {
    const id = String(model || "");
    if (!id || id === "auto" || !supportedReasoningModel(id)) return null;
    const selected = getReasoningMap()[id] || "auto";
    return ["low", "medium", "high"].includes(selected) ? selected : null;
  }
  function syncReasoningUI() {
    const model = activeModel();
    const select = $("reasoningEffort");
    const label = $("reasoningModelLabel");
    const hint = $("reasoningEffortHint");
    if (!select) return;
    const supported = supportedReasoningModel(model);
    select.value = getReasoningMap()[model] || "auto";
    select.disabled = !supported || !model || model === "auto";
    if (label) label.textContent = model || "Automatic routing";
    if (hint) hint.textContent = supported
      ? "Applied only to this model. Auto leaves the provider default unchanged."
      : "This model does not advertise the OpenAI reasoning_effort parameter. The preference is kept but not sent.";
  }

  function openSettings() {
    const modal = $("settingsModal");
    if (!modal) return;
    syncReasoningUI();
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    $("settingsClose")?.focus();
  }
  function closeSettings() {
    const modal = $("settingsModal");
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
  }

  function addMicButton() {
    const composer = document.querySelector("#composer .composer-row");
    const send = $("sendButton");
    if (!composer || !send || $("voiceInputButton")) return;
    const mic = button("Mic", "iconbtn voice-input", toggleVoiceInput);
    mic.id = "voiceInputButton";
    mic.title = "Dictate a message";
    mic.setAttribute("aria-label", "Start voice typing");
    mic.innerHTML = '<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg>';
    composer.insertBefore(mic, send);
  }
  let recognition = null, isListening = false;
  function toggleVoiceInput() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const mic = $("voiceInputButton"), input = $("promptInput");
    if (!Speech) { window.MonsterApi?.toast?.("Voice typing is not supported in this browser. Try a current Chrome or Edge."); return; }
    if (isListening) { recognition?.stop(); return; }
    recognition = new Speech();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = "", interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) finalText += chunk;
        else interim += chunk;
      }
      if (finalText) {
        input.value = (input.value.trimEnd() + (input.value.trim() ? " " : "") + finalText).trimStart();
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      mic.title = interim ? "Listening: " + interim.slice(0, 80) : "Listening…";
    };
    recognition.onerror = (event) => window.MonsterApi?.toast?.(event.error === "not-allowed" ? "Allow microphone access in your browser." : "Voice typing stopped: " + event.error);
    recognition.onend = () => {
      isListening = false;
      mic?.classList.remove("recording");
      mic?.setAttribute("aria-label", "Start voice typing");
      mic.title = "Dictate a message";
      recognition = null;
    };
    try {
      recognition.start();
      isListening = true;
      mic.classList.add("recording");
      mic.setAttribute("aria-label", "Stop voice typing");
    } catch (error) {
      window.MonsterApi?.toast?.("Could not start voice typing: " + error.message);
    }
  }

  function setupProjectInstructions() {
    const bar = document.querySelector("#page-agent .chatbar");
    if (!bar || $("projectInstructions")) return;
    const label = el("label", "project-instructions-wrap");
    label.append(el("span", "sr", "Project instructions"));
    const input = el("textarea", "project-instructions");
    input.id = "projectInstructions";
    input.rows = 1;
    input.maxLength = 12000;
    input.placeholder = "Project instructions · optional";
    input.setAttribute("aria-label", "Project-specific Agent instructions");
    label.append(input);
    bar.append(label);
    const current = window.MonsterAgent?.projects?.current?.();
    input.value = current?.instructions || "";
    input.addEventListener("input", () => window.MonsterAgent?.projects?.setInstructions?.(input.value));
    window.addEventListener("aimonster:project-loaded", (event) => {
      input.value = event.detail?.instructions || "";
      input.placeholder = event.detail?.name ? "Instructions for " + event.detail.name : "Project instructions · optional";
    });
  }

  function bind() {
    const recents = document.querySelector(".recents");
    if (recents && !$("featureNav")) {
      const nav = el("div", "feature-nav");
      const projectLink = el("a", "nl");
      projectLink.href = "#projects"; projectLink.dataset.p = "projects";
      projectLink.innerHTML = '<span class="navico"><svg class="i" aria-hidden="true"><use href="#i-folder"/></svg></span><span class="nt">Projects</span>';
      const libraryLink = el("a", "nl");
      libraryLink.href = "#library"; libraryLink.dataset.p = "library";
      libraryLink.innerHTML = '<span class="navico"><svg class="i" aria-hidden="true"><use href="#i-book"/></svg></span><span class="nt">Library</span>';
      nav.id = "featureNav";
      nav.append(projectLink, libraryLink);
      recents.parentNode.insertBefore(nav, recents);
    }
    $("librarySearch")?.addEventListener("input", renderLibrary);
    $("publicPromptSearch")?.addEventListener("input", () => { publicPromptLimit = 40; renderPublicPrompts(); });
    $("publicPromptCategory")?.addEventListener("change", () => { publicPromptLimit = 40; renderPublicPrompts(); });
    $("publicPromptSource")?.addEventListener("change", () => { publicPromptLimit = 40; renderPublicPrompts(); });
    $("publicPromptMore")?.addEventListener("click", () => { publicPromptLimit += 40; renderPublicPrompts(); });
    window.addEventListener("aimonster:prompts-updated", () => {
      if ($("page-library")?.classList.contains("active")) renderPublicPrompts();
    });
    renderLibrary();
    // The app router may activate #library before this deferred module binds.
    // Render the public catalog explicitly when the library is the initial page.
    if ($("page-library")?.classList.contains("active")) renderPublicPrompts();
    $("libraryForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = esc($("libraryTitle")?.value), prompt = esc($("libraryPrompt")?.value);
      if (!title || !prompt) { window.MonsterApi?.toast?.("Add a title and prompt first."); return; }
      const list = getLibrary();
      list.unshift({ id: uid(), title, prompt, tags: esc($("libraryTags")?.value).split(",").map((x) => x.trim()).filter(Boolean), createdAt: Date.now() });
      saveLibrary(list);
      $("libraryTitle").value = ""; $("libraryPrompt").value = ""; $("libraryTags").value = "";
      renderLibrary(); window.MonsterApi?.toast?.("Saved to Library");
    });
    $("projectsOpenAgent")?.addEventListener("click", () => { window.MonsterApi?.navigate("agent"); $("agentOpen")?.click(); });
    $("projectGrid") && renderProjects();
    window.addEventListener(PROJECTS_EVENT, renderProjects);
    window.addEventListener("free-monster:navigate", (event) => {
      const page = event.detail?.page;
      if (page === "projects") renderProjects();
      if (page === "library") { renderLibrary(); renderPublicPrompts(); }
      if (page === "settings") syncReasoningUI();
    });
    window.addEventListener("aimonster:language-change", () => {
      renderLibrary();
      if ($("page-library")?.classList.contains("active")) renderPublicPrompts();
      if (!$("globalSearch")?.hidden) renderSearch($("globalSearchInput")?.value || "");
    });

    $("globalSearchInput")?.addEventListener("input", (event) => renderSearch(event.target.value));
    $("searchChats")?.addEventListener("click", (event) => { event.preventDefault(); showSearch(); });
    $("globalSearchResults")?.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      const items = Array.from($("globalSearchResults").querySelectorAll(".global-search-result"));
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement);
      const next = current < 0
        ? (event.key === "ArrowDown" ? 0 : items.length - 1)
        : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      activeSearchIndex = next;
      items.forEach((item, index) => item.classList.toggle("selected", index === next));
      items[next].focus();
    });
    $("globalSearchInput")?.addEventListener("keydown", (event) => {
      const items = Array.from($("globalSearchResults")?.querySelectorAll(".global-search-result") || []);
      if (!items.length) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        activeSearchIndex = activeSearchIndex < 0
          ? (event.key === "ArrowDown" ? 0 : items.length - 1)
          : (activeSearchIndex + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((item, index) => item.classList.toggle("selected", index === activeSearchIndex));
        items[activeSearchIndex].focus();
      } else if (event.key === "Enter" && event.target === $("globalSearchInput")) {
        event.preventDefault(); items[activeSearchIndex < 0 ? 0 : activeSearchIndex]?.click();
      }
    });
    $("settingsSearch")?.addEventListener("input", (event) => {
      const query = event.target.value.toLowerCase();
      document.querySelectorAll(".settings-modal-section").forEach(section => { section.hidden = query && !section.textContent.toLowerCase().includes(query); });
    });
    $("greetingName")?.addEventListener("input", (event) => { try { localStorage.setItem("aimonster-display-name", event.target.value.slice(0, 32)); } catch {} });
    if ($("greetingName")) { try { $("greetingName").value = localStorage.getItem("aimonster-display-name") || ""; } catch {} }
    const pluginSearch = $("pluginSearch"), pluginList = $("connectionsList");
    if (pluginSearch && pluginList) {
      const filterPlugins = () => { const query = pluginSearch.value.toLowerCase(); Array.from(pluginList.children).forEach(card => { card.hidden = Boolean(query) && !card.textContent.toLowerCase().includes(query); }); };
      pluginSearch.addEventListener("input", filterPlugins);
      new MutationObserver(filterPlugins).observe(pluginList, { childList: true, subtree: true });
    }
    $("globalSearch")?.addEventListener("click", (event) => { if (event.target === $("globalSearch")) closeSearch(); });
    $("globalSearchClose")?.addEventListener("click", closeSearch);
    $("settingsModal")?.addEventListener("click", (event) => { if (event.target === $("settingsModal")) closeSettings(); });
    $("settingsClose")?.addEventListener("click", closeSettings);
    $("settingsTheme")?.addEventListener("click", () => { const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches); const next = dark ? "light" : "dark"; document.documentElement.dataset.theme = next; try { localStorage.setItem("fllm_theme", next); } catch {} });
    $("settingsOpenLocal")?.addEventListener("click", () => { closeSettings(); window.MonsterApi?.navigate("settings"); });
    $("settingsOpenPrivacy")?.addEventListener("click", () => { closeSettings(); window.MonsterApi?.navigate("settings"); document.querySelector('[data-section="privacy"]')?.click(); });
    $("settingsOpenPlugins")?.addEventListener("click", () => { closeSettings(); window.MonsterApi?.navigate("connections"); });
    $("reasoningEffort")?.addEventListener("change", (event) => {
      const model = activeModel();
      if (!supportedReasoningModel(model)) { event.target.value = "auto"; return; }
      const map = getReasoningMap();
      map[model] = event.target.value;
      writeJson(REASONING_KEY, map);
      syncReasoningUI();
      window.MonsterApi?.toast?.("Reasoning effort saved for " + model);
    });
    $("modelPickerToggle")?.addEventListener("click", () => setTimeout(syncReasoningUI, 0));
    $("chatModel")?.addEventListener("change", syncReasoningUI);
    document.querySelectorAll("[data-p='settings']").forEach((link) => link.addEventListener("click", (event) => {
      event.preventDefault(); event.stopImmediatePropagation(); openSettings();
    }, true));
    document.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); event.stopImmediatePropagation(); showSearch();
      } else if ((event.ctrlKey || event.metaKey) && event.key === ",") {
        event.preventDefault(); event.stopImmediatePropagation(); openSettings();
      } else if (event.key === "Escape") {
        if (!$("globalSearch")?.hidden) closeSearch();
        else if (!$("settingsModal")?.hidden) closeSettings();
      }
    }, true);
    addMicButton();
    setupProjectInstructions();
    window.MonsterI18n?.apply?.();
    syncReasoningUI();
  }

  function randomPublicPrompt(excludeId = "") {
    const items = publicPrompts || [];
    if (!items.length) return null;
    let item = items[Math.floor(Math.random() * items.length)];
    if (items.length > 1 && item.id === excludeId) item = items[(items.indexOf(item) + 1) % items.length];
    return item;
  }
  function publicPromptsSnapshot() { return publicPrompts || []; }
  window.MonsterFeatures = { reasoningEffort, renderLibrary, renderPublicPrompts, renderProjects, showSearch, openSettings, searchPublicPrompts, startPromptCatalog, randomPublicPrompt, publicPromptsSnapshot };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind, { once: true });
  else bind();
})();