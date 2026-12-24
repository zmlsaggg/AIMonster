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
  let publicPrompts = null, publicPromptsRequest = null, publicPromptLimit = 40;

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
        button(tr("library.delete", "Delete"), "btn s ghost", () => {
          saveLibrary(getLibrary().filter((entry) => entry.id !== item.id));
          renderLibrary();
        })
      );
      card.append(head, content, actions);
      list.append(card);
    });
  }

  async function loadPublicPrompts() {
    if (publicPrompts) return publicPrompts;
    if (!publicPromptsRequest) {
      publicPromptsRequest = (async () => {
        const response = await fetch("data/prompts.json", { cache: "force-cache", signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error("Prompt collection returned HTTP " + response.status);
        const data = await response.json();
        if (!Array.isArray(data.prompts)) throw new Error("Prompt collection has an invalid format.");
        publicPrompts = data.prompts.filter((item) => item && typeof item.title === "string" && typeof item.prompt === "string" && item.prompt.length > 30);
        const select = $("publicPromptCategory");
        if (select) {
          const categories = [...new Set(publicPrompts.map((item) => item.category).filter(Boolean))].sort();
          select.replaceChildren(new Option(tr("library.allCategories", "All categories"), ""), ...categories.map((category) => new Option(category, category)));
        }
        return publicPrompts;
      })().catch((error) => { publicPromptsRequest = null; throw error; });
    }
    return publicPromptsRequest;
  }

  function savePublicPrompt(item, index) {
    const id = "prompts-chat-" + index;
    const saved = getLibrary();
    if (saved.some((entry) => entry.id === id)) {
      window.MonsterApi?.toast?.(tr("library.alreadySaved", "This prompt is already in your Library."));
      return;
    }
    saved.unshift({ id, title: item.title, prompt: item.prompt, tags: [item.category || "General", "prompts.chat"], createdAt: Date.now() });
    saveLibrary(saved);
    renderLibrary();
    window.MonsterApi?.toast?.(tr("library.saved", "Added to your Library."));
  }

  function renderPublicPrompts() {
    const list = $("publicPromptList");
    if (!list) return;
    const search = esc($("publicPromptSearch")?.value).toLowerCase();
    const category = $("publicPromptCategory")?.value || "";
    const count = $("publicPromptCount"), more = $("publicPromptMore");
    loadPublicPrompts().then((items) => {
      const filtered = items.map((item, index) => ({ ...item, index })).filter((item) =>
        (!category || item.category === category) &&
        (!search || (item.title + " " + item.prompt + " " + item.category + " " + item.author).toLowerCase().includes(search))
      );
      const shown = filtered.slice(0, publicPromptLimit);
      if (count) count.textContent = filtered.length + " " + tr("library.savedPrompts", "prompts");
      list.replaceChildren();
      if (!shown.length) {
        list.append(el("div", "empty", tr("common.noPromptMatches", "No matching prompts. Try another search or category.")));
      } else {
        shown.forEach((item) => {
          const card = el("article", "card public-prompt-card");
          const head = el("div", "library-card-head");
          head.append(el("h3", "", item.title), el("span", "chip", item.category || "General"));
          const body = el("p", "library-prompt public-prompt-text", item.prompt);
          const author = el("p", "muted xs", item.author ? "By " + item.author + " · CC0" : "prompts.chat · CC0");
          const actions = el("div", "row library-actions");
          actions.append(
            button(tr("library.useChat", "Use in chat"), "btn s p", () => useText(item.prompt, "chat")),
            button(tr("library.useAgent", "Use in Agent"), "btn s", () => useText(item.prompt, "agent")),
            button(tr("library.addToLibrary", "Add to my Library"), "btn s ghost", () => savePublicPrompt(item, item.index))
          );
          card.append(head, body, author, actions);
          list.append(card);
        });
      }
      if (more) {
        more.hidden = shown.length >= filtered.length;
        more.disabled = shown.length >= filtered.length;
      }
    }).catch((error) => {
      list.replaceChildren(el("div", "empty", tr("library.loadFailed", "Could not load the prompt collection: ") + error.message));
      if (count) count.textContent = tr("library.catalogUnavailable", "Prompt collection unavailable");
      if (more) more.hidden = true;
    });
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

  let searchSequence = 0;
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
  }
  async function renderSearch(query) {
    const token = ++searchSequence;
    const list = $("globalSearchResults");
    if (!list) return;
    list.replaceChildren();
    const q = esc(query).toLowerCase();
    const rows = [];
    const commands = [
      ["New chat", "Start a new conversation", "newchat"],
      ["Projects", "Open saved workspaces", "projects"],
      ["Library", "Saved prompts and templates", "library"],
      ["Plugins", "Connected accounts and integrations", "connections"],
      ["Models", "Browse available models", "models"],
      ["Agent", "Work with a local project folder", "agent"],
      ["Settings", "Preferences, privacy, and local server", "settings"]
    ];
    commands.filter(([name, desc]) => !q || (name + " " + desc).toLowerCase().includes(q))
      .forEach(([name, desc, route]) => rows.push({ type: "command", name, desc, run: () => { closeSearch(); if (route === "newchat") window.MonsterApi?.createChat?.(); else window.MonsterApi?.navigate(route); } }));
    const catalog = window.MonsterApi?.searchCatalog?.(q) || { providers: [], models: [] };
    catalog.providers.forEach(provider => rows.push({ type: "provider", name: provider.name, desc: provider.desc, run: () => { closeSearch(); window.MonsterApi?.openProviderCatalog?.(provider.slug); } }));
    catalog.models.forEach(model => rows.push({ type: "model", name: model.name, desc: model.desc, run: () => { closeSearch(); window.MonsterApi?.openModelCatalog?.(model.id); } }));
    const chats = window.MonsterApi?.searchChats?.(q) || [];
    chats.forEach((chat) => rows.push({
      type: "chat", name: chat.title || "Untitled chat", desc: chat.excerpt || "Conversation",
      run: () => { closeSearch(); window.MonsterApi?.openChatById?.(chat.id); }
    }));
    getLibrary().filter((item) => !q || (item.title + " " + item.prompt).toLowerCase().includes(q)).slice(0, 6)
      .forEach((item) => rows.push({ type: "library", name: item.title, desc: item.prompt.slice(0, 130), run: () => { closeSearch(); useText(item.prompt); } }));
    const projects = await window.MonsterAgent?.projects?.list?.().catch?.(() => []) || [];
    if (token !== searchSequence) return;
    projects.filter((item) => !q || (item.name + " " + item.instructions).toLowerCase().includes(q)).slice(0, 6)
      .forEach((item) => rows.push({ type: "project", name: item.name, desc: item.instructions || "Saved workspace", run: async () => { closeSearch(); try { await window.MonsterAgent.projects.resume(item.id); window.MonsterApi?.navigate("agent"); } catch (error) { window.MonsterApi?.toast?.(error.message); } } }));
    const filtered = rows.slice(0, 18);
    if (!filtered.length) { list.append(el("div", "empty", "No results found.")); return; }
    filtered.forEach((row) => {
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
    $("publicPromptMore")?.addEventListener("click", () => { publicPromptLimit += 40; renderPublicPrompts(); });
    renderLibrary(); renderPublicPrompts();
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
    window.addEventListener("aimonster:language-change", () => { renderLibrary(); renderPublicPrompts(); });

    $("globalSearchInput")?.addEventListener("input", (event) => renderSearch(event.target.value));
    $("searchChats")?.addEventListener("click", (event) => { event.preventDefault(); showSearch(); });
    $("globalSearchResults")?.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      const items = Array.from($("globalSearchResults").querySelectorAll(".global-search-result"));
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement);
      const next = current < 0 ? 0 : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((item, index) => item.classList.toggle("selected", index === next));
      items[next].focus();
    });
    let activeSearchIndex = 0;
    $("globalSearchInput")?.addEventListener("keydown", (event) => {
      const items = Array.from($("globalSearchResults")?.querySelectorAll(".global-search-result") || []);
      if (!items.length) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault(); activeSearchIndex = (activeSearchIndex + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((item, index) => item.classList.toggle("selected", index === activeSearchIndex));
        items[activeSearchIndex].focus();
      } else if (event.key === "Enter" && event.target === $("globalSearchInput")) {
        event.preventDefault(); items[activeSearchIndex]?.click();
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

  window.MonsterFeatures = { reasoningEffort, renderLibrary, renderPublicPrompts, renderProjects, showSearch, openSettings };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind, { once: true });
  else bind();
})();