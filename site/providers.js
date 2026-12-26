// Several providers at once, called straight from the browser: which are on, their keys, and which one answers.
// Also draws the provider list of the Settings page, for this browser and for the local server.
(() => {
  "use strict";
  const ON_KEY = "free-monster-providers-v1", KEYS_KEY = "free-monster-provider-keys-v1";
  const FIRST = ["groq-cloud", "google-ai-studio", "openrouter", "cerebras", "nvidia-nim", "sambanova", "cohere", "z-ai", "huggingface-router", "modelscope", "siliconflow"];
  const MAX_TRIES = 8, HEADER_TIMEOUT = 30000;

  const cleanBase = (p) => String(p.openai_base_url || "").replace(/\/+$/, "");
  const chatModels = (p) => (p.models || []).filter((m) => m.id && (m.kind || "chat") === "chat");
  const usable = (p) => /^https:\/\/[^{}?#@]+$/.test(cleanBase(p)) && p.openai_compatible !== false && !p.needs?.length && chatModels(p).length > 0;

  function createProviders({ fetch: send = (...a) => fetch(...a), local, session, now = Date.now } = {}) {
    const read = (storage, key, fallback) => { try { return JSON.parse(storage?.getItem(key)) || fallback; } catch { return fallback; } };
    const write = (storage, key, value) => { try { if (value === null) storage.removeItem(key); else storage.setItem(key, JSON.stringify(value)); } catch { /* storage is blocked */ } };
    let list = [], bySlug = new Map(), remember = false;
    let usageByProvider = new Map(), usageByModel = new Map();
    const saved = read(local, ON_KEY, []);
    let on = new Set(Array.isArray(saved) ? saved : []), keys = {};
    const resting = new Map();

    const persist = () => { write(local, ON_KEY, [...on]); write(session, KEYS_KEY, keys); write(local, KEYS_KEY, remember && Object.keys(keys).length ? keys : null); };
    const noKey = (p) => p.anonymous_key != null;
    const ready = (p) => on.has(p.slug) && (noKey(p) || Boolean(keys[p.slug]));
    const active = () => list.filter(ready);
    const idOf = (p, m) => p.slug + "/" + m.id;

    /** "auto": providers with your own key first (they are faster); the first model of every provider, then the second ones… Those that failed lately go last. */
    function candidates(model, options = {}) {
      if (model !== "auto") {
        const slug = model.split("/")[0], p = bySlug.get(slug);
        const primary = p && ready(p) ? [{ p, model: model.slice(slug.length + 1) }] : [];
        if (!options.allowFallback) return primary;
        // Keep the requested model first, then offer other enabled free-provider routes.
        // Never retry a sibling model on the same provider after its key was rate-limited.
        const alternatives = candidates("auto").filter((candidate) => candidate.p.slug !== slug);
        return [...primary, ...alternatives].slice(0, MAX_TRIES);
      }
      const enabled = active().filter((p) => !p.explicit_only)
        .sort((a, b) => Boolean(keys[b.slug]) - Boolean(keys[a.slug]));
      const providerLoadScore = (provider) => {
        const requests = usageByProvider.get(provider.slug)?.requests || 0;
        const latencies = [...usageByModel.entries()]
          .filter(([id, stat]) => id.startsWith(provider.slug + "/") && Number.isFinite(stat.p50))
          .map(([, stat]) => stat.p50);
        const p50 = latencies.length ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length : null;
        const usePenalty = Math.min(0.18, requests * 0.012);
        const latencyPenalty = p50 == null ? 0 : Math.min(0.24, Math.max(0, p50 - 1500) / 90000);
        return usePenalty + latencyPenalty;
      };
      const providers = enabled.map((provider, index) => ({ provider, index, load: providerLoadScore(provider) }))
        .sort((a, b) => a.load - b.load || a.index - b.index).map((entry) => entry.provider);
      const modelLoadScore = (provider, model) => {
        const stats = usageByModel.get(provider.slug + "/" + model.id);
        if (!stats) return 0.012; // unmeasured is neutral, not automatically better than a known fast route
        const uses = Math.min(0.05, stats.requests * 0.003);
        const latency = stats.p50 == null ? 0.008 : Math.min(0.28, Math.max(0, stats.p50 - 1500) / 60000);
        return uses + latency;
      };
      const modelLists = providers.map((provider) => ({
        provider,
        models: chatModels(provider).map((model, index) => ({ model, index, load: modelLoadScore(provider, model) }))
          .sort((a, b) => a.load - b.load || a.index - b.index).map((entry) => entry.model)
      }));
      const depth = Math.max(0, ...modelLists.map((entry) => entry.models.length)), all = [];
      for (let i = 0; i < depth; i++) for (const entry of modelLists) {
        const model = entry.models[i];
        if (model) all.push({ p: entry.provider, model: model.id });
      }
      const rests = (c) => (Math.max(resting.get(c.p.slug) || 0, resting.get(c.p.slug + "/" + c.model) || 0) > now() ? 1 : 0);
      return all.map((c, i) => ({ c, i, rest: rests(c) }))
        .sort((a, b) => a.rest - b.rest || a.i - b.i)
        .slice(0, MAX_TRIES).map((x) => x.c);
    }

    async function call(p, body, signal, timeoutMs = HEADER_TIMEOUT) {
      const key = keys[p.slug] || p.anonymous_key || "", control = new AbortController();
      const stop = () => control.abort(signal.reason), timer = setTimeout(() => control.abort(new Error("no answer in " + Math.ceil(timeoutMs / 1000) + " seconds")), timeoutMs);
      if (signal?.aborted) stop(); else signal?.addEventListener("abort", stop, { once: true });
      try {
        return await send(cleanBase(p) + "/chat/completions", { method: "POST", signal: control.signal, headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify(body) });
      } finally { clearTimeout(timer); signal?.removeEventListener("abort", stop); }
    }
    const errorText = async (response) => {
      const text = await response.text().catch(() => "");
      let detail = text; try { const j = JSON.parse(text); detail = j.error?.message || j.message || j.error || text; } catch { /* plain text */ }
      return "HTTP " + response.status + (typeof detail === "string" && detail ? ": " + detail.slice(0, 160) : "");
    };
    const networkText = (error) => (error instanceof TypeError ? "not reachable from a browser (offline, or it blocks other websites)" : error.message);

    /** One chat request. With "auto" a provider that fails is skipped for a while and the next one is asked. */
    async function request(body, signal, options = {}) {
      const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(1000, Math.min(HEADER_TIMEOUT, Math.trunc(options.timeoutMs))) : HEADER_TIMEOUT;
      const maxTries = Number.isFinite(options.maxTries) ? Math.max(1, Math.min(MAX_TRIES, Math.trunc(options.maxTries))) : MAX_TRIES;
      const tries = candidates(body.model, options).slice(0, maxTries), failed = [];
      const pausedUntil = (candidate) => Math.max(resting.get(candidate.p.slug) || 0, resting.get(candidate.p.slug + "/" + candidate.model) || 0);
      if (!tries.length) throw new Error(active().length ? body.model === "auto" ? "auto only uses free providers, and none is on. Pick a model by name, or turn one on: Providers." : "This model's provider is off. Pick another model." : "Turn on a provider first: Providers.");
      const retryAfterMs = (headers) => {
        const value = headers?.get?.("retry-after") || headers?.get?.("x-ratelimit-reset-requests") || headers?.get?.("ratelimit-reset") || "";
        if (!value) return null;
        const seconds = Number(value);
        const ms = Number.isFinite(seconds) ? (seconds > 1e9 ? seconds * 1000 - now() : seconds * 1000) : Date.parse(value) - now();
        return Number.isFinite(ms) && ms > 0 ? Math.min(24 * 3600e3, Math.max(1000, ms)) : null;
      };
      const isQuota = (message) => /(?:daily|monthly|weekly|per[- ]day|per[- ]month).{0,120}(?:limit|quota|request|token|credit)|(?:quota|credits?|allowance).{0,90}(?:exceed|exhaust|reached|used up|deplet|limit)|(?:limit|allowance).{0,90}(?:exceed|exhaust|reached|used up|deplet)|out of (?:free )?credits|insufficient credits|free quota|free resources|prevent abuse.{0,100}(?:free|quota|request|account)|accounts? .{0,100}(?:not been recharged|not recharged|need(?:s)? to be recharged)|not been recharged|recharge.{0,80}(?:free|quota|limit|account)|(?:free|quota|limit).{0,80}(?:top[ -]?up|recharg)|only (?:try|make|send)\s+\d+\s+(?:more\s+)?(?:requests?|times?)/i.test(String(message || ""));
      const notifyFallback = (index, served, failure) => {
        const next = tries.slice(index + 1).find((candidate) => pausedUntil(candidate) <= now());
        if (next && typeof options.onFallback === "function") {
          try { options.onFallback({ from: served, to: next.p.slug + "/" + next.model, error: failure }); } catch { /* telemetry must not break failover */ }
        }
      };
      for (let index = 0; index < tries.length; index++) {
        const { p, model } = tries[index], served = p.slug + "/" + model;
        const cooling = pausedUntil(tries[index]);
        if (cooling > now()) {
          failed.push(p.name + ": provider is cooling down after a recent rate-limit or quota response");
          notifyFallback(index, served, "provider is cooling down");
          continue;
        }
        let failure = "";
        try {
          const response = await call(p, { ...body, model }, signal, timeoutMs);
          if (response.ok) {
            let payload = null;
            try { payload = typeof response.clone === "function" ? await response.clone().json() : null; } catch { /* non-JSON success response */ }
            const embeddedError = typeof payload?.error === "string" ? payload.error : payload?.error?.message || "";
            if (!embeddedError || !isQuota(embeddedError)) return { response, served };
            failure = embeddedError;
          } else {
            failure = await errorText(response);
          }
          const status = Number(response.status) || 0;
          const quota = isQuota(failure);
          let cooldown = retryAfterMs(response.headers);
          if (cooldown == null) {
            if (/(?:daily|per[- ]day)/i.test(failure)) {
              const date = new Date(now());
              cooldown = Math.max(60e3, Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1) - now());
            } else if (quota) cooldown = 24 * 3600e3;
            else if (status === 429) cooldown = 60e3;
            else if (status === 402) cooldown = 6 * 3600e3;
            else if (status === 401 || status === 403) cooldown = 10 * 60e3;
            else if (status >= 500) cooldown = 90e3;
            else cooldown = 5 * 60e3;
          }
          // Rate limits and exhausted quotas are usually scoped to the provider key, not one model.
          const providerWide = quota || status === 401 || status === 402 || status === 403 || status === 429 || status >= 500;
          resting.set(providerWide ? p.slug : served, now() + cooldown);
          failed.push(p.name + ": " + failure);
          notifyFallback(index, served, failure);
        } catch (error) {
          if (signal?.aborted) throw error;
          resting.set(p.slug, now() + 300000);
          failure = networkText(error);
          failed.push(p.name + ": " + failure);
          notifyFallback(index, served, failure);
        }
      }
      const message = (failed.length > 1 ? "No provider answered. " : "") + failed.join(" · ");
      const last = tries.find((candidate) => pausedUntil(candidate) > now());
      const status = last ? 429 : 0;
      throw Object.assign(new Error(message), { status, retryAfterMs: last ? pausedUntil(last) - now() : undefined });
    }
    return {
      get all() { return list; }, active, ready, noKey, request,
      isOn: (slug) => on.has(slug), keyOf: (slug) => keys[slug] || "",
      has: (slug) => bySlug.has(slug), keys: () => ({ ...keys }),
      setCatalog(providers) {
        const rank = (p) => { const i = FIRST.indexOf(p.slug); return noKey(p) ? -1 : i < 0 ? FIRST.length : i; };
        list = providers.filter(usable).sort((a, b) => rank(a) - rank(b) || chatModels(b).length - chatModels(a).length);
        bySlug = new Map(list.map((p) => [p.slug, p]));
      },
      setRemember(value) {
        if (!Object.keys(keys).length) keys = { ...(value ? read(local, KEYS_KEY, {}) : {}), ...read(session, KEYS_KEY, {}) };
        remember = Boolean(value); persist();
      },
      toggle(slug, value) { if (value) { on.add(slug); resting.delete(slug); } else on.delete(slug); persist(); },
      setKey(slug, key) { if (key) { keys[slug] = key; resting.delete(slug); on.add(slug); } else { delete keys[slug]; } persist(); },
      clear() { on = new Set(); keys = {}; remember = false; persist(); },
      models: () => active().flatMap((p) => chatModels(p).map((m) => ({ id: idOf(p, m), name: m.name || m.id, owned_by: p.name, explicit_only: Boolean(p.explicit_only) }))),
      candidateOrder(model = "auto") { return candidates(model).map((candidate) => candidate.p.slug + "/" + candidate.model); },
      candidateDiagnostics(model = "auto") {
        return candidates(model).map((candidate) => ({
          route: candidate.p.slug + "/" + candidate.model,
          providerRequests: usageByProvider.get(candidate.p.slug)?.requests || 0,
          modelRequests: usageByModel.get(candidate.p.slug + "/" + candidate.model)?.requests || 0,
          p50: usageByModel.get(candidate.p.slug + "/" + candidate.model)?.p50 ?? null
        }));
      },
      setUsageHistory(history) {
        const providers = new Map(), models = new Map();
        for (const item of Array.isArray(history) ? history : []) {
          const id = String(item?.model || "");
          const slash = id.indexOf("/");
          if (slash < 1 || id === "auto") continue;
          const provider = id.slice(0, slash), duration = Math.max(0, Number(item.duration) || 0);
          const providerStat = providers.get(provider) || { requests: 0 };
          providerStat.requests++; providers.set(provider, providerStat);
          const modelStat = models.get(id) || { requests: 0, latencies: [] };
          modelStat.requests++;
          if (item.ok && duration > 0) modelStat.latencies.push(duration);
          models.set(id, modelStat);
        }
        for (const stat of models.values()) {
          stat.latencies.sort((a, b) => a - b);
          stat.p50 = stat.latencies.length ? stat.latencies[Math.floor((stat.latencies.length - 1) * 0.5)] : null;
          delete stat.latencies;
        }
        usageByProvider = providers;
        usageByModel = models;
      },
      modelCount: (p) => chatModels(p).length,
      async test(slug) {
        const p = bySlug.get(slug), started = now();
        try {
          const response = await call(p, { model: chatModels(p)[0].id, messages: [{ role: "user", content: "Reply with OK" }], max_tokens: 16 });
          if (!response.ok) return { ok: false, status: response.status, text: await errorText(response) };
          await response.body?.cancel?.(); resting.delete(slug);
          return { ok: true, text: "Works · " + ((now() - started) / 1000).toFixed(1) + " s" };
        } catch (error) { return { ok: false, text: networkText(error) }; }
      },
    };
  }

  /**
   * What makes the keys of this browser and of the local server the same again. mine: { slug: key }; theirs: { slug: [keys] }.
   * seen: hashes of the keys both sides had before (tells "removed over there" from "new here"); gone: hash of the key removed or replaced here since.
   */
  function reconcile({ mine, theirs, skip = [], seen = {}, gone = {}, hash, has }) {
    const plan = { add: {}, remove: {}, set: {}, drop: [] };
    for (const slug of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
      if (skip.includes(slug) || !has(slug)) continue;
      const key = mine[slug], there = theirs[slug] || [];
      if (!key) {
        const removed = there.find((k) => hash(k) === gone[slug]), left = there.filter((k) => k !== removed);
        if (removed) plan.remove[slug] = removed;
        if (left.length) plan.set[slug] = left[0];
      } else if (there.includes(key)) continue;
      else if ((seen[slug] || []).includes(hash(key))) { if (there.length) plan.set[slug] = there[0]; else plan.drop.push(slug); }
      else {
        plan.add[slug] = key;
        const old = there.find((k) => hash(k) === gone[slug]); if (old) plan.remove[slug] = old; // replaced here
      }
    }
    return plan;
  }

  /** Collapse the same masked key when it exists in both browser and Router stores. */
  function mergeProviderKeys(browser = [], local = []) {
    const merged = [];
    const byMask = new Map();
    const add = (key, source) => {
      const original = String(key?.text || "");
      const separator = original.indexOf("·");
      const sourceLabel = separator >= 0 ? original.slice(0, separator).trim().toLowerCase() : "";
      const mask = ["browser", "local", "browser + local"].includes(sourceLabel)
        ? original.slice(separator + 1).trim()
        : original.trim();
      const identity = mask || String(key?.id || "");
      const current = byMask.get(identity);
      if (current) {
        current.text = "Browser + Local · " + (mask || identity);
        current.sources = ["browser", "local"];
      } else {
        const copy = { ...key };
        if (source) copy.sources = [source];
        merged.push(copy);
        byMask.set(identity, copy);
      }
    };
    for (const key of browser) add(key, "browser");
    for (const key of local) add(key, "local");
    return merged;
  }

  // ---------- the list ----------
  const node = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text !== undefined) n.textContent = text; return n; };
  const button = (text, className, onClick) => { const b = node("button", className, text); b.type = "button"; b.addEventListener("click", onClick); return b; };
  const tr = (key, fallback, values) => window.MonsterI18n?.t(key, values) || fallback;
  function providerIcon(name, website) {
    const wrap=node("span","provider-monogram provider-icon");
    const fallback=node("span","provider-icon-fallback",String(name||"?").trim().charAt(0).toUpperCase()||"?");
    fallback.setAttribute("aria-hidden","true");wrap.append(fallback);
    try{
      const origin=new URL(website).origin;
      if(origin.startsWith("https://")){
        const img=node("img");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
        img.addEventListener("error",()=>img.remove(),{once:true});
        img.addEventListener("load",()=>{fallback.hidden=true;},{once:true});
        img.src="https://www.google.com/s2/favicons?domain_url="+encodeURIComponent(origin)+"&sz=64";
        wrap.append(img);
      }
    }catch{}
    return wrap;
  }

  /**
   * box: element to fill. source: { items() -> [{ slug, name, meta, on, noKey, keys: [{ id, text, bad }], keyUrl, signIn }],
   * signIn: optional, opens the sign-in of the provider -> { ok, text },
   * toggle(slug, on), addKey(slug, key) -> { ok, text }, removeKey(slug, id), test(slug) -> { ok, text } }.
   */
  function createList(box, source, { onError, onConnected = () => {}, onUnavailable = () => {} } = {}) {
    let query = "", filter = "all", all = false, order = [];
    const open = new Set(), results = new Map();
    const needsKey = (i) => !i.noKey && !i.optionalKey && !i.keys.length;
    const search = node("input"); search.type = "search"; search.placeholder = tr("providers.search", "Search providers"); search.setAttribute("aria-label", tr("providers.search", "Search providers"));
    const wrap = node("label", "search grow"); wrap.append(search);
    const seg = node("div", "seg"), bar = node("div", "plist-bar"), rows = node("div", "plist"), count = node("span", "muted small grow");
    [["all", "providers.filterAll", "All"], ["on", "providers.filterOn", "On"], ["free", "providers.noKey", "No key needed"]].forEach(([id, key, fallback]) => {
      const b = button(fallback, "", () => { filter = id; draw(); }); b.dataset.filter = id; b.dataset.labelKey = key; b.dataset.labelFallback = fallback; seg.append(b);
    });
    const guard = async (work, item = null) => { try { const result = await work(); if (result?.ok === false) onUnavailable(item, result); return result; } catch (error) { onError(error); if (item) onUnavailable(item, { text: error.message }); return null; } finally { draw(); } };
    const many = async (items, value) => { for (const i of items) await source.toggle(i.slug, value); };
    const allFree = button(tr("providers.turnOnAll", "Turn on all without a key"), "btn s", () => guard(() => many(source.items().filter((i) => i.noKey && !i.manualOnly && !i.on), true)));
    const allOff = button(tr("providers.turnOffAll", "Turn off all"), "btn s", () => guard(() => many(source.items().filter((i) => i.on), false)));
    bar.append(seg, count, allFree, allOff, wrap); box.replaceChildren(bar, rows);
    search.addEventListener("input", () => { query = search.value.trim().toLowerCase(); draw(); });

    async function saveKey(item, input) {
      const key = input.value.trim(); if (!key) { input.focus(); return; }
      results.set(item.slug, { text: tr("providers.checkingKey", "Checking the key…") }); draw();
      await guard(async () => { results.delete(item.slug); const r = await source.addKey(item.slug, key); if (r) results.set(item.slug, r); if (r?.ok) onConnected(item, r); return r; }, item);
    }
    const rowCache = new Map();
    function row(item) {
      const expanded = open.has(item.slug), website = item.website || item.keyUrl || "";
      let cached = rowCache.get(item.slug);
      if (!cached) {
        const el = node("div", "pitem"), head = node("div", "phead");
        const main = button("", "pmain", () => { if (open.has(item.slug)) open.delete(item.slug); else open.add(item.slug); draw(); });
        main.dataset.focus = "row:" + item.slug;
        const mark = providerIcon(item.name, website);
        const text = node("span", "ptext"), title = node("b", "", item.name), meta = node("small", "", item.meta);
        text.append(title, meta); main.append(mark, text);
        const bad = node("span", "chip bad", tr("providers.keyRejected", "Key rejected"));
        const noKey = node("span", "chip", tr("providers.noKey", "No key needed"));
        main.append(bad, noKey);
        const label = node("label", "switch bare"), box = node("input");
        box.type = "checkbox"; box.setAttribute("role", "switch"); box.dataset.focus = "switch:" + item.slug;
        box.addEventListener("change", () => {
          const latest = source.items().find((entry) => entry.slug === item.slug) || item;
          if (box.checked && needsKey(latest)) {
            open.add(item.slug); draw();
            rows.querySelector('[data-key="' + CSS.escape(item.slug) + '"]')?.focus();
            return;
          }
          guard(async () => { const result = await source.toggle(item.slug, box.checked); if (box.checked) onConnected(latest, result); return result; }, latest);
        });
        label.append(box); head.append(main, label); el.append(head);
        cached = { el, main, mark, title, meta, bad, noKey, box, website, body: null, bodySignature: "" };
        rowCache.set(item.slug, cached);
      }
      cached.main.setAttribute("aria-expanded", String(expanded));
      cached.title.textContent = item.name;
      cached.meta.textContent = item.meta || "";
      cached.box.checked = Boolean(item.on);
      cached.box.setAttribute("aria-label", item.name);
      cached.bad.hidden = !item.keys.some((k) => k.bad);
      cached.noKey.hidden = !cached.bad.hidden || !(item.noKey && !item.keys.length);
      if (cached.website !== website) {
        const replacement = providerIcon(item.name, website);
        cached.mark.replaceWith(replacement); cached.mark = replacement; cached.website = website;
      }
      if (!expanded) {
        cached.body?.remove(); cached.body = null; cached.bodySignature = "";
        return cached.el;
      }
      const result = results.get(item.slug) || null;
      const bodySignature = JSON.stringify([item.keys, needsKey(item), Boolean(item.signIn), item.keyUrl || "", result]);
      if (cached.body && cached.bodySignature === bodySignature) return cached.el;
      cached.body?.remove();
      const body = node("div", "pbody");
      item.keys.forEach((k) => {
        const line = node("div", "pkey"); line.append(node("code", "grow", k.text));
        if (k.bad) line.append(node("span", "small muted", k.bad));
        line.append(button(tr("providers.remove", "Remove"), "btn s ghost d", () => guard(() => { results.delete(item.slug); return source.removeKey(item.slug, k.id); })));
        body.append(line);
      });
      if (item.signIn && needsKey(item)) {
        const line = node("div", "row");
        line.append(button(tr("providers.signInWith", "Sign in with {name}", { name: item.name.replace(/ Inference.*/, "") }), "btn p", () => guard(async () => {
          results.delete(item.slug); results.set(item.slug, { text: tr("providers.waitingSignIn", "Waiting for the sign-in…") });
          const wait = item.signIn(); draw();
          try { const signed = await wait; results.set(item.slug, signed); if (signed?.ok) onConnected(item, signed); else if (signed?.ok === false) onUnavailable(item, signed); } catch (error) { results.delete(item.slug); throw error; }
        })), node("span", "muted small", tr("providers.orPasteKey", "or paste a key:")));
        body.append(line);
      }
      const form = node("form", "secret-field"), input = node("input");
      input.type = "password"; input.autocomplete = "off"; input.spellcheck = false; input.dataset.key = item.slug;
      input.placeholder = item.keys.length ? tr("providers.pasteAnotherKey", "Paste another key") : item.noKey ? tr("providers.optionalKey", "Optional: your own key") : tr("providers.pasteProviderKey", "Paste your {name} key", { name: item.name });
      input.setAttribute("aria-label", item.name + " API key");
      const add = node("button", "btn", needsKey(item) ? tr("providers.addAndOn", "Add and turn on") : tr("providers.addKey", "Add key")); add.type = "submit";
      form.append(input, add);
      form.addEventListener("submit", (event) => { event.preventDefault(); saveKey(item, input); });
      body.append(form);
      const acts = node("div", "row");
      if (/^https:\/\//.test(item.keyUrl || "")) {
        const a = node("a", "btn s", item.noKey ? tr("providers.website", "Website") : tr("providers.getKey", "Get a key"));
        a.href = item.keyUrl; a.target = "_blank"; a.rel = "noopener noreferrer"; acts.append(a);
      }
      if (item.keys.length || item.optionalKey || (item.noKey && source.testsWithoutKey)) {
        acts.append(button(tr("providers.test", "Test"), "btn s", () => {
          results.set(item.slug, { text: tr("providers.testing", "Testing…") }); draw();
          guard(async () => { results.delete(item.slug); const result = await source.test(item.slug); results.set(item.slug, result); if (result?.ok) onConnected(item, result); return result; }, item);
        }));
      }
      body.append(acts);
      if (result) {
        const r = node("div", "result" + (result.ok === undefined ? "" : result.ok ? " ok" : " bad"), result.text);
        r.setAttribute("role", "status"); body.append(r);
      }
      cached.el.append(body); cached.body = body; cached.bodySignature = bodySignature;
      return cached.el;
    }
    function draw() {
      search.placeholder = tr("providers.search", "Search providers"); search.setAttribute("aria-label", search.placeholder);
      const focused = document.activeElement?.dataset?.focus, typed = document.activeElement?.dataset?.key, items = source.items(), value = typed && document.activeElement.value;
      const activeSlugs = new Set(items.map((item) => item.slug));
      for (const slug of rowCache.keys()) if (!activeSlugs.has(slug)) rowCache.delete(slug);
      // Keep every row where it is while the user is switching; what is on moves up the next time the list opens.
      const place = new Map(order.map((slug, i) => [slug, i]));
      items.sort((a, b) => (place.get(a.slug) ?? 1e6) - (place.get(b.slug) ?? 1e6));
      const found = items.filter((i) => (!query || (i.name + " " + i.slug).toLowerCase().includes(query)) && (filter === "all" || (filter === "on" ? i.on : i.noKey)));
      const shown = all || query || filter !== "all" ? found : found.slice(0, Math.max(16, items.filter((i) => i.on).length + 8));
      seg.querySelectorAll("button").forEach((b) => { b.classList.toggle("on", b.dataset.filter === filter); b.setAttribute("aria-pressed", String(b.dataset.filter === filter)); b.textContent = tr(b.dataset.labelKey, b.dataset.labelFallback); });
      allFree.textContent = tr("providers.turnOnAll", "Turn on all without a key"); allOff.textContent = tr("providers.turnOffAll", "Turn off all");
      const on = items.filter((i) => i.on);
      count.textContent = tr("providers.enabledCount", "{on} of {total} on", { on: on.length, total: items.length });
      allFree.disabled = !items.some((i) => i.noKey && !i.on); allOff.disabled = !on.length;
      const desired = shown.map(row), desiredSet = new Set(desired);
      for (const child of [...rows.children]) if (!desiredSet.has(child)) child.remove();
      desired.forEach((element, index) => {
        const current = rows.children[index];
        if (current !== element) rows.insertBefore(element, current || null);
      });
      if (!found.length) rows.append(node("div", "empty", filter === "on" && !query ? tr("providers.noneOn", "Nothing is on yet.") : tr("providers.noMatches", "No providers match.")));
      if (shown.length < found.length) { const more = node("div", "pmore"); more.append(button(tr("providers.showAll", "Show all {total}", { total: found.length }), "btn", () => { all = true; draw(); })); rows.append(more); }
      const again = typed && rows.querySelector('[data-key="' + CSS.escape(typed) + '"]'); if (again && value && !results.get(typed)) { again.value = value; again.focus(); }
      if (focused) rows.querySelector('[data-focus="' + CSS.escape(focused) + '"]')?.focus();
    }
    return {
      draw,
      /** Fresh order: what is on first. */
      open() { order = source.items().sort((a, b) => b.on - a.on).map((i) => i.slug); draw(); },
      reveal(slug) { open.add(slug); filter = "all"; query = search.value = ""; order = [slug, ...order.filter((s) => s !== slug)]; draw(); rows.querySelector('[data-key="' + CSS.escape(slug) + '"]')?.focus(); },
    };
  }

  window.MonsterProviders = { createProviders, createList, reconcile, mergeProviderKeys, providerIcon };
})();
