// Accounts the user signs in to: ChatGPT, OpenRouter, Hugging Face, GitHub, Vercel, Google Drive and Yandex Disk.
// Sign-in always happens on the service's own page. Tokens stay here, encrypted like the provider keys, and never reach a browser page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { PATHS, encrypt, decrypt, addKey, removeKey, saveConfig } from './config.js';
import { fetchVia, proxyFor } from './proxy.js';
import { HttpError, USER_AGENT } from './util.js';
import { qualityPrior, codingPrior } from './catalog.js';
import { UpstreamError } from './upstream.js';

const FILE = path.join(PATHS.home, 'connections.json');
const APPS_FILE = new URL('../oauth-apps.json', import.meta.url);
const MAX_TEXT = 60000;
const pending = {}; // id -> { url, code?, input?, error?, state?, verifier?, child? }
const b64 = (buf) => Buffer.from(buf).toString('base64url');
const random = () => b64(crypto.randomBytes(32));
const sha256 = (text) => b64(crypto.createHash('sha256').update(text).digest());
const seg = (value) => String(value ?? '').split('/').filter(Boolean).map((part) => {
  if (part === '..' || part === '.') throw new HttpError(400, 'The path must not contain . or ..');
  return encodeURIComponent(part);
}).join('/');
const clip = (text) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n[cut: too long]` : text);
const need = (args, ...names) => { for (const n of names) if (args[n] === undefined || args[n] === '') throw new HttpError(400, `${n} is required`); };

// ---------- storage ----------

let store = null;
function load() {
  if (store) return store;
  try { store = JSON.parse(decrypt(JSON.parse(fs.readFileSync(FILE, 'utf8')).data)); } catch { store = {}; }
  return store;
}
function save() {
  fs.mkdirSync(PATHS.home, { recursive: true, mode: 0o700 });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ data: encrypt(JSON.stringify(load())) }), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}
const account = (id) => load()[id] || null;
function put(id, value) { load()[id] = value; save(); }

/** Public client IDs: the ones shipped with this version, then the user's own. */
function app(id) {
  let shipped = {};
  try { shipped = JSON.parse(fs.readFileSync(APPS_FILE, 'utf8')); } catch { /* none shipped */ }
  const own = load().apps?.[id];
  return own?.client_id ? own : shipped[id]?.client_id ? shipped[id] : null;
}

// ---------- HTTP ----------

let config = {};
let port = 0;
export function initConnections(cfg, livePort) { config = cfg; port = livePort || cfg.port; }
const http = (url, init = {}) => fetchVia(proxyFor(config, null), url, { signal: AbortSignal.timeout(60000), ...init, headers: { 'user-agent': USER_AGENT, ...init.headers } });
async function readBody(res, what) {
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  if (res.ok) return json ?? text;
  const m = json?.error_description || json?.error?.message || json?.message || json?.detail || (typeof json?.error === 'string' ? json.error : '') || text.slice(0, 200);
  throw Object.assign(new HttpError(res.status === 401 ? 409 : 502, `${what}: ${m || `HTTP ${res.status}`}`), { upstream: res.status, code: typeof json?.error === 'string' ? json.error : json?.error?.code });
}
const form = (values) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString() });

// ---------- OAuth with PKCE (all but Vercel) ----------

const OPENAI = 'https://auth.openai.com';
const OPENAI_API = 'https://api.openai.com/v1';
const SHARE = 'chatgpt.tokens.use.direct';
// Services whose sign-in gives a key for a model provider: it is kept with the other provider keys, so routing, tests and limits treat it alike.
const PROVIDER = { openrouter: 'openrouter', huggingface: 'huggingface-router' };
const OAUTH = {
  chatgpt: {
    authorize: `${OPENAI}/api/accounts/authorize`, token: `${OPENAI}/api/accounts/oauth/token`, redirect: '/auth/callback',
    client: () => ({ client_id: account('chatgpt_app')?.client_id || 'dynamic_agent_client' }),
    params: () => {
      const known = account('chatgpt_app');
      if (!load().host_id) { load().host_id = `urn:uuid:${crypto.randomUUID()}`; save(); }
      return { scope: `openid profile email offline_access resource.invoke ${SHARE}`, resource: OPENAI_API, ext_agent_host_id: load().host_id, ...(known ? (account('chatgpt') && !account('chatgpt').plan ? { prompt: 'consent' } : {}) : { agent_name_hint: 'AI Monster' }) };
    },
    exchange: { resource: OPENAI_API },
  },
  openrouter: { // no registration: any app may ask, and gets a key of its own
    authorize: 'https://openrouter.ai/auth', token: 'https://openrouter.ai/api/v1/auth/keys', redirect: '/auth/callback', host: 'localhost',
    client: () => ({}),
    params: (p) => ({ response_type: '', redirect_uri: '', callback_url: p.redirect_uri, key_label: 'AI Monster' }),
  },
  huggingface: { // the client ID is the address of a public file that describes this app (Client ID Metadata Document)
    authorize: 'https://huggingface.co/oauth/authorize', token: 'https://huggingface.co/oauth/token', redirect: '/auth/callback',
    client: () => app('huggingface') || { client_id: 'https://zmlsaggg.github.io/AIMonster/oauth-client.json' },
    params: () => ({ scope: 'openid profile inference-api' }),
  },
  github: { // an app of the user's own, see startGithub
    authorize: 'https://github.com/login/oauth/authorize', token: 'https://github.com/login/oauth/access_token', redirect: '/auth/callback',
    client: () => app('github'),
    params: () => ({ response_type: '' }),
  },
  gdrive: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', redirect: '/auth/callback',
    client: () => app('gdrive'),
    params: () => ({ scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file', access_type: 'offline', prompt: 'consent' }),
  },
  yandex: {
    authorize: 'https://oauth.yandex.com/authorize', token: 'https://oauth.yandex.com/token',
    client: () => app('yandex'), // Yandex shows a code that the user pastes: it refuses http://127.0.0.1 addresses
    params: () => ({ redirect_uri: 'https://oauth.yandex.ru/verification_code', scope: 'cloud_api:disk.info cloud_api:disk.read cloud_api:disk.write' }),
  },
};

const local = (where, host = '127.0.0.1') => `http://${host}:${port}${where}`;
function startOauth(id) {
  const o = OAUTH[id];
  const client = o.client();
  if (!client) throw new HttpError(400, 'Add the client ID first');
  const p = { state: random(), verifier: random(), nonce: random(), client, redirect_uri: o.redirect ? local(o.redirect, o.host) : undefined };
  const query = { response_type: 'code', client_id: client.client_id, redirect_uri: p.redirect_uri, state: p.state, code_challenge: sha256(p.verifier), code_challenge_method: 'S256', ...(id === 'chatgpt' ? { nonce: p.nonce } : {}), ...o.params(p) };
  p.url = `${o.authorize}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v))}`;
  p.input = !o.redirect;
  pending[id] = p;
}

/**
 * GitHub wants a client secret even with PKCE, and a secret inside a public program is none.
 * So GitHub registers a small private app in the user's own account: two confirmations there, once. Its secret stays in our encrypted file.
 */
const GITHUB_NEW = 'https://github.com/settings/apps/new';
function startGithub(fresh) {
  if (!fresh && app('github')?.redirect === local('/auth/callback')) return startOauth('github'); // GitHub compares the port too
  const p = pending.github = { state: random(), registering: true };
  p.url = local(`/auth/github?${new URLSearchParams({ state: p.state })}`);
}
/** The page that hands the description of the app over to GitHub (GitHub takes it only as a form). */
export function githubForm(state) {
  if (!pending.github?.registering || pending.github.state !== state) return null;
  const back = local('/auth/callback');
  return {
    action: `${GITHUB_NEW}?${new URLSearchParams({ state })}`,
    manifest: JSON.stringify({ name: `AI Monster ${crypto.randomBytes(4).toString('hex')}`, url: 'https://github.com/zmlsaggg/AIMonster', description: 'Lets AI Monster on my computer work with my repositories.', redirect_url: back, callback_urls: [back], setup_url: back, public: false, default_permissions: { metadata: 'read', contents: 'write', issues: 'write', pull_requests: 'write' } }),
  };
}
async function registerGithub(code) {
  const made = await readBody(await http(`${GH}/app-manifests/${encodeURIComponent(code)}/conversions`, { method: 'POST', headers: { accept: 'application/vnd.github+json' } }), 'GitHub did not create the app');
  if (!made.client_id || !made.client_secret || !/^[\w-]+$/.test(made.slug || '')) throw new HttpError(502, 'GitHub did not create the app');
  load().apps = { ...load().apps, github: { client_id: made.client_id, client_secret: made.client_secret, slug: made.slug, redirect: local('/auth/callback') } };
  save();
  startOauth('github');
  return pending.github.url;
}
const githubInstall = () => (app('github')?.slug ? `https://github.com/apps/${app('github').slug}/installations/new` : null);

// ---------- keys of model providers that come from a sign-in ----------

const ownKey = (id) => config.providers?.[PROVIDER[id]]?.keys?.find((k) => k.id === account(id)?.key_id);
const connected = (id) => Boolean(account(id)?.access && (!PROVIDER[id] || ownKey(id)));
function dropKey(id) {
  const key = account(id)?.key_id;
  if (key && removeKey(config, PROVIDER[id], key)) saveConfig(config);
}
/** The access token of Hugging Face runs out after some hours: renews it before a request. */
export async function renewKey(target) {
  const id = Object.keys(PROVIDER).find((x) => PROVIDER[x] === target.provider.slug);
  const rec = account(id);
  if (!rec?.expires || rec.key_id !== target.key.id) return;
  try { target.key.value = await accessToken(id); } catch (e) { throw new UpstreamError(account(id)?.expired || !rec.refresh ? 'auth' : 'network', 0, e.message); }
}
/** Keys that only live for hours are of no use outside this router. */
export const isShortLived = (keyId) => Object.keys(PROVIDER).some((id) => account(id)?.key_id === keyId && account(id).expires);

async function finishOauth(id, code, returnedClient) {
  const p = pending[id];
  const o = OAUTH[id];
  let clientId = p.client.client_id;
  if (id === 'chatgpt') {
    if (clientId === 'dynamic_agent_client') {
      if (!returnedClient) throw new HttpError(502, 'ChatGPT did not finish the registration. Try again.');
      clientId = returnedClient;
    } else if (returnedClient && returnedClient !== clientId) throw new HttpError(502, 'ChatGPT answered for another app. Try again.');
  }
  const tokens = id === 'openrouter'
    ? await readBody(await http(o.token, post({ code, code_verifier: p.verifier, code_challenge_method: 'S256' })), 'Sign-in failed').then((t) => ({ access_token: t.key }))
    : await readBody(await http(o.token, form({ grant_type: 'authorization_code', code, client_id: clientId, client_secret: p.client.client_secret, redirect_uri: p.redirect_uri, code_verifier: p.verifier, ...o.exchange })), 'Sign-in failed');
  if (!tokens.access_token) throw new HttpError(502, tokens.error_description || 'The service returned no access token');
  const rec = { access: tokens.access_token, refresh: tokens.refresh_token || null, expires: tokens.expires_in ? Date.now() + tokens.expires_in * 1000 : null, client_id: clientId };
  if (id === 'chatgpt') {
    const who = await verifyIdToken(tokens.id_token, clientId, p.nonce);
    put('chatgpt_app', { client_id: clientId });
    Object.assign(rec, { name: who.email || who.name || 'ChatGPT', plan: String(tokens.scope || '').split(/\s+/).includes(SHARE), models: [] });
  }
  if (PROVIDER[id]) {
    dropKey(id);
    rec.key_id = addKey(config, PROVIDER[id], tokens.access_token, `${NAMES[id]} sign-in`);
    saveConfig(config);
  }
  put(id, rec);
  try {
    if (id === 'chatgpt' && rec.plan) await loadChatgptModels();
    // The saved record is read after the call: the call itself may have renewed the tokens.
    const named = (name) => { if (account(id)) put(id, { ...account(id), name }); };
    if (id === 'github') named((await call('github', `${GH}/user`)).login);
    if (id === 'huggingface') named((await call('huggingface', 'https://huggingface.co/oauth/userinfo')).preferred_username);
    if (id === 'gdrive') named((await call('gdrive', 'https://www.googleapis.com/drive/v3/about?fields=user')).user?.emailAddress);
    if (id === 'yandex') named((await call('yandex', 'https://cloud-api.yandex.net/v1/disk')).user?.login);
  } catch (e) { put(id, { ...account(id), warning: e.message }); }
}

async function verifyIdToken(token, clientId, nonce) {
  const parts = String(token || '').split('.');
  const bad = () => new HttpError(502, 'The identity returned by ChatGPT could not be verified');
  if (parts.length !== 3) throw bad();
  let head, claims;
  try { [head, claims] = parts.slice(0, 2).map((x) => JSON.parse(Buffer.from(x, 'base64url').toString())); } catch { throw bad(); }
  const { keys = [] } = await readBody(await http(`${OPENAI}/.well-known/jwks.json`), 'Could not load the keys of ChatGPT');
  const jwk = keys.find((k) => k.kid === head.kid);
  const valid = head.alg === 'RS256' && jwk && crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!valid || claims.iss !== OPENAI || ![claims.aud].flat().includes(clientId) || claims.nonce !== nonce || !(claims.exp * 1000 > Date.now() - 60000)) throw bad();
  return claims;
}

const DEAD = /^(invalid_grant|bad_refresh_token|invalid_refresh_token|token_expired|refresh_token_)/;
const refreshing = {};
/** A valid access token, renewed when it runs out. Refresh tokens rotate, so only one renewal runs at a time. */
async function accessToken(id) {
  const rec = account(id);
  if (!rec?.access) throw new HttpError(409, `${NAMES[id]} is not connected. Open Connections and sign in.`);
  if (!rec.expires || rec.expires - Date.now() > 60000) return rec.access;
  if (!rec.refresh) throw new HttpError(409, `Sign in to ${NAMES[id]} again (Connections)`);
  refreshing[id] ||= (async () => {
    try {
      const o = OAUTH[id];
      const t = await readBody(await http(o.token, form({ grant_type: 'refresh_token', refresh_token: rec.refresh, client_id: rec.client_id, client_secret: id === 'chatgpt' ? undefined : app(id)?.client_secret, ...o.exchange })), `Could not renew the sign-in to ${NAMES[id]}`);
      if (!t.access_token) throw Object.assign(new HttpError(409, t.error_description || `Sign in to ${NAMES[id]} again (Connections)`), { code: t.error }); // GitHub reports errors with HTTP 200
      const key = ownKey(id);
      if (key) { key.value = t.access_token; saveConfig(config); }
      if (account(id)) put(id, { ...account(id), access: t.access_token, refresh: t.refresh_token || rec.refresh, expires: Date.now() + (t.expires_in || 3600) * 1000 });
      return t.access_token;
    } catch (e) {
      if (DEAD.test(e.code || '') && account(id)) { dropKey(id); put(id, { name: rec.name, expired: true }); }
      throw e;
    } finally { delete refreshing[id]; }
  })();
  return refreshing[id];
}

/** One request to a connected service. raw: the Response itself. */
async function call(id, url, init = {}, raw = false) {
  const scheme = id === 'yandex' ? 'OAuth' : 'Bearer';
  const res = await http(url, { ...init, headers: { authorization: `${scheme} ${await accessToken(id)}`, accept: 'application/json', ...init.headers } });
  if (res.status === 401 && account(id)) put(id, { name: account(id).name, expired: true });
  return raw && res.ok ? res : readBody(res, NAMES[id]);
}
const post = (body, method = 'POST') => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function textOf(res) {
  if (Number(res.headers.get('content-length')) > 5e6) throw new HttpError(400, 'The file is larger than 5 MB');
  const text = Buffer.from(await res.arrayBuffer()).toString('utf8');
  if (text.includes('\0') || text.includes('\uFFFD')) throw new HttpError(400, 'Not a text file');
  return clip(text);
}

// ---------- official command-line apps (GitHub, Vercel) ----------
// They sign in with a code on the service's own page, so nobody has to register an app or create a token.
// Version and checksum are fixed here: a changed download is refused.

const CLI = {
  github: {
    exe: 'gh', url: (f) => `https://github.com/cli/cli/releases/download/v2.108.0/${f}`, size: '15 MB',
    files: {
      'linux-x64': ['gh_2.108.0_linux_amd64.tar.gz', 'sha256-CecP2ZOH5SvgGUExqvusER00BJcMzAqTb3dlS7pfaR4='],
      'linux-arm64': ['gh_2.108.0_linux_arm64.tar.gz', 'sha256-RrsbB43ITOgXtqFNwe6z4dfH5sFvYahLc+2KL0Rm3wI='],
      'darwin-x64': ['gh_2.108.0_macOS_amd64.zip', 'sha256-bL7jS0lQg0FMXSRTl0GxzQYorJb47hAHyiBfGko/UMQ='],
      'darwin-arm64': ['gh_2.108.0_macOS_arm64.zip', 'sha256-HWThijsIycIhCRebTH5x7+5ZhRr9zzamfw2+27d9xQk='],
      'win32-x64': ['gh_2.108.0_windows_amd64.zip', 'sha256-+/FsVAxMFn/QtV2hXlLNYu5Ho2vbVOMJJYNpnv8wHvc='],
      'win32-arm64': ['gh_2.108.0_windows_arm64.zip', 'sha256-tcg6ucg26J6753mQJJVWWQO57d+YaIx79K+ImGk8CH4='],
    },
  },
  vercel: {
    exe: 'vercel', url: (f) => `https://registry.npmjs.org/@vercel/vc-native-${f}/-/vc-native-${f}-69.10.0.tgz`, size: '50 MB',
    files: {
      'win32-x64': ['win32-x64', 'sha512-3+g5yeh/ubbiZ0q3/HOFpjHq4GBjzV49dKWrw+9frMWL/wRJa180iCNTQfrECzJ7pv4c1gI0G+QohC0tM8jFfA=='],
      'win32-arm64': ['win32-arm64', 'sha512-9+99TcwHxZuMbICoFjmZLadjutyGyHfqRNUN1cgcR8aGJxdW1jozMok1LbeexVOAlc5pQ4dpQga/t2vfZ7DhVg=='],
      'darwin-arm64': ['darwin-arm64', 'sha512-ld79DQ2Tj22cZs942uKAvzrkjwQBp4JLxtWmDbe+DxvsuikBDakf5fuAZISDOcGColtp+w5Av9NbiYnXA9A/nQ=='],
      'darwin-x64': ['darwin-x64', 'sha512-FJET8eOcTz/xYFEMxImbEsligJMrRu8Y4gKDMRg/BZ+xawsl17iRTYTaL17ZiSoEVJ3aBxKQApAQjupqYnR2+g=='],
      'linux-arm64': ['linux-arm64', 'sha512-MEl15B5oSaW3jc0R8GR0/u2wnAbWrsoI/6P8rI9j3RlLW4ougzxvk1oD8tdx73BK5Ii/ME1M9dGe3sSAWa0DfA=='],
      'linux-x64': ['linux-x64', 'sha512-g1AJXR62oV2bGto2FSTbmG5i37fRkyakpjqyFRF1OKO2sVw1s1W4hqxLVrUjJHkwXp79t2loyhpiV/CzENy+tA=='],
    },
  },
};
const platform = `${process.platform}-${process.arch}`;
const toolsDir = path.join(PATHS.home, 'tools');
const cliHome = (id) => path.join(toolsDir, `${id}-login`);

function findFile(dir, names) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { const hit = findFile(full, names); if (hit) return hit; } else if (names.includes(e.name)) return full;
  }
  return null;
}
const installs = {};
/** Path of the official app; downloaded once, on the first sign-in. */
function cli(id) {
  if (process.env[`FREE_LLM_CLI_${id.toUpperCase()}`]) return process.env[`FREE_LLM_CLI_${id.toUpperCase()}`]; // a copy the user already has
  const c = CLI[id];
  const [file, sum] = c.files[platform] || [];
  if (!file) throw new HttpError(400, `${NAMES[id]} has no sign-in app for this computer (${platform})`);
  const dir = path.join(toolsDir, `${id}-${crypto.createHash('sha256').update(sum).digest('hex').slice(0, 10)}`);
  const names = [c.exe, `${c.exe}.exe`];
  if (fs.existsSync(dir)) return findFile(dir, names);
  installs[id] ||= (async () => {
    const tmp = `${dir}.tmp`;
    try {
      const res = await http(c.url(file), { signal: AbortSignal.timeout(600000) });
      if (!res.ok) throw new HttpError(502, `Could not download the ${NAMES[id]} app (HTTP ${res.status})`);
      const data = Buffer.from(await res.arrayBuffer());
      const [algo] = sum.split('-', 1);
      if (`${algo}-${crypto.createHash(algo).update(data).digest('base64')}` !== sum) throw new HttpError(502, `The downloaded ${NAMES[id]} app does not match its checksum, so it was not used`);
      fs.rmSync(tmp, { recursive: true, force: true });
      fs.mkdirSync(tmp, { recursive: true, mode: 0o700 });
      const archive = path.join(tmp, 'archive');
      fs.writeFileSync(archive, data);
      const x = spawnSync('tar', ['-xf', archive, '-C', tmp], { encoding: 'utf8' }); // bsdtar on macOS and Windows opens zip files too
      if (x.status !== 0) throw new HttpError(500, `Could not unpack the ${NAMES[id]} app: ${(x.stderr || x.error?.message || '').trim().split('\n')[0]}`);
      fs.rmSync(archive);
      const exe = findFile(tmp, names);
      if (!exe) throw new HttpError(500, `The ${NAMES[id]} app was not in the download`);
      fs.chmodSync(exe, 0o755);
      fs.renameSync(tmp, dir);
      return findFile(dir, names);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); delete installs[id]; }
  })();
  return installs[id];
}
function cliEnv(id) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^(GH_|GITHUB_|VERCEL_|FREE_LLM_|AIMONSTER_)|_(KEY|TOKEN|SECRET)$/i.test(k)) env[k] = v; // the app gets no keys of ours
  const proxy = proxyFor(config, null);
  if (proxy) Object.assign(env, { HTTPS_PROXY: proxy, HTTP_PROXY: proxy });
  return { ...env, NO_COLOR: '1', ...(id === 'github' ? { GH_CONFIG_DIR: cliHome(id), GH_PROMPT_DISABLED: '1' } : {}) };
}
const cliArgs = (id, args) => (id === 'vercel' ? ['--global-config', cliHome(id), '--no-color', ...args] : args);
async function runCli(id, args, input = '') {
  const exe = await cli(id);
  return new Promise((resolve, reject) => {
    const child = spawn(exe, cliArgs(id, args), { env: cliEnv(id), windowsHide: true, timeout: 120000 });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new HttpError(502, `${NAMES[id]}: ${(err || out).trim().split('\n').slice(-3).join(' ').slice(0, 300) || `exit code ${code}`}`))));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]|\u001b\]8;[^\u0007\u001b]*(?:\u0007|\u001b\\)/g;
/** Starts the sign-in of the official app and reads the page address and the code it prints. */
async function startCli(id) {
  const p = pending[id] = { note: `Getting the official ${NAMES[id]} app (about ${CLI[id].size}, once)…` };
  try {
    const exe = await cli(id);
    if (pending[id] !== p) return;
    p.note = 'Starting…';
    fs.rmSync(cliHome(id), { recursive: true, force: true });
    fs.mkdirSync(cliHome(id), { recursive: true, mode: 0o700 });
    const args = id === 'github' ? ['auth', 'login', '--web', '--hostname', 'github.com', '--git-protocol', 'https', ...(process.env.FREE_LLM_CLI_GITHUB ? [] : ['--insecure-storage'])] : ['login'];
    const child = p.child = spawn(exe, cliArgs(id, args), { env: { ...cliEnv(id), BROWSER: 'true' }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 });
    let text = '';
    const read = (chunk) => {
      text = (text + chunk).slice(-20000);
      const plain = text.replace(ANSI, '');
      const url = plain.match(id === 'github' ? /https:\/\/github\.com\/login\/device\b/ : /https:\/\/vercel\.com\/\S*device\S*/)?.[0];
      const code = plain.match(id === 'github' ? /code: ([A-Z0-9]{4}-[A-Z0-9]{4})/ : /(?:user_code=|enter )([A-Z0-9]{4}-[A-Z0-9]{4})/)?.[1];
      if (url) p.url = url;
      if (code) p.code = code;
      if (p.url) delete p.note;
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    child.on('error', (e) => { p.error = e.message; });
    child.on('close', async (code) => {
      if (pending[id] !== p) return;
      try {
        if (code !== 0) throw new Error(text.replace(ANSI, '').trim().split('\n').pop()?.slice(0, 300) || 'The sign-in was not finished');
        if (id === 'github') {
          const access = (await runCli('github', ['auth', 'token', '--hostname', 'github.com'])).trim();
          fs.rmSync(cliHome(id), { recursive: true, force: true }); // from here on the token is only in our encrypted file
          put(id, { access });
          put(id, { access, name: (await call('github', `${GH}/user`)).login });
        } else {
          put(id, { access: 'cli' }); // the Vercel app keeps and renews its own sign-in
          put(id, { access: 'cli', name: (await vercel('/v2/user')).user?.username });
        }
        delete pending[id];
      } catch (e) { delete load()[id]; save(); p.error = e.message; }
    });
  } catch (e) { p.error = e.message; }
}

// ---------- what the models can use ----------

const GH = 'https://api.github.com';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const YA = 'https://cloud-api.yandex.net/v1/disk/resources';
const repo = (args) => { need(args, 'repo'); if (!/^[\w.-]+\/[\w.-]+$/.test(args.repo)) throw new HttpError(400, 'repo must look like owner/name'); return `${GH}/repos/${args.repo}`; };
async function vercel(endpoint, { method = 'GET', body } = {}) {
  const text = await runCli('vercel', ['api', endpoint, '-X', method, '--raw', ...(body ? ['--input', '-'] : [])], body ? JSON.stringify(body) : '');
  try { return JSON.parse(text); } catch { throw new HttpError(502, `Vercel: ${text.trim().slice(0, 200)}`); }
}
const str = (description) => ({ type: 'string', description });
const REPO = { repo: str('owner/name') };

/** name: [service, changes something?, description, properties, required, run] */
const TOOLS = {
  github_list_repos: ['github', false, 'List the repositories of the signed-in GitHub account, newest first.', {}, [],
    async () => (await call('github', `${GH}/user/repos?sort=updated&per_page=50`)).map((r) => ({ repo: r.full_name, private: r.private, default_branch: r.default_branch, updated: r.updated_at, description: r.description }))],
  github_list_files: ['github', false, 'List all files of a GitHub repository.', { ...REPO, branch: str('Branch; empty for the default one') }, ['repo'],
    async (a) => { const t = await call('github', `${repo(a)}/git/trees/${seg(a.branch) || 'HEAD'}?recursive=1`); return clip(t.tree.filter((x) => x.type === 'blob').map((x) => x.path).join('\n')); }],
  github_read_file: ['github', false, 'Read a text file of a GitHub repository.', { ...REPO, path: str('File path'), branch: str('Branch; empty for the default one') }, ['repo', 'path'],
    async (a) => textOf(await call('github', `${repo(a)}/contents/${seg(a.path)}${a.branch ? `?ref=${encodeURIComponent(a.branch)}` : ''}`, { headers: { accept: 'application/vnd.github.raw+json' } }, true))],
  github_list_issues: ['github', false, 'List open issues and pull requests of a repository.', REPO, ['repo'],
    async (a) => (await call('github', `${repo(a)}/issues?per_page=50`)).map((i) => ({ number: i.number, title: i.title, pull_request: Boolean(i.pull_request), author: i.user?.login, body: (i.body || '').slice(0, 1000) }))],
  github_create_issue: ['github', true, 'Create an issue in a repository.', { ...REPO, title: str('Title'), body: str('Text, Markdown') }, ['repo', 'title'],
    async (a) => ({ url: (await call('github', `${repo(a)}/issues`, post({ title: a.title, body: a.body || '' }))).html_url })],
  github_commit_file: ['github', true, 'Create or replace one file with a commit. A branch that does not exist is created from the default one.', { ...REPO, path: str('File path'), content: str('Full new content'), message: str('Commit message'), branch: str('Branch to commit to') }, ['repo', 'path', 'content', 'message', 'branch'],
    async (a) => {
      const base = repo(a);
      const missing = (e) => { if (e.upstream === 404) return null; throw e; };
      if (!await call('github', `${base}/git/ref/heads/${seg(a.branch)}`).catch(missing)) {
        const main = (await call('github', base)).default_branch;
        const { object } = await call('github', `${base}/git/ref/heads/${seg(main)}`);
        await call('github', `${base}/git/refs`, post({ ref: `refs/heads/${a.branch}`, sha: object.sha }));
      }
      const old = await call('github', `${base}/contents/${seg(a.path)}?ref=${encodeURIComponent(a.branch)}`).catch(missing);
      const r = await call('github', `${base}/contents/${seg(a.path)}`, post({ message: a.message, branch: a.branch, content: Buffer.from(a.content).toString('base64'), ...(old?.sha ? { sha: old.sha } : {}) }, 'PUT'));
      return { commit: r.commit?.html_url };
    }],
  github_commit_files: ['github', true, 'Commit multiple edited files to one Git branch in a single commit. Creates the branch from the repository default branch when it does not exist.', {
    ...REPO, branch: str('Target branch; use a feature branch for review'), message: str('Commit message'),
    files: { type: 'array', items: { type: 'object', properties: { path: str('Repository-relative path'), content: str('Full file content') }, required: ['path', 'content'] } }
  }, ['repo', 'branch', 'message', 'files'],
    async (a) => {
      const base = repo(a), branch = String(a.branch || '').trim(), files = Array.isArray(a.files) ? a.files : [];
      if (!/^[A-Za-z0-9._/-]{1,120}$/.test(branch) || branch.startsWith('/') || branch.split('/').some((part) => !part || part === '.' || part === '..')) throw new HttpError(400, 'Invalid Git branch name');
      if (!files.length || files.length > 100) throw new HttpError(400, 'Commit between 1 and 100 files at a time');
      let total = 0;
      const clean = files.map((file) => {
        const path = String(file?.path || '');
        const content = String(file?.content ?? '');
        if (!path || path.startsWith('/') || path.includes('\\') || path.split('/').some((part) => !part || part === '.' || part === '..')) throw new HttpError(400, 'Every file needs a safe repository-relative path');
        if (/^(?:\.env(?:\.|$)|\.git(?:\/|$)|node_modules(?:\/|$)|.*(?:id_rsa|\.pem|\.key)$)/i.test(path)) throw new HttpError(400, 'Secret and dependency files cannot be committed from a workspace');
        if (Buffer.byteLength(content) > 512 * 1024) throw new HttpError(400, 'A changed file exceeds 512 KB: ' + path);
        total += Buffer.byteLength(content);
        return { path, content };
      });
      if (new Set(clean.map((file) => file.path)).size !== clean.length) throw new HttpError(400, 'The same file path was supplied more than once');
      if (total > 5 * 1024 * 1024) throw new HttpError(400, 'The workspace commit exceeds 5 MB');
      const missing = (error) => { if (error.upstream === 404) return null; throw error; };
      let ref = await call('github', base + '/git/ref/heads/' + seg(branch)).catch(missing);
      if (!ref) {
        const defaultBranch = (await call('github', base)).default_branch;
        const root = await call('github', base + '/git/ref/heads/' + seg(defaultBranch));
        try {
          await call('github', base + '/git/refs', post({ ref: 'refs/heads/' + branch, sha: root.object.sha }));
        } catch (error) {
          if (error.upstream !== 422) throw error; // another client created the same branch
        }
        ref = await call('github', base + '/git/ref/heads/' + seg(branch));
      }
      const parent = await call('github', base + '/git/commits/' + encodeURIComponent(ref.object.sha));
      const blobs = [];
      for (const file of clean) {
        const blob = await call('github', base + '/git/blobs', post({ content: file.content, encoding: 'utf-8' }));
        blobs.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const tree = await call('github', base + '/git/trees', post({ base_tree: parent.tree.sha, tree: blobs }));
      const commit = await call('github', base + '/git/commits', post({ message: String(a.message || 'Update workspace'), tree: tree.sha, parents: [parent.sha] }));
      await call('github', base + '/git/refs/heads/' + seg(branch), post({ sha: commit.sha, force: false }, 'PATCH'));
      return { commit: commit.html_url, branch, files: clean.length };
    }],
  github_create_pull_request: ['github', true, 'Open a pull request.', { ...REPO, title: str('Title'), body: str('Text, Markdown'), head: str('Branch with the changes'), base: str('Target branch; empty for the default one') }, ['repo', 'title', 'head'],
    async (a) => ({ url: (await call('github', `${repo(a)}/pulls`, post({ title: a.title, body: a.body || '', head: a.head, base: a.base || (await call('github', repo(a))).default_branch }))).html_url })],
  vercel_list_projects: ['vercel', false, 'List the Vercel projects of the signed-in account.', {}, [],
    async () => (await vercel('/v9/projects?limit=50')).projects.map((p) => ({ id: p.id, name: p.name, framework: p.framework, url: p.targets?.production?.alias?.[0] }))],
  vercel_list_deployments: ['vercel', false, 'List the latest Vercel deployments with their state.', { project_id: str('Project ID; empty for all projects') }, [],
    async (a) => (await vercel(`/v6/deployments?limit=20${a.project_id ? `&projectId=${encodeURIComponent(a.project_id)}` : ''}`)).deployments.map((d) => ({ id: d.uid, project: d.name, state: d.state, target: d.target, url: d.url, created: new Date(d.created).toISOString() }))],
  vercel_deploy: ['vercel', true, 'Publish files as a Vercel deployment. In the Agent, leave files empty to publish the open project.', { name: str('Project name: lowercase letters, digits and dashes'), production: { type: 'boolean', description: 'true: replace the live site; false: a preview' }, files: { type: 'array', items: { type: 'object', properties: { path: str('File path'), content: str('Text content') }, required: ['path', 'content'] } } }, ['name'],
    async (a) => {
      need(a, 'files');
      const d = await vercel('/v13/deployments?skipAutoDetectionConfirmation=1', { method: 'POST', body: { name: a.name, files: a.files.map((f) => ({ file: f.path, data: f.content })), projectSettings: { framework: null }, ...(a.production ? { target: 'production' } : {}) } });
      return { id: d.id, url: `https://${d.url}`, state: d.readyState };
    }],
  drive_search: ['gdrive', false, 'Search files in Google Drive by name or content. An empty query lists the newest files.', { query: str('Words to find') }, [],
    async (a) => {
      const text = String(a.query || '').replace(/[\\']/g, '\\$&');
      const q = 'trashed = false' + (text ? " and (name contains '" + text + "' or fullText contains '" + text + "')" : '');
      const params = new URLSearchParams({ q, pageSize: 40, fields: 'files(id,name,mimeType,modifiedTime)', ...(text ? {} : { orderBy: 'modifiedTime desc' }) });
      return (await call('gdrive', DRIVE + '?' + params)).files;
    }],
  drive_list_folder: ['gdrive', false, 'List the direct files and folders inside a Google Drive folder.', { folder_id: str('Folder ID; use root for My Drive') }, [],
    async (a) => {
      const folder = String(a.folder_id || 'root').replace(/['\\]/g, '');
      const q = "'" + folder + "' in parents and trashed = false";
      const params = new URLSearchParams({ q, pageSize: 1000, orderBy: 'folder,name', fields: 'files(id,name,mimeType,modifiedTime,parents,webViewLink,size)' });
      return call('gdrive', DRIVE + '?' + params);
    }],
  drive_create_folder: ['gdrive', true, 'Create a folder in Google Drive.', { name: str('Folder name'), folder_id: str('Parent folder ID; optional') }, ['name'],
    async (a) => call('gdrive', DRIVE + '?fields=id,name,mimeType,parents', post({ name: a.name, mimeType: 'application/vnd.google-apps.folder', ...(a.folder_id ? { parents: [a.folder_id] } : {}) }))],
  drive_read_file: ['gdrive', false, 'Read a text file, document or spreadsheet from Google Drive.', { file_id: str('File ID') }, ['file_id'],
    async (a) => {
      const url = `${DRIVE}/${encodeURIComponent(a.file_id)}`;
      const { mimeType } = await call('gdrive', `${url}?fields=mimeType`);
      const native = mimeType.startsWith('application/vnd.google-apps.');
      return textOf(await call('gdrive', native ? `${url}/export?mimeType=${encodeURIComponent(mimeType.endsWith('.spreadsheet') ? 'text/csv' : 'text/plain')}` : `${url}?alt=media`, {}, true));
    }],
  drive_create_file: ['gdrive', true, 'Create a text file in Google Drive. Existing source files are read-only; save edited copies beside the originals.', { name: str('File name'), content: str('Text'), folder_id: str('Parent folder ID; optional') }, ['name', 'content'],
    async (a) => {
      const mark = 'm' + random();
      const metadata = { name: a.name, ...(a.folder_id ? { parents: [a.folder_id] } : {}) };
      const body = '--' + mark + '\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata) + '\r\n--' + mark + '\r\ncontent-type: text/plain; charset=UTF-8\r\n\r\n' + a.content + '\r\n--' + mark + '--';
      return call('gdrive', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', { method: 'POST', headers: { 'content-type': 'multipart/related; boundary=' + mark }, body });
    }],
  yadisk_list: ['yandex', false, 'List a folder of Yandex Disk.', { path: str('Folder, for example /Documents; empty for the root') }, [],
    async (a) => (await call('yandex', `${YA}?${new URLSearchParams({ path: `disk:/${String(a.path || '').replace(/^(disk:)?\/+/, '')}`, limit: 200, sort: '-modified' })}`))._embedded?.items.map((i) => ({ path: i.path, type: i.type, size: i.size, modified: i.modified })) || 'Not a folder'],
  yadisk_read_file: ['yandex', false, 'Read a text file from Yandex Disk.', { path: str('File path') }, ['path'],
    async (a) => { const { href } = await call('yandex', `${YA}/download?path=${encodeURIComponent(a.path)}`); const r = await http(href); if (!r.ok) throw new HttpError(502, `Yandex Disk: HTTP ${r.status}`); return textOf(r); }],
  yadisk_create_folder: ['yandex', true, 'Create a folder on Yandex Disk.', { path: str('Full folder path, such as /Projects/My App') }, ['path'],
    async (a) => {
      const raw = String(a.path || '').replace(/^disk:/, '').replace(/^\/+/, '');
      const path = 'disk:/' + raw;
      await call('yandex', YA + '?' + new URLSearchParams({ path }), { method: 'PUT' });
      return { path: '/' + raw };
    }],
  yadisk_write_file: ['yandex', true, 'Create or replace a text file on Yandex Disk.', { path: str('File path'), content: str('Text') }, ['path', 'content'],
    async (a) => {
      const raw = String(a.path || '').replace(/^disk:/, '').replace(/^\/+/, '');
      const path = 'disk:/' + raw;
      const href = (await call('yandex', YA + '/upload?overwrite=true&path=' + encodeURIComponent(path))).href;
      const r = await http(href, { method: 'PUT', body: a.content });
      if (!r.ok) throw new HttpError(502, 'Yandex Disk: HTTP ' + r.status);
      return { saved: '/' + raw };
    }],
    async (a) => { const { href } = await call('yandex', `${YA}/upload?overwrite=true&path=${encodeURIComponent(a.path)}`); const r = await http(href, { method: 'PUT', body: a.content }); if (!r.ok) throw new HttpError(502, `Yandex Disk: HTTP ${r.status}`); return { saved: a.path }; }],
};

export function connectionTools() {
  return Object.entries(TOOLS).filter(([, [id]]) => account(id)?.access).map(([name, [service, writes, description, properties, required]]) => ({ service, writes, type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } }));
}
export async function runConnectionTool(name, args = {}, confirmed = false) {
  if (!Object.hasOwn(TOOLS, name)) throw new HttpError(404, `Unknown tool ${name}`);
  const [, writes, , , required, run] = TOOLS[name];
  if (writes && !confirmed) throw new HttpError(403, 'The user must confirm this action first');
  need(args, ...required);
  const result = await run(args);
  return typeof result === 'string' ? result : clip(JSON.stringify(result, null, 1));
}

// ---------- list, sign in, sign out ----------

const NAMES = { chatgpt: 'ChatGPT', openrouter: 'OpenRouter', huggingface: 'Hugging Face', github: 'GitHub', vercel: 'Vercel', gdrive: 'Google Drive', yandex: 'Yandex Disk', claude: 'Claude' };
const APP_HELP = {
  gdrive: { url: 'https://console.cloud.google.com/apis/credentials', text: 'Create an OAuth client of the type “Desktop app” and turn on the Google Drive API.', secret: true },
  yandex: { url: 'https://oauth.yandex.com/client/new/', text: 'Create an app with the redirect address https://oauth.yandex.ru/verification_code and the Yandex Disk rights to read, write and see information.' },
};
const LEAVE = { chatgpt: 'https://chatgpt.com/', openrouter: 'https://openrouter.ai/settings/keys', huggingface: 'https://huggingface.co/settings/connected-applications', github: 'https://github.com/settings/apps/authorizations', vercel: 'https://vercel.com/account/tokens', gdrive: 'https://myaccount.google.com/connections', yandex: 'https://id.yandex.com/personal/data-access' };

export const signingIn = () => Object.values(pending).some((p) => !p.error);
export function connectionsView() {
  return Object.keys(NAMES).map((id) => {
    const rec = account(id), p = pending[id];
    return {
      id, name: NAMES[id], state: connected(id) ? 'on' : p && !p.error ? 'pending' : 'off',
      account: rec?.name || null, expired: Boolean(rec?.expired), error: p?.error || null, warning: rec?.warning || null,
      ...(id === 'chatgpt' && rec?.access ? { plan: rec.plan, models: (rec.models || []).length } : {}),
      ...(PROVIDER[id] ? { provider: PROVIDER[id] } : {}),
      ...(id === 'github' ? { repositories: rec?.access && rec.client_id ? githubInstall() : null, registered: Boolean(app('github')) } : {}),
      ...(p && !p.error ? { url: p.url || null, code: p.code || null, input: Boolean(p.input), note: p.note || null } : {}),
      ...(APP_HELP[id] ? { app: { ready: Boolean(app(id)), ...APP_HELP[id] } } : {}),
      manage: LEAVE[id] || null,
    };
  });
}

function drop(id) { const p = pending[id]; delete pending[id]; p?.child?.kill(); }

export async function connectionAction(action, body = {}) {
  const id = String(body.id || '');
  if (!Object.hasOwn(NAMES, id) || id === 'claude') throw new HttpError(404, `Unknown connection '${id}'`);
  if (action === 'start') {
    drop(id);
    if (id === 'github' && !body.code) startGithub(body.fresh === true);
    else if (id !== 'github' && OAUTH[id]) startOauth(id);
    else startCli(id); // goes on in the background; the page asks for the state
  } else if (action === 'finish') {
    if (!pending[id]?.input) throw new HttpError(409, 'Start the sign-in first');
    need(body, 'code');
    await finishOauth(id, String(body.code).trim());
    delete pending[id];
  } else if (action === 'app') {
    if (!APP_HELP[id]) throw new HttpError(400, 'Not needed for this service');
    need(body, 'client_id');
    load().apps = { ...load().apps, [id]: { client_id: String(body.client_id).trim(), client_secret: String(body.client_secret || '').trim() || undefined } };
    save();
  } else if (action === 'disconnect') {
    const rec = account(id);
    drop(id);
    dropKey(id);
    delete load()[id];
    save();
    if (id === 'chatgpt' && rec?.refresh) await http(`${OPENAI}/api/accounts/oauth/revoke`, form({ token: rec.refresh, token_type_hint: 'refresh_token', client_id: rec.client_id })).catch(() => {});
    if (id === 'gdrive' && rec?.refresh) await http('https://oauth2.googleapis.com/revoke', form({ token: rec.refresh })).catch(() => {});
    if (id === 'huggingface' && rec?.access) await http('https://huggingface.co/oauth/revoke', form({ token: rec.refresh || rec.access, client_id: rec.client_id })).catch(() => {});
    if (id === 'vercel') { if (rec) await runCli('vercel', ['logout']).catch(() => {}); fs.rmSync(cliHome(id), { recursive: true, force: true }); }
  } else throw new HttpError(404, `Unknown action ${action}`);
  return connectionsView();
}

/** The page the service sends the browser back to. Only a sign-in started here has a matching state. */
export async function oauthCallback(query) {
  const state = query.get('state') || '';
  if (!state && query.get('setup_action')) return { ok: true, text: 'GitHub is connected. You can close this tab.' }; // back from the choice of repositories
  const id = Object.keys(pending).find((x) => pending[x].state && pending[x].state === state && !pending[x].input);
  if (!id) return { ok: false, text: 'This sign-in is no longer waiting. Start it again in Connections.' };
  const p = pending[id];
  try {
    if (query.get('error')) throw new Error(query.get('error_description') || query.get('error'));
    if (p.registering) return { redirect: await registerGithub(query.get('code') || '') };
    await finishOauth(id, query.get('code') || '', query.get('client_id'));
    if (pending[id] === p) delete pending[id];
    // An app of the user reaches only the repositories picked for it; the first time none are.
    if (id === 'github' && githubInstall() && (await call('github', `${GH}/user/installations?per_page=1`).catch(() => null))?.total_count === 0) return { redirect: githubInstall() };
    return { ok: true, text: `${NAMES[id]} is connected. You can close this tab.` };
  } catch (e) { p.error = e.message; p.state = null; return { ok: false, text: `${NAMES[id]}: ${e.message}` }; }
}

// ---------- ChatGPT as a model provider, on the user's own plan ----------

async function loadChatgptModels() {
  const { models = [] } = await call('chatgpt', `${OPENAI_API}/models`);
  put('chatgpt', { ...account('chatgpt'), warning: undefined, models_at: Date.now(), models: models.filter((m) => m.visibility === 'list').map((m) => ({ id: m.slug, name: m.display_name || m.slug, ctx: m.context_window || null })) });
}

/** Routing targets of the ChatGPT plan. byName: used only when asked for as chatgpt/<model>, never by "auto". */
export function chatgptTargets(cfg) {
  const rec = account('chatgpt');
  if (!rec?.access || !rec.plan) return [];
  if (!(Date.now() - (rec.models_at || 0) < 86400e3)) { rec.models_at = Date.now(); loadChatgptModels().catch(() => {}); }
  const provider = { slug: 'chatgpt', name: 'ChatGPT', base: OPENAI_API, usable: true, needs: [], anonymousKey: null, models: [] };
  const off = new Set(cfg.providers?.chatgpt?.disabled_models || []);
  provider.models = (rec.models || []).map((m) => ({ provider: 'chatgpt', id: m.id, name: m.name, key: `chatgpt/${m.id}`, kind: 'chat', vision: true, ctx: m.ctx, tools: true, maxOutput: null, reasoning: true, rpm: null, rpd: null, tpm: null, tpd: null, quality: qualityPrior(m.id, m.name), coding: codingPrior(m.id, m.name) }));
  return provider.models.filter((m) => !off.has(m.id)).map((model) => ({ id: `chatgpt/${model.id}#plan`, provider, model, key: { id: 'plan', value: '', anonymous: false }, accountId: null, proxy: proxyFor(cfg, 'chatgpt'), byName: true }));
}

const NS = 'aimonster';
/** Chat Completions body → Responses body in the form ChatGPT plans accept. */
export function toResponsesBody(body) {
  const input = [], system = [];
  for (const m of body.messages) {
    const parts = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content || [];
    const text = parts.filter((x) => x.type === 'text').map((x) => x.text).join('\n');
    if (m.role === 'system') system.push(text);
    else if (m.role === 'tool') input.push({ type: 'function_call_output', call_id: m.tool_call_id, output: text });
    else if (m.role === 'assistant') {
      if (text) input.push({ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] });
      for (const c of m.tool_calls || []) input.push({ type: 'function_call', call_id: c.id, namespace: NS, name: c.function.name, arguments: c.function.arguments });
    } else input.push({ type: 'message', role: 'user', content: parts.map((x) => (x.type === 'image_url' ? { type: 'input_image', image_url: x.image_url.url } : { type: 'input_text', text: x.text })) });
  }
  const tools = (body.tools || []).map((t) => ({ type: 'function', name: t.function.name, description: t.function.description, parameters: t.function.parameters }));
  const choice = body.tool_choice?.function ? { type: 'function', namespace: NS, name: body.tool_choice.function.name } : body.tool_choice;
  return { model: body.model, input, store: false, stream: true, ...(system.length ? { instructions: system.join('\n\n') } : {}), ...(tools.length ? { tools: [{ type: 'namespace', name: NS, description: 'Tools of the app the user is working in.', tools }], ...(choice ? { tool_choice: choice } : {}) } : {}) };
}

function planError(status, json, text) {
  const e = json?.error || json?.response?.error || json;
  const code = String(e?.code || '');
  const message = e?.message || (typeof json?.detail === 'string' ? json.detail : '') || text?.slice(0, 200) || `HTTP ${status}`;
  if (code.endsWith('usage_limit_exceeded')) return new UpstreamError('quota', 429, 'Your ChatGPT plan has reached its limit. See https://chatgpt.com/settings/usage');
  if (status === 429) return new UpstreamError('rate_limit', 429, message);
  if (status === 401 || code.endsWith('invalid_user')) return new UpstreamError('auth', 401, `${message}. Sign in to ChatGPT again in Connections.`);
  if (code.endsWith('user_not_eligible')) return new UpstreamError('auth', 403, 'This ChatGPT account cannot be used in other apps');
  if (status === 503 || status >= 500) return new UpstreamError('server', status, message);
  if (status === 404) return new UpstreamError('not_found', status, message);
  return new UpstreamError(/context/i.test(message) ? 'context' : 'bad_request', status || 400, message);
}

export async function callChatgpt(target, body, { signal, timeoutMs = 300000 } = {}) {
  let res;
  try {
    const token = await accessToken('chatgpt');
    const limit = AbortSignal.timeout(timeoutMs);
    res = await fetchVia(target.proxy, `${OPENAI_API}/responses`, { method: 'POST', signal: signal ? AbortSignal.any([signal, limit]) : limit, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'text/event-stream', 'user-agent': USER_AGENT }, body: JSON.stringify(toResponsesBody(body)) });
  } catch (e) {
    if (signal?.aborted) throw new UpstreamError('aborted', 499, 'client disconnected');
    throw new UpstreamError(e.status === 409 ? 'auth' : 'network', e.status || 0, e.message);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    throw planError(res.status, json, text);
  }
  return { events: responsesEvents(res), headers: res.headers };
}

async function* responsesEvents(res) {
  const dec = new TextDecoder();
  const calls = new Map();
  let buf = '', done = null, sawArgs = new Set();
  const handle = function* (j) {
    if (j.type === 'response.output_text.delta' && j.delta) yield { t: 'text', v: j.delta };
    else if (j.type === 'response.reasoning_summary_text.delta' && j.delta) yield { t: 'reasoning', v: j.delta };
    else if (j.type === 'response.output_item.added' && j.item?.type === 'function_call') { calls.set(j.item.id, calls.size); yield { t: 'tool_start', i: calls.get(j.item.id), id: j.item.call_id, name: j.item.name }; }
    else if (j.type === 'response.function_call_arguments.delta' && calls.has(j.item_id)) { sawArgs.add(j.item_id); yield { t: 'tool_args', i: calls.get(j.item_id), v: j.delta }; }
    else if (j.type === 'response.function_call_arguments.done' && calls.has(j.item_id) && !sawArgs.has(j.item_id)) yield { t: 'tool_args', i: calls.get(j.item_id), v: j.arguments };
    else if (j.type === 'response.failed' || j.type === 'error') throw planError(j.response?.error?.status || 500, j);
    else if (j.type === 'response.completed' || j.type === 'response.incomplete') {
      done = j.type === 'response.incomplete' ? 'length' : calls.size ? 'tool_calls' : 'stop';
      const u = j.response?.usage;
      if (u) yield { t: 'usage', in: u.input_tokens || 0, out: u.output_tokens || 0 };
    }
  };
  try {
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        let j;
        try { j = JSON.parse(line.slice(5)); } catch { continue; }
        yield* handle(j);
      }
    }
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    throw new UpstreamError('network', 0, `stream interrupted: ${e.message}`);
  }
  if (!done) throw new UpstreamError('network', 0, 'ChatGPT ended the answer early');
  yield { t: 'finish', reason: done };
}
