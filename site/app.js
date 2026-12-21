(() => {
  "use strict";

  const PRESETS = {
    router: { label: "Free Monster Router", base: "http://127.0.0.1:4000/v1", model: "auto" },
    openrouter: { label: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "openrouter/auto" },
    groq: { label: "Groq", base: "https://api.groq.com/openai/v1", model: "" },
    cerebras: { label: "Cerebras", base: "https://api.cerebras.ai/v1", model: "" },
    google: { label: "Google AI Studio", base: "https://generativelanguage.googleapis.com/v1beta/openai", model: "" },
    custom: { label: "Custom API", base: "", model: "" }
  };
  const STORAGE = "free-monster-web-v1";
  const KEY_STORAGE = "free-monster-api-key-v1";
  const SESSION = "free-monster-chat-v1";
  const state = {
    page: "chat",
    messages: [],
    models: [],
    loading: false,
    connected: false,
    connectionLabel: "Not connected",
    key: "",
    config: { preset: "router", base: PRESETS.router.base, model: "auto", rememberKey: false }
  };
  const $ = (id) => document.getElementById(id);
  const elements = {
    pageCrumb: $("pageCrumb"), connectionDot: $("connectionDot"), connectionLabel: $("connectionLabel"),
    connectionSub: $("connectionSub"), providerPreset: $("providerPreset"), apiBase: $("apiBase"),
    apiKey: $("apiKey"), rememberKey: $("rememberKey"), defaultModel: $("defaultModel"),
    connectionResult: $("connectionResult"), chatModel: $("chatModel"), promptInput: $("promptInput"),
    chatStream: $("chatStream"), welcomeState: $("welcomeState"), sendButton: $("sendButton"),
    toast: $("toast")
  };

  function escapeText(value) { return String(value == null ? "" : value); }
  function baseUrl() { return elements.apiBase.value.trim().replace(/\/+$/, ""); }
  function headers(json) {
    const out = {};
    if (json) out["Content-Type"] = "application/json";
    if (state.key) out.Authorization = "Bearer " + state.key;
    if (state.config.preset === "openrouter") {
      out["HTTP-Referer"] = location.origin;
      out["X-Title"] = "Free Monster";
    }
    return out;
  }
  function saveSettings() {
    const previousBase = state.config.base;
    const previousPreset = state.config.preset;
    const previousKey = state.key;
    state.config = {
      preset: elements.providerPreset.value,
      base: baseUrl(),
      model: elements.defaultModel.value.trim() || (elements.providerPreset.value === "router" ? "auto" : elements.providerPreset.value === "openrouter" ? "openrouter/auto" : ""),
      rememberKey: elements.rememberKey.checked
    };
    state.key = elements.apiKey.value.trim();
    try {
      localStorage.setItem(STORAGE, JSON.stringify(state.config));
      sessionStorage.setItem(KEY_STORAGE, state.key);
      if (state.config.rememberKey && state.key) localStorage.setItem(KEY_STORAGE, state.key);
      else localStorage.removeItem(KEY_STORAGE);
    } catch (error) {
      showResult("This browser does not allow local storage. Settings will last only for this session.", "error");
    }
    const connectionChanged = previousBase !== state.config.base || previousPreset !== state.config.preset || previousKey !== state.key;
    updateConnection(connectionChanged ? false : state.connected);
  }
  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) || "null");
      if (saved && typeof saved === "object") state.config = { ...state.config, ...saved };
      const remembered = state.config.rememberKey ? localStorage.getItem(KEY_STORAGE) : "";
      state.key = remembered || sessionStorage.getItem(KEY_STORAGE) || "";
    } catch (_) { state.key = ""; }
    elements.providerPreset.value = PRESETS[state.config.preset] ? state.config.preset : "custom";
    elements.apiBase.value = state.config.base || "";
    elements.apiKey.value = state.key;
    elements.rememberKey.checked = Boolean(state.config.rememberKey);
    elements.defaultModel.value = state.config.model || "auto";
    try {
      const messages = JSON.parse(sessionStorage.getItem(SESSION) || "[]");
      if (Array.isArray(messages)) state.messages = messages.slice(-40);
    } catch (_) { state.messages = []; }
    renderMessages();
    updateConnection(false);
  }
  function updateConnection(connected) {
    state.connected = Boolean(connected);
    elements.connectionDot.classList.toggle("connected", state.connected);
    elements.connectionLabel.textContent = state.connected ? "Connected" : (state.key ? "Key saved · not tested" : "Not connected");
    const preset = PRESETS[state.config.preset];
    elements.connectionSub.textContent = state.connected ? (preset ? preset.label : "OpenAI-compatible API") : (state.config.base || "Connect a model to start");
  }
  function showResult(message, type) {
    elements.connectionResult.textContent = message;
    elements.connectionResult.className = "connection-result" + (type ? " " + type : "");
  }
  let toastTimer;
  function toast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2600);
  }
  function navigate(page) {
    if (!$( "page-" + page)) return;
    state.page = page;
    document.querySelectorAll(".page").forEach((el) => el.classList.toggle("active", el.id === "page-" + page));
    document.querySelectorAll("[data-page]").forEach((el) => el.classList.toggle("active", el.dataset.page === page));
    elements.pageCrumb.textContent = page.charAt(0).toUpperCase() + page.slice(1);
    $("sidebar").classList.remove("open");
    if (page === "models" && !state.models.length) loadModels();
    if (page === "router") loadRouterStatus();
  }
  function renderMessages() {
    elements.chatStream.replaceChildren();
    if (!state.messages.length) {
      elements.chatStream.appendChild(elements.welcomeState);
      elements.welcomeState.hidden = false;
      return;
    }
    elements.welcomeState.hidden = true;
    state.messages.forEach((message) => appendMessage(message.role, message.content, message.meta || ""));
  }
  function appendMessage(role, content, meta, cursor) {
    const row = document.createElement("article");
    row.className = "message-row " + role + (role === "error" ? " message-error" : "");
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "YOU" : role === "error" ? "!" : "M";
    const body = document.createElement("div");
    body.className = "message-body";
    const metadata = document.createElement("div");
    metadata.className = "message-meta";
    metadata.textContent = role === "user" ? "YOU" : role === "error" ? "CONNECTION ERROR" : (meta || "FREE MONSTER");
    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = escapeText(content);
    body.append(metadata, text);
    if (cursor) {
      const caret = document.createElement("span");
      caret.className = "typing-cursor";
      caret.setAttribute("aria-hidden", "true");
      text.appendChild(caret);
    }
    row.append(avatar, body);
    elements.chatStream.appendChild(row);
    elements.chatStream.scrollTop = elements.chatStream.scrollHeight;
    return text;
  }
  function persistChat() {
    try { sessionStorage.setItem(SESSION, JSON.stringify(state.messages.slice(-40))); } catch (_) {}
  }
  function validatedBase() {
    const base = baseUrl();
    if (!base) throw new Error("Add an API base URL in Settings.");
    let parsed;
    try { parsed = new URL(base); } catch (_) { throw new Error("Enter a valid absolute API URL."); }
    const localHosts = ["localhost", "127.0.0.1", "[::1]"];
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && localHosts.includes(parsed.hostname))) {
      throw new Error("Use HTTPS for remote APIs; HTTP is allowed only for localhost.");
    }
    if (parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw new Error("Do not put credentials, query parameters or fragments in the API URL.");
    }
    return base;
  }
  function endpoint(path) { return validatedBase() + path; }
  async function responseError(response) {
    let detail = "HTTP " + response.status;
    try {
      const body = await response.json();
      detail = (body.error && (body.error.message || body.error)) || body.message || detail;
    } catch (_) {
      try { detail = (await response.text()).slice(0, 240) || detail; } catch (_) {}
    }
    if (response.status === 401) return "The API key was rejected. Check the key in Settings.";
    if (response.status === 404) return "The endpoint was not found. Check that the base URL includes the correct API path (often /v1).";
    if (response.status === 429) return "The provider rate limit was reached. Try another model or provider.";
    return String(detail);
  }
  async function loadModels() {
    const list = $("modelList");
    list.innerHTML = '<div class="empty-panel"><div class="empty-icon">⌘</div><strong>Loading provider models…</strong><p>Contacting the connected endpoint.</p></div>';
    try {
      const response = await fetch(endpoint("/models"), { headers: headers(false) });
      if (!response.ok) throw new Error(await responseError(response));
      const data = await response.json();
      state.models = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
      state.models.sort((a, b) => String(a.id).localeCompare(String(b.id)));
      renderModels();
      populateModelSelect();
      updateConnection(true);
      toast(state.models.length + " models loaded");
    } catch (error) {
      state.models = [];
      list.innerHTML = "";
      const panel = document.createElement("div");
      panel.className = "empty-panel";
      const title = document.createElement("strong");
      title.textContent = "Could not load models";
      const detail = document.createElement("p");
      detail.textContent = friendlyError(error);
      const button = document.createElement("button");
      button.className = "primary-button";
      button.textContent = "Open settings";
      button.addEventListener("click", () => navigate("settings"));
      panel.append(title, detail, button);
      list.appendChild(panel);
      $("modelCount").textContent = "Unavailable";
      updateConnection(false);
    }
  }
  function populateModelSelect() {
    const preset = elements.providerPreset.value;
    const supportsAuto = preset === "router" || preset === "openrouter";
    const fallback = preset === "router" ? "auto" : preset === "openrouter" ? "openrouter/auto" : "";
    const selected = elements.defaultModel.value.trim() || fallback;
    elements.chatModel.replaceChildren();
    if (supportsAuto) {
      const auto = document.createElement("option");
      auto.value = fallback;
      auto.textContent = fallback + (preset === "router" ? " · smart routing" : " · automatic routing");
      elements.chatModel.appendChild(auto);
    } else {
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Select a model…";
      elements.chatModel.appendChild(placeholder);
    }
    state.models.forEach((model) => {
      if (!model.id) return;
      const option = document.createElement("option");
      option.value = model.id;
      option.textContent = model.id;
      elements.chatModel.appendChild(option);
    });
    if (selected && !Array.from(elements.chatModel.options).some((o) => o.value === selected)) {
      const manual = document.createElement("option");
      manual.value = selected;
      manual.textContent = selected + " · manual";
      elements.chatModel.appendChild(manual);
    }
    if (selected && Array.from(elements.chatModel.options).some((o) => o.value === selected)) {
      elements.chatModel.value = selected;
    } else if (!supportsAuto && state.models.length) {
      elements.chatModel.value = state.models[0].id;
      elements.defaultModel.value = state.models[0].id;
    } else {
      elements.chatModel.value = fallback;
    }
  }
  function renderModels() {
    const list = $("modelList");
    const query = $("modelSearch").value.trim().toLowerCase();
    const models = state.models.filter((m) => String(m.id || "").toLowerCase().includes(query) || String(m.owned_by || "").toLowerCase().includes(query));
    $("modelCount").textContent = models.length + " / " + state.models.length + " models";
    list.replaceChildren();
    if (!models.length) {
      const empty = document.createElement("div");
      empty.className = "empty-panel";
      empty.textContent = state.models.length ? "No models match this search." : "No models available from this endpoint.";
      list.appendChild(empty);
      return;
    }
    models.forEach((model) => {
      const row = document.createElement("div");
      row.className = "model-item";
      const avatar = document.createElement("div");
      avatar.className = "model-avatar";
      avatar.textContent = "⌘";
      const info = document.createElement("div");
      info.className = "model-info";
      const name = document.createElement("strong");
      name.textContent = model.id;
      const owner = document.createElement("small");
      owner.textContent = model.owned_by || "Provider model";
      info.append(name, owner);
      const id = document.createElement("span");
      id.className = "model-id";
      id.textContent = model.id;
      const select = document.createElement("button");
      select.className = "secondary-button";
      select.textContent = "Use model";
      select.addEventListener("click", () => {
        elements.chatModel.value = model.id;
        elements.defaultModel.value = model.id;
        saveSettings();
        navigate("chat");
        elements.promptInput.focus();
        toast("Selected " + model.id);
      });
      row.append(avatar, info, id, select);
      list.appendChild(row);
    });
  }
  function friendlyError(error) {
    if (error instanceof TypeError) return "The browser could not reach this endpoint. It may be offline or block cross-origin browser requests (CORS). Check the URL and provider's CORS support.";
    return error && error.message ? error.message : "Unknown connection error.";
  }
  async function testConnection() {
    saveSettings();
    showResult("Checking endpoint…", "");
    try {
      const response = await fetch(endpoint("/models"), { headers: headers(false) });
      if (!response.ok) throw new Error(await responseError(response));
      const data = await response.json();
      const count = Array.isArray(data.data) ? data.data.length : Array.isArray(data.models) ? data.models.length : 0;
      state.models = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
      populateModelSelect();
      renderModels();
      updateConnection(true);
      showResult("Connected successfully. " + count + " model(s) discovered.", "success");
      toast("Provider connected");
    } catch (error) {
      updateConnection(false);
      showResult(friendlyError(error), "error");
    }
  }
  async function readStream(response, output) {
    if (!response.body || !response.body.getReader) {
      const data = await response.json();
      const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      output.textContent = typeof content === "string" ? content : JSON.stringify(content || data);
      return output.textContent;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    let finished = false;
    while (!finished) {
      const result = await reader.read();
      finished = result.done;
      buffer += decoder.decode(result.value || new Uint8Array(), { stream: !finished });
      let split = buffer.indexOf("\n");
      while (split >= 0) {
        const line = buffer.slice(0, split).trim();
        buffer = buffer.slice(split + 1);
        split = buffer.indexOf("\n");
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const event = JSON.parse(payload);
          const delta = event.choices && event.choices[0] && event.choices[0].delta;
          const part = delta && delta.content;
          if (typeof part === "string") {
            full += part;
            output.textContent = full;
            elements.chatStream.scrollTop = elements.chatStream.scrollHeight;
          } else if (Array.isArray(part)) {
            const textPart = part.filter((item) => item && item.type === "text").map((item) => item.text || "").join("");
            full += textPart;
            output.textContent = full;
          }
        } catch (_) {}
      }
    }
    if (buffer.trim().startsWith("data:")) {
      const payload = buffer.trim().slice(5).trim();
      if (payload && payload !== "[DONE]") {
        try {
          const event = JSON.parse(payload);
          const part = event.choices && event.choices[0] && event.choices[0].delta && event.choices[0].delta.content;
          if (typeof part === "string") full += part;
        } catch (_) {}
      }
    }
    output.textContent = full;
    return full;
  }
  async function sendMessage() {
    if (state.loading) return;
    const prompt = elements.promptInput.value.trim();
    if (!prompt) return;
    if (!baseUrl()) {
      navigate("settings");
      showResult("Connect a provider before sending messages.", "error");
      return;
    }
    saveSettings();
    state.messages.push({ role: "user", content: prompt });
    elements.promptInput.value = "";
    elements.promptInput.style.height = "auto";
    renderMessages();
    const model = elements.chatModel.value || elements.defaultModel.value.trim();
    if (!model) {
      state.messages.pop();
      renderMessages();
      showResult("Load the provider's models and select one before sending a message.", "error");
      navigate("settings");
      return;
    }
    const assistantText = appendMessage("assistant", "", "GENERATING", true);
    state.loading = true;
    elements.sendButton.disabled = true;
    try {
      const response = await fetch(endpoint("/chat/completions"), {
        method: "POST",
        headers: headers(true),
        body: JSON.stringify({ model: model, messages: state.messages.map((m) => ({ role: m.role, content: m.content })), stream: true })
      });
      if (!response.ok) throw new Error(await responseError(response));
      const answer = await readStream(response, assistantText);
      const finalAnswer = answer || "(The model returned an empty response.)";
      assistantText.textContent = finalAnswer;
      state.messages.push({ role: "assistant", content: finalAnswer, meta: model });
      updateConnection(true);
      persistChat();
    } catch (error) {
      assistantText.parentElement.parentElement.remove();
      const message = friendlyError(error);
      appendMessage("error", message);
      toast("Message failed");
      updateConnection(false);
    } finally {
      state.loading = false;
      elements.sendButton.disabled = false;
      elements.promptInput.focus();
    }
  }
  async function loadRouterStatus() {
    const container = $("routerStatus");
    container.innerHTML = '<div class="empty-panel wide-empty"><strong>Checking Router…</strong><p>Requesting status from the connected Free Monster Router.</p></div>';
    try {
      const base = validatedBase().replace(/\/v1\/?$/, "");
      if (!base) throw new Error("Connect to a Free Monster Router first.");
      const response = await fetch(base + "/admin/api/status", { headers: headers(false) });
      if (!response.ok) throw new Error(await responseError(response));
      const status = await response.json();
      const values = [
        ["Providers with keys", status.providers_with_keys],
        ["Available models", status.models],
        ["Healthy routes", status.healthy_targets],
        ["Uptime", Math.floor((status.uptime_s || 0) / 60) + " min"]
      ];
      container.replaceChildren();
      values.forEach((entry) => {
        const card = document.createElement("div");
        card.className = "stat-card";
        const label = document.createElement("small");
        label.textContent = entry[0];
        const value = document.createElement("strong");
        value.textContent = entry[1] == null ? "—" : entry[1];
        card.append(label, value);
        container.appendChild(card);
      });
      const note = document.createElement("div");
      note.className = "router-note";
      const dot = document.createElement("span");
      dot.className = "live-dot";
      const detail = document.createElement("p");
      detail.textContent = "Router v" + (status.version || "unknown") + " · " + (status.strategy || "default") + " routing strategy · " + (status.targets || 0) + " total routes.";
      note.append(dot, detail);
      container.appendChild(note);
    } catch (error) {
      container.replaceChildren();
      const panel = document.createElement("div");
      panel.className = "empty-panel wide-empty";
      const title = document.createElement("strong");
      title.textContent = "Router status unavailable";
      const message = document.createElement("p");
      message.textContent = friendlyError(error);
      const button = document.createElement("button");
      button.className = "primary-button";
      button.textContent = "Open settings";
      button.addEventListener("click", () => navigate("settings"));
      panel.append(title, message, button);
      container.appendChild(panel);
    }
  }
  function clearHistory() {
    state.messages = [];
    persistChat();
    renderMessages();
    toast("Chat history cleared");
  }
  function clearSettings() {
    localStorage.removeItem(STORAGE);
    localStorage.removeItem(KEY_STORAGE);
    sessionStorage.removeItem(KEY_STORAGE);
    state.key = "";
    state.models = [];
    state.config = { preset: "router", base: PRESETS.router.base, model: "auto", rememberKey: false };
    elements.providerPreset.value = "router";
    elements.apiBase.value = state.config.base;
    elements.apiKey.value = "";
    elements.rememberKey.checked = false;
    elements.defaultModel.value = "auto";
    elements.chatModel.replaceChildren(new Option("auto · smart routing", "auto"));
    updateConnection(false);
    showResult("Saved settings and API keys removed from this browser.", "success");
    toast("Browser connection data removed");
  }
  function selectPreset() {
    const preset = PRESETS[elements.providerPreset.value];
    if (!preset) return;
    elements.apiBase.value = preset.base;
    elements.defaultModel.value = preset.model || "";
    state.models = [];
    saveSettings();
    populateModelSelect();
    renderModels();
  }
  function bindEvents() {
    document.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.page)));
    document.querySelectorAll("[data-goto]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.goto)));
    document.querySelectorAll("[data-prompt]").forEach((button) => button.addEventListener("click", () => {
      elements.promptInput.value = button.dataset.prompt;
      elements.promptInput.focus();
      elements.promptInput.dispatchEvent(new Event("input"));
    }));
    document.querySelector(".brand").addEventListener("click", (event) => { event.preventDefault(); navigate("chat"); });
    $("openSettings").addEventListener("click", () => navigate("settings"));
    $("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
    $("providerPreset").addEventListener("change", selectPreset);
    $("saveConnection").addEventListener("click", () => { saveSettings(); showResult("Settings saved in this browser.", "success"); toast("Settings saved"); });
    $("testConnection").addEventListener("click", testConnection);
    $("refreshModels").addEventListener("click", loadModels);
    $("refreshStatus").addEventListener("click", loadRouterStatus);
    $("modelSearch").addEventListener("input", renderModels);
    $("toggleKey").addEventListener("click", () => {
      const input = elements.apiKey;
      input.type = input.type === "password" ? "text" : "password";
      $("toggleKey").textContent = input.type === "password" ? "Show" : "Hide";
    });
    $("clearHistory").addEventListener("click", clearHistory);
    $("clearSettings").addEventListener("click", clearSettings);
    $("newChat").addEventListener("click", clearHistory);
    $("sendButton").addEventListener("click", sendMessage);
    elements.promptInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); }
    });
    elements.promptInput.addEventListener("input", () => {
      elements.promptInput.style.height = "auto";
      elements.promptInput.style.height = Math.min(elements.promptInput.scrollHeight, 180) + "px";
    });
    elements.chatModel.addEventListener("change", () => { elements.defaultModel.value = elements.chatModel.value; saveSettings(); });
    elements.apiBase.addEventListener("change", () => {
      state.models = [];
      saveSettings();
      populateModelSelect();
      renderModels();
    });
    elements.defaultModel.addEventListener("change", () => {
      saveSettings();
      populateModelSelect();
    });
    elements.apiKey.addEventListener("change", saveSettings);
    elements.rememberKey.addEventListener("change", saveSettings);
    document.addEventListener("keydown", (event) => {
      if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.key === "1") navigate("chat");
      if (event.key === "2") navigate("models");
      if (event.key === "4") navigate("router");
      if (event.key === "Escape") $("sidebar").classList.remove("open");
    });
  }
  loadSettings();
  bindEvents();
  populateModelSelect();
})();