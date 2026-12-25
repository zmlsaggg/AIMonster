// HTTP server: OpenAI / Anthropic / Responses / Ollama / MCP surfaces + dashboard + admin API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { loadConfig, saveConfig, decrypt, addKey, removeKey, providerCfg, providerKeys, providerAccountId, blockedKeys, hostOf, PATHS, STRATEGIES, cleanChains, CHAIN_NAME_RE, chainDef } from './config.js';
import { parseProxy, proxyFor, redact } from './proxy.js';
import { usageReport, pausedProviders } from './usage.js';
import { loadCatalog, catalog, catalogStatus, refreshCatalog, startCatalogRefresh, recommendScore } from './catalog.js';
import * as st from './state.js';
import { allTargets, listModels, recentRequests, runEmbeddings, PROFILES, cacheStats, cacheClear, probeGuests, capabilities, describeChain, toolConnected } from './router.js';
import { handleChat, handleCompletions } from './adapters/openai.js';
import { handleMessages, handleCountTokens, anthropicError } from './adapters/anthropic.js';
import { handleResponses, handleGetResponse } from './adapters/responses.js';
import { handleOllama } from './adapters/ollama.js';
import { handleMcp } from './mcp.js';
import { testKey } from './upstream.js';
import { initConnections, connectionsView, connectionAction, connectionTools, runConnectionTool, oauthCallback, githubForm, isShortLived, signingIn } from './connections.js';
import { snippets, urls, sshTunnelHint, AGENTS } from './setup.js';
import { updateInfo, checkForUpdate, startUpdateChecks, restartInstalled } from './update.js';
import { readJson, sendJson, HttpError, VERSION, APP_NAME, uid } from './util.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let restarter = null, inUse = 0, lastUse = Date.now();
const DASHBOARD = path.join(HERE, '..', 'public', 'dashboard.html');
const I18N_DIR = path.join(HERE, '..', 'public', 'i18n');
const BRAND_ASSETS = new Map([
  ['/brand/free-monster.png', { file: path.join(HERE, '..', 'public', 'brand', 'free-monster.png'), type: 'image/png' }],
  ['/brand/favicon.svg', { file: path.join(HERE, '..', 'public', 'brand', 'favicon.svg'), type: 'image/svg+xml; charset=utf-8' }],
]);
// Shared look of the dashboard: a copy of the site's stylesheet, fonts and Markdown renderer (npm run sync-ui).
const UI_DIR = path.join(HERE, '..', 'public', 'ui');
for (const [name, type] of [
  ['styles.css', 'text/css; charset=utf-8'],
  ['markdown.js', 'text/javascript; charset=utf-8'],
  ['plugin-catalog.js', 'text/javascript; charset=utf-8'],
  ['connections.js', 'text/javascript; charset=utf-8'],
  ['assets/monster-mark.png', 'image/png'],
  ['assets/icon.png', 'image/png'],
  ...['onest-latin-wght', 'onest-latin-ext-wght', 'onest-cyrillic-wght', 'source-serif-4-latin-opsz', 'source-serif-4-cyrillic-opsz'].map((f) => [`assets/fonts/${f}-normal.woff2`, 'font/woff2']),
  ['assets/fonts/source-serif-4-latin-opsz-italic.woff2', 'font/woff2'],
]) BRAND_ASSETS.set('/ui/' + name, { file: path.join(UI_DIR, name), type });
/** Dashboard languages: router/public/i18n/<code>.json, each with a "_name" (native name). */
function dashboardLangs() {
  const langs = { en: 'English' };
  try {
    for (const f of fs.readdirSync(I18N_DIR).sort()) {
      const m = f.match(/^([a-z]{2}(?:-[A-Z]{2})?)\.json$/);
      if (!m) continue;
      try { langs[m[1]] = JSON.parse(fs.readFileSync(path.join(I18N_DIR, f), 'utf8'))._name || m[1]; } catch { /* skip a broken file */ }
    }
  } catch { /* no translations shipped */ }
  return langs;
}
const STARTED = Date.now();

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function bearer(req) {
  const h = req.headers.authorization || '';
  if (/^bearer\s+/i.test(h)) return h.replace(/^bearer\s+/i, '').trim();
  return req.headers['x-api-key'] || req.headers['api-key'] || req.headers['x-goog-api-key'] || null;
}

function isLoopback(req) {
  const a = req.socket.remoteAddress || '';
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1';
}

// The pages of this version stay in memory: an update replaces the files while the router runs,
// and an old server must not serve the pages of a newer one.
const ownFiles = new Map();
function ownFile(file) {
  if (!ownFiles.has(file)) ownFiles.set(file, fs.readFileSync(file));
  return ownFiles.get(file);
}
function rememberOwnFiles() {
  const langs = Object.keys(dashboardLangs()).map((l) => path.join(I18N_DIR, l + '.json'));
  for (const f of [DASHBOARD, ...[...BRAND_ASSETS.values()].map((a) => a.file), ...langs]) try { ownFile(f); } catch { /* not in this package */ }
}

/** Host header check against DNS-rebinding when the dashboard embeds the key. */
function isLocalHost(req) {
  const host = String(req.headers.host || '').replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  return ['localhost', '127.0.0.1', '::1'].includes(host);
}

function foreignOrigin(req) {
  const o = req.headers.origin;
  if (!o) return false;
  try { return !['localhost', '127.0.0.1', '[::1]'].includes(new URL(o).hostname); } catch { return true; }
}

function maskKey(v) {
  if (!v) return '';
  if (v.length <= 10) return '••••';
  return `${v.slice(0, 4)}…${v.slice(-4)}`;
}

function errorFor(style, res, status, message, type) {
  if (res.headersSent) {
    try {
      if (style === 'anthropic') res.write(`event: error\ndata: ${JSON.stringify({ type: 'error', error: { type: 'api_error', message } })}\n\n`);
      else res.write(`data: ${JSON.stringify({ error: { message, type: type || 'server_error' } })}\n\n`);
      res.end();
    } catch { /* socket gone */ }
    return;
  }
  if (style === 'anthropic') return anthropicError(res, status, message, type);
  if (style === 'ollama') return sendJson(res, status, { error: message });
  sendJson(res, status, { error: { message, type: type || (status >= 500 ? 'server_error' : 'invalid_request_error'), code: type || null } });
}

// ---------- admin API ----------

function providerView(cfg, prov) {
  const pc = cfg.providers[prov.slug] || {};
  const host = hostOf(prov.base);
  const blocked = new Map(blockedKeys(cfg, prov.slug, host).map((b) => [b.id, b]));
  const keys = (pc.keys || []).map((k) => {
    let v = '';
    try { v = providerKeys(cfg, prov.slug, null, true).find((x) => x.id === k.id)?.value || ''; } catch { /* ignore */ }
    const rate = st.keyRate(prov.slug, k.id);
    const b = blocked.get(k.id);
    const invalid = b ? `blocked for your safety: this key is locked to ${b.pinned}, but the provider address is now ${b.now}` : rate?.invalid_until > Date.now() ? rate.invalid_reason : null;
    return { id: k.id, label: k.label || '', masked: maskKey(v), added_at: k.added_at, sent_to: k.host || host, invalid, rate: rate?.rl || null };
  });
  const chat = prov.models.filter((m) => m.kind === 'chat');
  return {
    slug: prov.slug, name: prov.name, type: prov.type, usable: prov.usable, signup: prov.signup, category: prov.category,
    free_tier: prov.freeTier, verified: prov.verified, rate_limit: prov.rateLimit, daily_limit: prov.dailyLimit, credits: prov.credits,
    website: prov.website, help_url: prov.helpUrl, needs: prov.needs, has_account_id: Boolean(pc.account_id), sends_to: hostOf(prov.base),
    explicit_only: prov.explicitOnly || undefined, guest: prov.anonymousKey !== null, guest_enabled: pc.guest !== false,
    enabled: pc.enabled !== false, keys,
    models: prov.models.length, chat_models: chat.length, top_quality: Math.max(0, ...chat.map((m) => m.quality)), score: recommendScore(prov),
    kinds: [...new Set(prov.models.map((m) => m.kind))],
  };
}

function modelsView(cfg) {
  const targets = allTargets(cfg, 'chat');
  const byModel = new Map();
  for (const t of targets) {
    const id = `${t.provider.slug}/${t.model.id}`;
    if (!byModel.has(id)) {
      const c = capabilities(t);
      byModel.set(id, { id, provider: t.provider.slug, provider_name: t.provider.name, model: t.model.id, name: t.model.name, key: t.model.key, quality: t.model.quality, coding: t.model.coding, ctx: c.context_length, max_output: c.max_output_tokens, tools: c.tools, vision: t.model.vision, reasoning: t.model.reasoning, guest: t.key.anonymous, status: null, health: null });
    }
    const m = byModel.get(id);
    const why = st.unavailableReason(t.provider.slug, t.model.id, t.key.id);
    const h = st.health(t.provider.slug, t.model.id, t.key.id);
    if (!why) m.status = 'ok';
    else if (m.status !== 'ok') m.status = why;
    if (!m.health || h.uses > m.health.uses) m.health = h;
  }
  // disabled ones too, so they can be re-enabled
  const cat = catalog();
  for (const [slug, pc] of Object.entries(cfg.providers)) {
    for (const mid of pc.disabled_models || []) {
      const prov = cat?.providers.get(slug);
      const model = prov?.models.find((x) => x.id === mid);
      if (model) byModel.set(`${slug}/${mid}`, { id: `${slug}/${mid}`, provider: slug, provider_name: prov.name, model: mid, name: model.name, key: model.key, quality: model.quality, coding: model.coding, ctx: model.ctx, vision: model.vision, reasoning: model.reasoning, status: 'disabled', disabled: true, health: null });
    }
  }
  // Retired: no longer listed as free by the live catalog. Shown (greyed) for the
  // providers you use, and for any model named in your chains, so you know why it stopped.
  const used = new Set(targets.map((t) => t.provider.slug));
  const named = new Set([...(cfg.chain || []), ...Object.values(cfg.chains || {}).flatMap((v) => chainDef(v).models)]);
  for (const r of st.retiredList()) {
    const id = `${r.provider}/${r.model}`;
    if (byModel.has(id) || (!used.has(r.provider) && !named.has(id))) continue;
    byModel.set(id, { id, provider: r.provider, provider_name: cat?.providers.get(r.provider)?.name || r.provider, model: r.model, name: r.name || r.model, key: r.model, quality: 0, coding: 0, ctx: null, vision: false, reasoning: false, status: 'retired', retired: true, retired_since: new Date(r.since).toISOString(), retired_reason: r.reason, health: null });
  }
  return [...byModel.values()].sort((a, b) => b.quality - a.quality);
}

function providerProxies(cfg, reveal = false) {
  const out = {};
  for (const [slug, pc] of Object.entries(cfg.providers || {})) if (pc.proxy) out[slug] = reveal ? pc.proxy : redact(pc.proxy);
  return out;
}

function settingsView(cfg) {
  const { strategy, sticky_minutes, max_attempts, request_timeout_s, first_token_timeout_s, strip_think_tags, fallback_to_auto, cache, ollama, mcp, log_requests, auto_update, chain, aliases, profiles, host, port, catalog: c, chains, chain_fallback, trim_tool_outputs } = cfg;
  return {
    strategy, strategies: STRATEGIES, sticky_minutes, max_attempts, request_timeout_s, first_token_timeout_s, strip_think_tags, fallback_to_auto, cache, ollama, mcp, log_requests, auto_update: auto_update !== false, chain, aliases, profiles: profiles || {}, host, port, catalog: c,
    chains: chains || {}, chain_fallback: chain_fallback !== false, trim_tool_outputs,
    proxy: cfg.proxy ? redact(cfg.proxy) : null, proxy_env: process.env.FREE_LLM_PROXY ? redact(process.env.FREE_LLM_PROXY) : null, provider_proxies: providerProxies(cfg),
  };
}

/** A proxy value from the dashboard: a password shown as •••• means "keep the saved one". */
function keepSecret(next, prev) {
  if (typeof next !== 'string' || !next.includes('••••') || !prev) return next;
  return redact(prev) === next ? prev : next;
}

function setProxies(cfg, body) {
  if (body.proxy !== undefined) {
    const v = keepSecret(body.proxy ? String(body.proxy).trim() : null, cfg.proxy);
    if (v) parseProxy(v); // throws on a bad address
    cfg.proxy = v || null;
  }
  if (body.provider_proxies !== undefined) {
    const next = body.provider_proxies || {};
    for (const [slug, v] of Object.entries(next)) {
      const val = keepSecret(String(v || '').trim(), cfg.providers[slug]?.proxy);
      if (val && !/^(direct|none|off)$/i.test(val)) parseProxy(val);
      if (val) providerCfg(cfg, slug).proxy = val;
      else if (cfg.providers[slug]) delete cfg.providers[slug].proxy;
    }
    for (const [slug, pc] of Object.entries(cfg.providers)) if (pc.proxy && !(slug in next)) delete pc.proxy;
  }
}

/** Is one of the coding agents' config files already pointing at this router? */
function agentConfigured(cfg) {
  for (const a of Object.values(AGENTS)) {
    if (!a.file) continue;
    try { const txt = fs.readFileSync(a.file(), 'utf8'); if (txt.includes(String(cfg.port)) && txt.includes(cfg.api_key)) return true; } catch { /* not there */ }
  }
  return false;
}

/** Full keys leave the router only for its own dashboard page, opened on this computer.
 * Another website is refused even when it knows the router key: the browser itself sets sec-fetch-site, a page cannot.
 * The dashboard sends no referrer, so the browser may leave its origin out or give it as "null". */
function ownPageOnly(req) {
  const from = req.headers.origin;
  if (!isLoopback(req) || !isLocalHost(req) || (from !== 'null' && foreignOrigin(req)) || req.headers['sec-fetch-site'] !== 'same-origin') throw new HttpError(403, 'Only the dashboard on this computer may do this');
}

/**
 * Keeps the provider keys of a website and of this router the same. Only for a website the user allowed in the dashboard
 * (cfg.key_sync, by origin; the browser sets that header), only from this computer, and without the providers left out there.
 */
function syncKeys(cfg, req, body) {
  const origin = String(req.headers.origin || '');
  const grant = Object.hasOwn(cfg.key_sync || {}, origin) ? cfg.key_sync[origin] : null;
  if (!isLoopback(req) || !isLocalHost(req) || !grant) throw new HttpError(403, 'This website may not share keys with the router. Connect it again.');
  if (body.stop === true) { delete cfg.key_sync[origin]; saveConfig(cfg); return { keys: {}, off: [], skip: [] }; }
  const skip = new Set(grant.skip || []);
  const known = (slug) => { const prov = catalog()?.providers.get(slug); return prov?.usable && !skip.has(slug) ? prov : null; };
  const list = (o) => Object.entries(o && typeof o === 'object' ? o : {}).filter(([slug, key]) => known(slug) && typeof key === 'string' && /^[\x21-\x7e]{4,2000}$/.test(key));
  const read = (slug) => providerKeys(cfg, slug, hostOf(known(slug).base), true);
  let changed = false;
  for (const [slug, key] of list(body.remove)) {
    const hit = read(slug).find((k) => k.value === key);
    if (hit) { removeKey(cfg, slug, hit.id); st.clearKeyState(slug, hit.id); changed = true; }
  }
  for (const [slug, key] of list(body.add)) { addKey(cfg, slug, key, new URL(origin).host); changed = true; }
  if (changed) saveConfig(cfg);
  const keys = {}, off = [];
  for (const [slug, pc] of Object.entries(cfg.providers)) {
    if (!pc.keys?.length) continue;
    const all = known(slug) ? read(slug) : [], lasting = all.filter((k) => !isShortLived(k.id));
    // A key that cannot be read or lives only for hours is not "removed": the website must leave its own alone.
    if (!lasting.length) { skip.add(slug); continue; }
    keys[slug] = lasting.map((k) => k.value);
    if (pc.enabled === false) off.push(slug);
  }
  return { keys, off, skip: [...skip] };
}

const CHAT_SYNC_ORIGINS = new Set(["https://zmlsaggg.github.io"]);
const CHAT_SYNC_MAX_BYTES = 3_500_000;
function sanitizeChatState(value) {
  const deleted = {};
  if (value?.deleted && typeof value.deleted === "object" && !Array.isArray(value.deleted)) {
    for (const [id, at] of Object.entries(value.deleted).slice(-300)) {
      if (/^[a-z0-9_-]{4,80}$/i.test(id) && Number.isFinite(Number(at))) deleted[id] = Math.max(0, Number(at));
    }
  }
  const chats = [];
  if (Array.isArray(value?.chats)) for (const raw of value.chats.slice(0, 100)) {
    if (!raw || typeof raw !== "object" || !/^[a-z0-9_-]{4,80}$/i.test(String(raw.id || ""))) continue;
    const messages = (Array.isArray(raw.messages) ? raw.messages : []).slice(-60).flatMap((message) => {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") return [];
      const safe = { role: message.role, content: message.content.slice(-100000) };
      if (typeof message.display === "string") safe.display = message.display.slice(-100000);
      if (Array.isArray(message.files)) safe.files = message.files.slice(0, 30).map((name) => String(name).slice(0, 240));
      if (typeof message.meta === "string") safe.meta = message.meta.slice(0, 200);
      if (message.stopped === true) safe.stopped = true;
      if (message.failed === true) safe.failed = true;
      return [safe];
    });
    if (!messages.length) continue;
    chats.push({
      id: String(raw.id),
      title: String(raw.title || "New chat").slice(0, 160),
      updated: Number.isFinite(Number(raw.updated)) ? Number(raw.updated) : Date.now(),
      messages,
    });
  }
  return { chats, deleted };
}
function mergeChatStates(left, right) {
  const a = sanitizeChatState(left), b = sanitizeChatState(right);
  const deleted = { ...a.deleted };
  for (const [id, at] of Object.entries(b.deleted)) deleted[id] = Math.max(deleted[id] || 0, at);
  const chats = new Map();
  for (const chat of [...a.chats, ...b.chats]) {
    const current = chats.get(chat.id);
    if (!current || chat.updated > current.updated) chats.set(chat.id, chat);
  }
  let merged = [...chats.values()].filter((chat) => (deleted[chat.id] || 0) < chat.updated)
    .sort((x, y) => y.updated - x.updated).slice(0, 50);
  let result = { chats: merged, deleted };
  while (Buffer.byteLength(JSON.stringify(result), "utf8") > CHAT_SYNC_MAX_BYTES && merged.length) {
    merged = merged.slice(0, -1);
    result = { chats: merged, deleted };
  }
  return result;
}
function readLocalChats() {
  try { return sanitizeChatState(JSON.parse(fs.readFileSync(PATHS.chats, "utf8"))); }
  catch { return { chats: [], deleted: {} }; }
}
function writeLocalChats(value) {
  const data = mergeChatStates(readLocalChats(), value);
  const tmp = PATHS.chats + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(tmp, PATHS.chats);
  return data;
}
function assertChatSyncOrigin(req) {
  if (!isLoopback(req) || !isLocalHost(req) || !CHAT_SYNC_ORIGINS.has(String(req.headers.origin || ""))) {
    throw new HttpError(403, "Chat sync is available only from the official AI Monster website to your local Router.");
  }
}

async function admin(cfg, req, res, p, body) {
  const m = req.method;
  if (p === 'migration/export' && m === 'GET') {
    ownPageOnly(req);
    const config = structuredClone(cfg);
    for (const provider of Object.values(config.providers || {})) {
      for (const key of provider.keys || []) if (key.value) key.value = decrypt(key.value);
      if (provider.account_id) provider.account_id = decrypt(provider.account_id);
    }
    // Router authentication is device-local: keep the destination's generated API key.
    delete config.api_key;
    const readFile = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
    let logs = '';
    try { logs = fs.readFileSync(PATHS.log, 'utf8'); } catch { /* no request log yet */ }
    return sendJson(res, 200, {
      version: 1, exported_at: new Date().toISOString(),
      config, state: readFile(PATHS.state, null), chats: readFile(PATHS.chats, null), logs
    }, { 'cache-control': 'no-store' });
  }
  if (p === 'migration/import' && m === 'POST') {
    ownPageOnly(req);
    const pack = body?.router;
    if (!pack || pack.version !== 1 || !pack.config || typeof pack.config !== 'object') throw new HttpError(400, 'Invalid Router migration package');
    const incoming = structuredClone(pack.config);
    // Preserve this installation's own host, port and API key; never import machine identity.
    incoming.api_key = cfg.api_key;
    incoming.host = cfg.host;
    incoming.port = cfg.port;
    for (const key of Object.keys(cfg)) delete cfg[key];
    Object.assign(cfg, incoming);
    saveConfig(cfg); // plaintext transferred provider credentials are encrypted with this device's master.key.
    const writeJson = (file, value) => {
      if (value === null || value === undefined) return;
      const tmp = file + '.migration.tmp';
      fs.writeFileSync(tmp, JSON.stringify(value), { mode: 0o600 });
      fs.renameSync(tmp, file);
    };
    if (pack.state && typeof pack.state === 'object') st.importState(pack.state);
    writeJson(PATHS.chats, pack.chats);
    if (typeof pack.logs === 'string' && pack.logs.length <= 20 * 1024 * 1024) {
      fs.writeFileSync(PATHS.log + '.migration.tmp', pack.logs, { mode: 0o600 });
      fs.renameSync(PATHS.log + '.migration.tmp', PATHS.log);
    }
    return sendJson(res, 200, { ok: true, providers: Object.keys(cfg.providers || {}).length, chains: Object.keys(cfg.chains || {}).length }, { 'cache-control': 'no-store' });
  }
  if (p === 'status' && m === 'GET') {
    const targets = allTargets(cfg, 'chat');
    const providersWithKeys = Object.entries(cfg.providers).filter(([, v]) => v.enabled !== false && v.keys?.length).length;
    const healthy = targets.filter((t) => !st.unavailableReason(t.provider.slug, t.model.id, t.key.id)).length;
    const u = urls(cfg);
    return sendJson(res, 200, {
      version: VERSION, uptime_s: Math.round((Date.now() - STARTED) / 1000), base_url: u.v1, root_url: u.root, api_key: cfg.api_key,
      home: PATHS.home, catalog: catalogStatus(), providers_with_keys: providersWithKeys,
      guest_mode: targets.length > 0 && targets.every((t) => t.key.anonymous),
      targets: targets.length, healthy_targets: healthy, models: new Set(targets.map((t) => t.model.key)).size,
      today: st.stats(1).totals, strategy: cfg.strategy, profiles: PROFILES, cache: cacheStats(),
      update: updateInfo(), tool_connected: toolConnected() || agentConfigured(cfg), chains: Object.keys(cfg.chains || {}), retired: st.retiredList().length, proxy: proxyFor(cfg, null) ? redact(proxyFor(cfg, null)) : null,
    });
  }
  if (p === 'providers' && m === 'GET') {
    const cat = catalog();
    return sendJson(res, 200, { providers: [...cat.providers.values()].map((pv) => providerView(cfg, pv)) });
  }
  if (p === 'keys/export' && m === 'POST') {
    ownPageOnly(req);
    const out = {};
    for (const slug of Array.isArray(body.providers) ? body.providers : []) {
      const prov = catalog()?.providers.get(String(slug));
      const key = prov && providerKeys(cfg, prov.slug, hostOf(prov.base), true).find((k) => !isShortLived(k.id))?.value;
      if (key) out[prov.slug] = key;
    }
    return sendJson(res, 200, { keys: out }, { 'cache-control': 'no-store' });
  }
  if (p === 'keys/sync' && m === 'POST') return sendJson(res, 200, syncKeys(cfg, req, body), { 'cache-control': 'no-store' });
  if (p === 'chats/sync' && (m === 'GET' || m === 'POST')) {
    assertChatSyncOrigin(req);
    if (m === 'GET') return sendJson(res, 200, readLocalChats(), { 'cache-control': 'no-store' });
    const data = writeLocalChats(body);
    return sendJson(res, 200, data, { 'cache-control': 'no-store' });
  }
  if (p === 'keys/sites' && m === 'GET') return sendJson(res, 200, { sites: Object.keys(cfg.key_sync || {}) });
  if (p === 'keys/sites' && m === 'POST') {
    ownPageOnly(req);
    let origin = null;
    try { origin = new URL(String(body.origin)).origin; } catch { /* refused below */ }
    if (!origin || origin === 'null' || origin !== body.origin) throw new HttpError(400, 'origin is not a website address');
    cfg.key_sync = { ...cfg.key_sync };
    if (body.allow === true) cfg.key_sync[origin] = { skip: (Array.isArray(body.skip) ? body.skip : []).map(String), since: new Date().toISOString() };
    else delete cfg.key_sync[origin];
    saveConfig(cfg);
    return sendJson(res, 200, { sites: Object.keys(cfg.key_sync) });
  }
  if (p === 'update' && m === 'POST' && body.restart === true) {
    if (!restarter || !updateInfo().installed) throw new HttpError(409, 'There is no installed update to start');
    sendJson(res, 200, { ok: true });
    setTimeout(restarter, 200);
    return;
  }
  if (p === 'update' && m === 'GET') return sendJson(res, 200, { ...updateInfo(), can_restart: Boolean(restarter) });
  if (p === 'update' && m === 'POST') { await checkForUpdate({ install: body.install === true }); return sendJson(res, 200, { ...updateInfo(), can_restart: Boolean(restarter) }); }
  if (p === 'connections' && m === 'GET') return sendJson(res, 200, { connections: connectionsView() });
  if (p === 'connections/tools' && m === 'GET') return sendJson(res, 200, { tools: connectionTools() });
  if (p === 'connections/call' && m === 'POST') return sendJson(res, 200, { result: await runConnectionTool(String(body.name || ''), body.args || {}, body.confirmed === true) });
  if (p.startsWith('connections/') && m === 'POST') return sendJson(res, 200, { connections: await connectionAction(p.slice(12), body) });
  if (p === 'keys' && m === 'POST') {
    const slug = String(body.provider || '');
    const prov = catalog()?.providers.get(slug);
    if (!prov) throw new HttpError(404, `Unknown provider '${slug}'`);
    if (!body.key && !body.account_id) throw new HttpError(400, 'key is required');
    const readyModels = () => new Set(allTargets(cfg, 'chat').map((t) => t.model.key)).size;
    const modelsBefore = readyModels();
    if (body.account_id) providerCfg(cfg, slug).account_id = String(body.account_id).trim();
    let id = null;
    if (body.key) id = addKey(cfg, slug, body.key, body.label || '');
    saveConfig(cfg);
    let test = null;
    if (id && prov.usable) {
      const value = providerKeys(cfg, slug, hostOf(prov.base)).find((k) => k.id === id)?.value;
      const model = prov.models.find((x) => x.kind === 'chat') || prov.models[0];
      if (model) test = await testKey({ provider: prov, model, key: { id, value, anonymous: false }, accountId: providerAccountId(cfg, slug), proxy: proxyFor(cfg, slug) });
      if (test && test.ok) st.clearKeyState(slug, id);
      else if (test) st.markKeyRejected(slug, id, test.error);
    }
    return sendJson(res, 200, { ok: true, id, test, models_before: modelsBefore, models_after: readyModels() });
  }
  if (p === 'keys' && m === 'DELETE') {
    removeKey(cfg, body.provider, body.id);
    if (body.id) st.clearKeyState(body.provider, body.id);
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true });
  }
  if (p === 'keys/test' && m === 'POST') {
    const prov = catalog()?.providers.get(body.provider);
    if (!prov) throw new HttpError(404, 'Unknown provider');
    const keys = providerKeys(cfg, prov.slug, hostOf(prov.base), true).filter((k) => !body.id || k.id === body.id);
    const model = prov.models.find((x) => x.kind === 'chat') || prov.models[0];
    const results = [];
    for (const k of keys) {
      const r = await testKey({ provider: prov, model, key: { ...k, anonymous: false }, accountId: providerAccountId(cfg, prov.slug), proxy: proxyFor(cfg, prov.slug) });
      if (r.ok) st.clearKeyState(prov.slug, k.id);
      else st.markKeyRejected(prov.slug, k.id, r.error);
      results.push({ id: k.id, ...r });
    }
    return sendJson(res, 200, { results });
  }
  if (p === 'providers/toggle' && m === 'POST') {
    const pc = providerCfg(cfg, body.provider);
    if (body.guest !== undefined) pc.guest = Boolean(body.guest);
    else pc.enabled = Boolean(body.enabled);
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true });
  }
  if (p === 'models' && m === 'GET') return sendJson(res, 200, { models: modelsView(cfg) });
  if (p === 'chains' && m === 'GET') {
    return sendJson(res, 200, { chains: Object.keys(cfg.chains || {}).map((n) => describeChain(cfg, n)), chain_fallback: cfg.chain_fallback !== false });
  }
  if (p === 'chains' && m === 'POST') {
    const name = String(body.name || '').trim();
    if (!CHAIN_NAME_RE.test(name)) throw new HttpError(400, 'Chain name: letters, digits, dot, dash or underscore (up to 48 characters)');
    const models = chainDef(body.models).models;
    if (!models.length) throw new HttpError(400, 'A chain needs at least one model (provider/model, or a model id)');
    cfg.chains = { ...(cfg.chains || {}), [name]: typeof body.fallback === 'boolean' ? { models, fallback: body.fallback } : models };
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true, chain: describeChain(cfg, name), clashes_with_profile: Boolean(PROFILES[`auto:${name}`]) });
  }
  if (p === 'chains' && m === 'DELETE') {
    const name = String(body.name || '');
    if (!cfg.chains?.[name]) throw new HttpError(404, `No chain named '${name}'`);
    delete cfg.chains[name];
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true });
  }
  if (p === 'usage' && m === 'GET') {
    const days = Number(new URL(req.url, 'http://x').searchParams.get('days') || 7);
    return sendJson(res, 200, usageReport(st.dayRecords(Math.min(31, Math.max(1, days))), catalog()?.providers || new Map()));
  }
  if (p === 'models/toggle' && m === 'POST') {
    const pc = providerCfg(cfg, body.provider);
    pc.disabled_models = (pc.disabled_models || []).filter((x) => x !== body.model);
    if (body.enabled === false) pc.disabled_models.push(body.model);
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true });
  }
  if (p === 'settings' && m === 'GET') return sendJson(res, 200, settingsView(cfg));
  if (p === 'settings' && m === 'POST') {
    const allowed = ['strategy', 'sticky_minutes', 'max_attempts', 'request_timeout_s', 'first_token_timeout_s', 'strip_think_tags', 'fallback_to_auto', 'log_requests', 'auto_update', 'chain', 'aliases', 'profiles', 'host', 'port', 'chain_fallback'];
    let chains;
    try {
      if (body.chains !== undefined) chains = cleanChains(body.chains);
      setProxies(cfg, body);
    } catch (e) { throw new HttpError(400, e.message); }
    for (const k of allowed) if (body[k] !== undefined) cfg[k] = body[k];
    if (chains) cfg.chains = chains;
    if (body.trim_tool_outputs) cfg.trim_tool_outputs = { ...cfg.trim_tool_outputs, ...body.trim_tool_outputs };
    if (body.cache) cfg.cache = { ...cfg.cache, ...body.cache };
    if (body.ollama) cfg.ollama = { ...cfg.ollama, ...body.ollama };
    if (body.mcp) cfg.mcp = { ...cfg.mcp, ...body.mcp };
    if (!STRATEGIES.includes(cfg.strategy)) cfg.strategy = 'balanced';
    if (cfg.cache && !cfg.cache.enabled) cacheClear();
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true, settings: settingsView(cfg), restart_needed: body.host !== undefined || body.port !== undefined });
  }
  if (p === 'stats' && m === 'GET') {
    const days = Number(new URL(req.url, 'http://x').searchParams.get('days') || 7);
    return sendJson(res, 200, st.stats(Math.min(31, Math.max(1, days))));
  }
  if (p === 'activity' && m === 'GET') {
    return sendJson(res, 200, { today: st.outcomesToday(), paused: pausedProviders(allTargets(cfg, 'chat'), st.unavailableInfo), now: Date.now() });
  }
  if (p === 'health' && m === 'GET') return sendJson(res, 200, { targets: st.healthSnapshot() });
  if (p === 'logs' && m === 'GET') {
    const requested = Number(new URL(req.url, 'http://x').searchParams.get('n') || 5000);
    const n = Number.isFinite(requested) ? Math.max(1, Math.min(5000, Math.trunc(requested))) : 5000;
    return sendJson(res, 200, { requests: recentRequests(n) });
  }
  if (p === 'catalog/refresh' && m === 'POST') {
    await refreshCatalog(cfg, { manual: true });
    return sendJson(res, 200, { ok: true, catalog: catalogStatus() });
  }
  if (p === 'reset-cooldowns' && m === 'POST') { st.resetCooldowns(); return sendJson(res, 200, { ok: true }); }
  if (p === 'setup' && m === 'GET') {
    return sendJson(res, 200, { snippets: snippets(cfg), tunnel: sshTunnelHint(cfg), host: cfg.host, port: cfg.port });
  }
  if (p === 'api-key/rotate' && m === 'POST') {
    cfg.api_key = 'aim-' + uid('', 40);
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true, api_key: cfg.api_key });
  }
  throw new HttpError(404, `Unknown admin endpoint ${m} /admin/api/${p}`);
}

// ---------- main handler ----------

export async function startServer({ port, host, quiet } = {}) {
  const cfg = loadConfig();
  if (port) cfg.port = Number(port);
  if (host) cfg.host = host;
  initConnections(cfg);
  st.loadState();
  st.startStateAutosave();
  await loadCatalog(cfg);
  startCatalogRefresh(cfg);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    let p = url.pathname.replace(/\/+$/, '') || '/';
    // Tolerate clients that put /v1 twice or omit it for Anthropic.
    p = p.replace(/^\/v1\/v1\//, '/v1/');
    const style = p.startsWith('/api/') ? 'ollama' : (p === '/v1/messages' || p.startsWith('/v1/messages/')) ? 'anthropic' : 'openai';
    const ac = new AbortController();
    if (!/^\/(admin|health|ui|i18n|brand)|^\/$/.test(p)) { inUse++; lastUse = Date.now(); res.on('close', () => { inUse--; lastUse = Date.now(); }); }
    res.on('close', () => { if (!res.writableEnded) ac.abort(); });
    const ctx = { signal: ac.signal, client: String(req.headers['user-agent'] || '').slice(0, 80) };

    // CORS only on API routes — never on the dashboard page, which embeds the key.
    const isPage = p === '/' || p === '/dashboard';
    if (!isPage) res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'authorization, content-type, x-api-key, anthropic-version, anthropic-beta, openai-organization, x-stainless-arch, x-stainless-os, x-stainless-lang, x-stainless-package-version, x-stainless-runtime, x-stainless-runtime-version, x-stainless-retry-count, x-stainless-timeout, mcp-protocol-version, mcp-session-id');
    res.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('access-control-expose-headers', 'x-aimonster-provider, x-aimonster-model, x-aimonster-attempts, x-aimonster-cache');
    res.setHeader('x-powered-by', `aimonster/${VERSION}`);
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    try {
      // ---- public ----
      if (p === '/health' || p === '/healthz') return sendJson(res, 200, { ok: true, app: APP_NAME, version: VERSION, uptime_s: Math.round((Date.now() - STARTED) / 1000) });
      if (p === '/' || p === '/dashboard') {
        let html = String(ownFile(DASHBOARD));
        // Following a link from another site is fine: that site cannot read the page or frame it. Its scripts are not.
        const opened = req.headers['sec-fetch-mode'] === 'navigate' && req.headers['sec-fetch-dest'] === 'document';
        const trusted = isLoopback(req) && isLocalHost(req) && !foreignOrigin(req) && (opened || req.headers['sec-fetch-site'] !== 'cross-site');
        html = html.replace('__BOOT__', JSON.stringify({ key: trusted ? cfg.api_key : null, version: VERSION, langs: dashboardLangs(), sites: ['https://zmlsaggg.github.io', ...(cfg.site_origins || [])] }).replace(/</g, '\\u003c'));
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' });
        res.end(html);
        return;
      }
      if (p === '/auth/callback' && req.method === 'GET') {
        const r = await oauthCallback(url.searchParams);
        if (r.redirect) { res.writeHead(302, { location: r.redirect, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(); return; }
        const text = r.text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
        res.writeHead(r.ok ? 200 : 400, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'" });
        res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AI Monster</title><link rel="stylesheet" href="/ui/styles.css"><main class="signed-in"><img src="/ui/assets/monster-mark.png" alt=""><h1>${r.ok ? 'Connected' : 'Not connected'}</h1><p>${text}</p></main>`);
        return;
      }
      if (p === '/auth/github' && req.method === 'GET') {
        const f = githubForm(url.searchParams.get('state') || '');
        if (!f) { res.writeHead(302, { location: '/auth/callback' }); res.end(); return; }
        const safe = (v) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
        const nonce = crypto.randomBytes(16).toString('base64');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'origin', 'content-security-policy': `default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'nonce-${nonce}'; form-action https://github.com` });
        res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AI Monster</title><link rel="stylesheet" href="/ui/styles.css"><main class="signed-in"><img src="/ui/assets/monster-mark.png" alt=""><h1>Opening GitHub…</h1><p>The first time, GitHub creates a private app in your account. Confirm it, then choose the repositories.</p><form method="post" action="${safe(f.action)}"><input type="hidden" name="manifest" value="${safe(f.manifest)}"><button class="btn p">Continue to GitHub</button></form></main><script nonce="${nonce}">document.forms[0].submit()</script>`);
        return;
      }
      if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      const brandAsset = BRAND_ASSETS.get(p);
      if (brandAsset && req.method === 'GET') {
        let body;
        try { body = ownFile(brandAsset.file); } catch { return sendJson(res, 404, { error: 'brand asset not found' }); }
        res.writeHead(200, {
          'content-type': brandAsset.type,
          'content-length': body.length,
          'cache-control': 'no-cache',
          'x-content-type-options': 'nosniff',
        });
        res.end(body);
        return;
      }
      const lang = p.match(/^\/i18n\/([a-z]{2}(?:-[A-Z]{2})?)\.json$/);
      if (lang && req.method === 'GET') {
        let body;
        try { body = ownFile(path.join(I18N_DIR, lang[1] + '.json')); } catch { return sendJson(res, 404, { error: 'no such language' }); }
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
        res.end(body);
        return;
      }
      // Ollama clients probe "/" and "/api/version" without auth.
      if (cfg.ollama?.enabled !== false && (p === '/api/version' || (p === '/api/tags' && req.method === 'GET' && isLoopback(req)))) {
        return await handleOllama(cfg, p, req.method, {}, res, ctx);
      }

      // ---- auth ----
      const key = bearer(req);
      if (!key || !safeEqual(key, cfg.api_key)) {
        // Local Ollama-style clients often can't send a key: allow them from loopback only.
        // A browser tab on another site would send its Origin: refuse those.
        const ollamaLocal = p.startsWith('/api/') && cfg.ollama?.enabled !== false && isLoopback(req) && isLocalHost(req) && !foreignOrigin(req);
        if (!ollamaLocal) {
          return errorFor(style, res, 401, `${key ? 'This API key is not the router key' : 'No API key was sent'}. This address is the API; to use the router in a browser, open ${urls(cfg).root}. For apps, copy the router key from that page (it is also in ${PATHS.config}) and send it as "Authorization: Bearer <key>".`, 'authentication_error');
        }
      }

      if (p.startsWith('/admin/api/')) {
        const body = req.method === 'GET' ? {} : await readJson(req);
        return await admin(cfg, req, res, p.slice('/admin/api/'.length), body);
      }

      if (req.method === 'GET' && (p === '/v1/models' || p === '/models')) {
        const flag = (n) => url.searchParams.has(n) && !/^(0|false|no)$/i.test(url.searchParams.get(n));
        return sendJson(res, 200, listModels(cfg, { all: flag('all'), ready: flag('ready') }));
      }
      if (req.method === 'GET' && p.startsWith('/v1/models/')) {
        const id = decodeURIComponent(p.slice('/v1/models/'.length));
        const m = listModels(cfg, { all: true }).data.find((x) => x.id === id);
        return m ? sendJson(res, 200, m) : sendJson(res, 404, { error: { message: `Model '${id}' not found`, type: 'invalid_request_error' } });
      }
      if (req.method === 'GET' && p.startsWith('/v1/responses/')) return handleGetResponse(p.split('/')[3], res);

      if (req.method !== 'POST' && p !== '/mcp') return errorFor(style, res, 405, `Use POST for ${p}`);
      const body = await readJson(req);

      switch (p) {
        case '/v1/chat/completions':
        case '/chat/completions':
          return await handleChat(cfg, body, res, ctx);
        case '/v1/completions':
        case '/completions':
          return await handleCompletions(cfg, body, res, ctx);
        case '/v1/responses':
        case '/responses':
          return await handleResponses(cfg, body, res, ctx);
        case '/v1/messages':
          return await handleMessages(cfg, body, res, ctx);
        case '/v1/messages/count_tokens':
          return handleCountTokens(body, res);
        case '/v1/embeddings':
        case '/embeddings':
          return sendJson(res, 200, await runEmbeddings(cfg, body, ctx));
        case '/mcp':
          if (cfg.mcp?.enabled === false) return errorFor(style, res, 404, 'MCP is disabled in settings');
          return await handleMcp(cfg, req, res, body, ctx);
        default:
          if (p.startsWith('/api/') && cfg.ollama?.enabled !== false) return await handleOllama(cfg, p, req.method, body, res, ctx);
          return errorFor(style, res, 404, `Unknown endpoint ${req.method} ${p}. See ${urls(cfg).root} for the list.`);
      }
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500 && !(e instanceof HttpError)) console.error('[aimonster] internal error:', e);
      errorFor(style, res, status, e.message || String(e), e.type);
    }
  });

  server.requestTimeout = 0; // long agent turns
  server.headersTimeout = 60000;
  server.keepAliveTimeout = 65000;

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(cfg.port, cfg.host, resolve);
  });
  initConnections(cfg, server.address().port);
  rememberOwnFiles();
  try { fs.writeFileSync(PATHS.pid, String(process.pid)); } catch { /* ignore */ }
  const shutdownFiles = () => {
    st.saveState();
    try { fs.unlinkSync(PATHS.pid); } catch { /* ignore */ }
  };
  const shutdown = () => {
    shutdownFiles();
    server.close();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  if (!quiet) printBanner(cfg);
  if (!quiet) {
    restarter = () => { shutdownFiles(); server.close(); server.closeAllConnections?.(); restartInstalled(cfg); };
    startUpdateChecks(cfg, (line) => console.log(line));
    // The new version starts by itself once nobody has used the router for two minutes and no sign-in is open.
    setInterval(() => { if (cfg.auto_update !== false && updateInfo().installed && !inUse && Date.now() - lastUse > 120000 && !signingIn()) restarter(); }, 15000).unref();
  }
  if (!quiet) probeGuests(cfg).catch(() => {});
  return { server, cfg };
}

function printBanner(cfg) {
  const u = urls(cfg);
  const targets = allTargets(cfg, 'chat');
  const guest = targets.length && targets.every((t) => t.key.anonymous);
  const provs = new Set(targets.filter((t) => !t.key.anonymous).map((t) => t.provider.slug)).size;
  const c = catalogStatus();
  const lines = [
    '',
    `  ⚡ AI Monster ${VERSION} is running`,
    '',
    `  Dashboard   ${u.root}`,
    `  OpenAI API  ${u.v1}`,
    `  API key     ${cfg.api_key}`,
    '',
    `  Catalog     ${c.providers} providers · ${c.models} models (${c.source})`,
    !targets.length
      ? `  Next step   add your first free key (1 minute, most need no card): ${u.root}/#keys  or  aimonster providers`
      : guest
      ? '  Mode        guest — works now with no keys, but slowly. Add free keys in the dashboard for real speed.'
      : `  Your keys   ${provs} provider${provs === 1 ? '' : 's'} · ${new Set(targets.map((t) => t.model.key)).size} models ready`,
    '',
    '  Use it with:  aimonster setup claude | codex | opencode | aider   (or see the dashboard → Connect)',
    '',
  ];
  const tunnel = sshTunnelHint(cfg);
  if (tunnel) {
    lines.push(
      '  Over SSH?    the dashboard only answers on this machine. On your own computer, run:',
      `              ${tunnel.command}`,
      `              then open ${tunnel.url}   (or share it on your network: aimonster start --host 0.0.0.0)`,
      '',
    );
  }
  console.log(lines.join('\n'));
}
