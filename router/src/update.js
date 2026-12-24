// Which way the router was installed, whether a newer release is on GitHub, and
// installing it: `aimonster upgrade`, or by itself while the router runs. The new
// files are used from the next start.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { VERSION, compareVersions } from './util.js';
import { PATHS } from './config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TARBALL = 'https://github.com/zmlsaggg/AIMonster/releases/latest/download/aimonster.tgz';

const RELEASE = 'https://api.github.com/repos/zmlsaggg/AIMonster/releases/latest';
export const NOTES = 'https://github.com/zmlsaggg/AIMonster/blob/main/CHANGELOG.md';

/** Our newest release (tag router-v1.9.0-8) as { version, sha256 }, or null when GitHub cannot be asked. */
export async function latestRelease() {
  try {
    const r = await fetch(RELEASE, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': `aimonster/${VERSION}` } });
    const j = await r.json();
    const version = String(j.tag_name || '').match(/^router-v(\d+\.\d+\.\d+)(?:-\d+)?$/)?.[1];
    const sha256 = String((j.assets || []).find((a) => a.name === 'aimonster.tgz')?.digest || '').match(/^sha256:([0-9a-f]{64})$/)?.[1] || null;
    return version ? { version, sha256 } : null;
  } catch { return null; }
}

let cached = null;
/** installer | docker | npx | npm | git | other */
export function installMethod(root = ROOT) {
  if (root === ROOT && cached) return cached;
  let m = 'other';
  try {
    const mark = fs.readFileSync(path.join(root, '.install-method'), 'utf8').trim();
    if (/^[a-z]{2,12}$/.test(mark)) m = mark;
  } catch {
    if (process.env.FREE_LLM_DOCKER || fs.existsSync('/.dockerenv')) m = 'docker';
    else if (/[\\/]_npx[\\/]/.test(root)) m = 'npx';
    else if (/[\\/]node_modules[\\/]/.test(root)) m = 'npm';
    else if (fs.existsSync(path.join(root, '.git'))) m = 'git';
  }
  if (root === ROOT) cached = m;
  return m;
}

/** How to get the newest version, for each way of installing. */
export function upgradeHint(method = installMethod()) {
  switch (method) {
    case 'installer': return 'aimonster upgrade';
    case 'docker': return 'pull or rebuild the image, then restart the container';
    case 'npx': return 'npx github:zmlsaggg/AIMonster   (npx fetches the newest version when its cache is cleared: npx clear-npx-cache)';
    case 'npm': return 'npm install -g github:zmlsaggg/AIMonster';
    case 'git': return 'git pull';
    default: return process.platform === 'win32' ? 'irm https://raw.githubusercontent.com/zmlsaggg/AIMonster/main/router/install/install.ps1 | iex' : 'curl -fsSL https://raw.githubusercontent.com/zmlsaggg/AIMonster/main/router/install/install.sh | sh';
  }
}

const found = { latest: null, installed: null, error: null };
let running = null;

/** What the dashboard and `aimonster status` show. installed: the new files are in place and wait for the next start. */
export function updateInfo() {
  const method = installMethod();
  const { latest, installed, error } = found;
  return {
    current: VERSION, latest, installed, error, method, notes_url: NOTES,
    available: Boolean(latest) && compareVersions(latest, installed || VERSION) > 0,
    installing: Boolean(running), can_install: method === 'installer',
    command: installed ? 'aimonster' : upgradeHint(method),
  };
}

/** Ask GitHub for a newer release and, when wanted and possible, install it. Only one run at a time. */
export async function checkForUpdate({ install = false, root = ROOT } = {}) {
  if (running) return running;
  const release = await latestRelease();
  if (release) found.latest = release.version;
  const wanted = release && compareVersions(release.version, found.installed || VERSION) > 0;
  if (!wanted || !install || installMethod(root) !== 'installer') return updateInfo();
  running ||= (async () => {
    const r = await upgradeInstall({ root, sha256: release.sha256 });
    if (r.ok) found.installed = r.version;
    found.error = r.ok ? null : r.error;
  })().finally(() => { running = null; });
  await running;
  return updateInfo();
}

/** systemd and launchd start the router again by themselves; anything they did not start needs a new process of its own. */
function supervised() {
  if (process.platform === 'darwin') return /^com\.(aimonster|free-llm)\.router$/.test(process.env.XPC_SERVICE_NAME || '');
  try { return /(aimonster|free-llm-router)\.service/.test(fs.readFileSync('/proc/self/cgroup', 'utf8')); } catch { return false; }
}
/** Leave, and let the installed files take over. The caller has closed the port. */
export function restartInstalled(cfg) {
  if (supervised()) process.exit(75); // not 0: systemd restarts only after a failure
  console.log(`  Starting version ${found.installed} in the background. Stop it with: aimonster stop`);
  const log = fs.openSync(path.join(PATHS.home, 'router.log'), 'a');
  spawn(process.execPath, [path.join(ROOT, 'router', 'bin', 'aimonster.js'), 'start', '--port', String(cfg.port), '--host', String(cfg.host)], { cwd: PATHS.home, detached: true, windowsHide: true, stdio: ['ignore', log, log], env: process.env }).unref();
  process.exit(0);
}

/** While the router runs: look for a new release at the start and every half hour. */
export function startUpdateChecks(cfg, say = () => {}) {
  if (process.env.FREE_LLM_NO_UPDATE_CHECK === '1') return;
  let told = null;
  const look = async () => {
    if (cfg.auto_update === false) return;
    const u = await checkForUpdate({ install: true });
    const news = u?.installed ? `  Version ${u.installed} is installed. It starts by itself when nobody uses AI Monster, or now: aimonster stop, then aimonster`
      : u?.available ? `  Version ${u.latest} is out (you have ${u.current}): ${u.command}` : null;
    if (news && news !== told) say(told = news);
  };
  look().catch(() => {});
  setInterval(() => look().catch(() => {}), 30 * 60000).unref();
}

/**
 * Replace the installed files with the newest release. Only for installs made by
 * install.sh / install.ps1 (the app lives in <home>/app); other installs are
 * upgraded with their own tool. Returns { ok, version?, error? }.
 */
export async function upgradeInstall({ url = process.env.FREE_LLM_TARBALL || TARBALL, root = ROOT, sha256 = null, log = () => {} } = {}) {
  if (installMethod(root) !== 'installer') return { ok: false, error: `this copy was not installed by the installer; upgrade it with: ${upgradeHint(installMethod(root))}` };
  const parent = path.dirname(root);
  const tmp = fs.mkdtempSync(path.join(parent, '.upgrade-'));
  const cleanup = () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } };
  try {
    log('Downloading the newest release…');
    const tgz = path.join(tmp, 'r.tgz');
    if (/^https?:/.test(url)) {
      const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error(`download failed (HTTP ${r.status})`);
      fs.writeFileSync(tgz, Buffer.from(await r.arrayBuffer()));
    } else {
      fs.copyFileSync(url.replace(/^file:\/\//, ''), tgz);
    }
    if (sha256 && !process.env.FREE_LLM_TARBALL && crypto.createHash('sha256').update(fs.readFileSync(tgz)).digest('hex') !== sha256) throw new Error('the download does not match the checksum on GitHub');
    const x = spawnSync('tar', ['-xzf', tgz, '-C', tmp], { encoding: 'utf8' });
    if (x.status !== 0) throw new Error(`could not unpack the download${x.stderr ? `: ${x.stderr.trim().split('\n')[0]}` : x.error ? `: ${x.error.message}` : ''}`);
    const fresh = path.join(tmp, 'package');
    const pkg = JSON.parse(fs.readFileSync(path.join(fresh, 'package.json'), 'utf8'));
    if (!['aimonster', 'free-llm'].includes(pkg.name) || !fs.existsSync(path.join(fresh, 'router', 'bin', 'aimonster.js'))) throw new Error('the download is not the router archive');
    fs.writeFileSync(path.join(fresh, '.install-method'), 'installer\n');
    // Swap: app → app.old, new → app. A rename is atomic enough that a crash leaves one of the two.
    const old = `${root}.old-${Date.now()}`;
    log(`Installing ${pkg.version}…`);
    fs.renameSync(root, old);
    try { fs.renameSync(fresh, root); } catch (e) { fs.renameSync(old, root); throw e; }
    try { fs.rmSync(old, { recursive: true, force: true }); } catch { /* a file still open on Windows: removed by the next upgrade */ }
    for (const f of fs.readdirSync(parent)) {
      if (new RegExp(`^${path.basename(root).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.old-\\d+$`).test(f) && path.join(parent, f) !== old) { try { fs.rmSync(path.join(parent, f), { recursive: true, force: true }); } catch { /* ignore */ } }
    }
    return { ok: true, version: pkg.version };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    cleanup();
  }
}
