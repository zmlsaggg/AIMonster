import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createPageNavigator } from '../../site/navigation.js';

const root = path.resolve('site');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const csvPromptRows = (text) => {
  const rows = []; let row = [], field = "", quoted = false;
  const source = String(text).replace(/^\uFEFF/, "");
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
};


test('playground home mark scales up and tab resume refreshes layout without replaying chat', () => {
  const html = read('index.html');
  const css = read('styles.css');
  const app = read('app.js');
  const fresh = read('fresh.js');
  assert.doesNotMatch(fresh, /visibilitychange/);
  assert.match(html, /id="welcomeState"/);
  assert.match(css, /#welcomeState img\s*\{[^}]*width:clamp\(76px,5\.5vw,92px\)/);
  assert.match(css, /#welcomeState img\s*\{[^}]*border-radius:24px/);
  assert.match(app, /function refreshVisibleLayout\(\)/);
  assert.match(app, /window\.addEventListener\("pageshow",event=>\{if\(event\.persisted\)resume\(\);\}\)/);
  assert.match(app, /document\.addEventListener\("visibilitychange",\(\)=>\{if\(!document\.hidden\)resume\(\);\}\)/);
  assert.doesNotMatch(app, /window\.addEventListener\("focus",resume\)/);
  assert.doesNotMatch(app, /lastResumePull/);
  assert.doesNotMatch(app, /page\.getBoundingClientRect/);
  assert.match(app, /const periodicPull=\(\)=>\{if\(!document\.hidden&&\(state\.page==="providers"\|\|state\.page==="settings"\)\)pull\(\);\};/);
  assert.doesNotMatch(app, /lastResumePull/);
  assert.match(app, /setInterval\(periodicPull,60000\)/);
});

test('workspace picker, provider rendering and resume path are optimized and syntax checked', () => {
  const html = read('index.html');
  const app = read('app.js');
  const providers = read('providers.js');
  const agent = read('agent.js');
  const swarm = read('swarm.js');
  const picker = read('workspace-picker.js');
  assert.match(html, /img-src[^"]+https:\/\/www\.google\.com/);
  assert.match(html, /workspace-picker\.js\?v=/);
  assert.match(html, /Что будем создавать\?/);
  assert.doesNotMatch(html, /Open a project folder so the Agent/);
  assert.match(html, /id="agentRemote"/);
  assert.match(html, /id="swarmRemote"/);
  assert.match(providers, /const rowCache = new Map\(\)/);
  assert.doesNotMatch(providers, /origin\+"\/favicon\.ico"/);
  assert.match(app, /if\(menu\.hidden\)return/);
  assert.doesNotMatch(app, /page\.getBoundingClientRect/);
  assert.match(agent, /remoteWorkspace\.apply/);
  assert.match(swarm, /remoteWorkspace\.apply/);
  assert.match(picker, /github_commit_files/);
  assert.match(picker, /drive_list_folder/);
  assert.match(picker, /yadisk_list/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'workspace-picker.js')]));
});

test('Windows and Android builds package the same AI Monster site', () => {
  const desktop = JSON.parse(fs.readFileSync(path.resolve('apps/desktop/src-tauri/tauri.conf.json'), 'utf8'));
  const mobile = JSON.parse(fs.readFileSync(path.resolve('apps/android/capacitor.config.json'), 'utf8'));
  const androidPackage = JSON.parse(fs.readFileSync(path.resolve('apps/android/package.json'), 'utf8'));
  const rust = fs.readFileSync(path.resolve('apps/desktop/src-tauri/src/main.rs'), 'utf8');
  const workflow = fs.readFileSync(path.resolve('.github/workflows/build-apps.yml'), 'utf8');
  assert.equal(desktop.productName, 'AI Monster');
  assert.equal(desktop.build.frontendDist, '../web');
  assert.ok(desktop.bundle.targets.includes('nsis'));
  assert.equal(desktop.bundle.windows.nsis.installMode, 'currentUser');
  assert.equal(mobile.appName, 'AI Monster');
  assert.equal(mobile.webDir, 'www');
  assert.match(androidPackage.dependencies['@capacitor/android'], /^\^9/);
  assert.match(androidPackage.devDependencies['@capacitor/assets'], /^\^4/);
  assert.match(workflow, /npx tauri build --bundles nsis/);
  assert.match(workflow, /assembleDebug/);
  assert.match(workflow, /maven-central\.storage-download\.googleapis\.com/);
  assert.match(workflow, /--init-script .*central-mirror\.init\.gradle/);
  assert.match(workflow, /app-debug\.apk/);
  assert.match(workflow, /aimonster-windows-x64/);
  assert.match(rust, /read_project_folder/);
  assert.match(rust, /write_project_changes/);
  assert.match(rust, /starts_with\(&root\)/);
  assert.match(rust, /MAX_TOTAL_BYTES/);
  assert.doesNotThrow(() => JSON.parse(fs.readFileSync(path.resolve('apps/desktop/src-tauri/capabilities/default.json'), 'utf8')));
});

test('Pages app has every section and only bundled assets', () => {
  const html = read('index.html');
  for (const section of ['overview','providers','connect','playground','chats','models','activity','agent','swarm','settings','projects','library']) {
    assert.match(html, new RegExp('id="page-' + section + '"'));
    assert.match(html, new RegExp('data-p="' + section + '"'));
  }
  assert.match(html, /class="app"/);
  assert.match(html, /class="hero/);
  assert.match(html, /class="[^"]*\bkpi\b/);
  assert.match(html, /class="[^"]*\bchatwrap\b/);
  const css = read('styles.css');
  for (const [, file] of css.matchAll(/url\((assets\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(root, file)), file);
  assert.ok(html.includes('assets/monster-mark.png'));
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /frame-ancestors/);
  assert.match(html, /id="page-swarm"/);
  assert.match(html, /data-p="swarm"/);
  assert.match(html, /swarm\.js\?v=/);
  assert.match(html, /<script defer src="navigation-runtime\.js\?v=[^"]+"><\/script>/);
  assert.match(html, /<script defer src="app\.js\?v=[^"]+"><\/script>/);
  assert.doesNotMatch(read('app.js'), /from ["']\.\/navigation\.js["']/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'app.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'features.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'i18n.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'providers.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'agent.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'swarm.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.resolve('router/src/server.js')]));
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.resolve('router/src/config.js')]));
  assert.doesNotThrow(() => JSON.parse(read('manifest.webmanifest')));
});

test('browser app does not contain baked-in provider credentials', () => {
  const app = read('app.js');
  assert.match(app, /sessionStorage/);
  assert.match(app, /localStorage/);
  assert.match(app, /Authorization/);
  assert.match(app, /HTTPS/);
  assert.doesNotMatch(app, /sk-[A-Za-z0-9]{20,}/);
});

const loadAgent = () => {
  const context = { window: {}, document: { getElementById: () => null }, TextEncoder, TextDecoder, Blob, DataView, Uint8Array, Uint32Array, setTimeout, clearTimeout };
  runInNewContext(read('agent.js'), context);
  return context.window.MonsterAgent;
};
const loadSwarm = () => {
  const context = { window: {}, document: { getElementById: () => null }, TextEncoder, TextDecoder, Blob, DataView, Uint8Array, Uint32Array, setTimeout, clearTimeout };
  runInNewContext(read('agent.js'), context);
  runInNewContext(read('swarm.js'), context);
  return context.window.MonsterSwarmCore;
};
const project = (files) => new Map(Object.entries(files).map(([path, text]) => [path, async () => text]));

test('agent page is the released version and says what it cannot do', () => {
  const html = read('index.html');
  assert.match(html, /<script defer src="agent\.js\?v=[^"]+"><\/script>/);
  assert.doesNotMatch(html, /Preview<\/span>|roadmap/i);
  assert.match(html, /cannot run commands or tests/);
  for (const [, id] of read('agent.js').matchAll(/\$\("([^"]+)"\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('agent runs tools in a loop and only stages its edits', async () => {
  const agent = loadAgent();
  const workspace = new agent.Workspace(project({ 'src/a.js': 'let a = 1;\r\nlet b = 2;\r\n', 'README.md': 'Hi\n' }));
  const steps = [
    [['read_file', { path: 'src/a.js' }]],
    [['edit_file', { path: 'src/a.js', old_text: 'let b = 2;\n', new_text: 'let b = 3;\n' }], ['write_file', { path: 'new.txt', content: 'x' }]],
  ];
  const seen = [];
  const call = async (body) => {
    seen.push(structuredClone(body.messages));
    const calls = steps.shift();
    return { choices: [{ message: calls ? { content: null, tool_calls: calls.map(([name, args], i) => ({ id: 'c' + i, function: { name, arguments: JSON.stringify(args) } })) } : { content: 'Done' } }] };
  };
  const messages = [{ role: 'user', content: 'change b' }];
  assert.equal((await agent.run({ workspace, messages, call })).done, true);
  assert.equal(seen.length, 3);
  assert.equal(seen[1].at(-1).content, 'let a = 1;\nlet b = 2;\n');
  assert.deepEqual([...workspace.changes.keys()].sort(), ['new.txt', 'src/a.js']);
  assert.equal(workspace.output('src/a.js'), 'let a = 1;\r\nlet b = 3;\r\n');
  assert.equal(await workspace.files.get('src/a.js')(), 'let a = 1;\r\nlet b = 2;\r\n');
  assert.equal(messages.at(-1).content, 'Done');
});

test('agent retries transient model failures and honours abort-aware backoff', async () => {
  const agent = loadAgent();
  const workspace = new agent.Workspace(project({ 'README.md': 'hello' }));
  const messages = [{ role: 'user', content: 'Explain this project.' }];
  let attempts = 0;
  const result = await agent.run({
    workspace, messages,
    call: async () => {
      attempts++;
      if (attempts === 1) throw new Error('fetch failed');
      return { choices: [{ message: { content: 'The project is small.' } }] };
    },
  });
  assert.equal(result.done, true);
  assert.equal(attempts, 2);
  assert.equal(messages.at(-1).content, 'The project is small.');
});

test('standalone Swarm has isolated workspaces, safe tools and read-only reviewer permissions', async () => {
  const swarm = loadSwarm();
  const base = new swarm.Workspace(project({ 'README.md': 'original' }));
  const autoConfig = { preset: 'multi', activeModels: [{ id: 'alpha/m1' }, { id: 'beta/m2' }], models: [
    { id: 'alpha/m1' }, { id: 'beta/m2' }, { id: 'gamma/m3' },
  ] };
  assert.deepEqual(JSON.parse(JSON.stringify(swarm.routesFor(autoConfig, 'auto'))), [{ provider: 'Automatic failover', model: 'auto' }]);
  assert.match(swarm.routeSummary(autoConfig, 'auto'), /2 enabled provider/);
  assert.match(swarm.routeSummary({ preset: 'multi', activeModels: [] }, 'auto'), /no provider is enabled/i);

  const branchA = swarm.cloneWorkspace(base), branchB = swarm.cloneWorkspace(base);
  await branchA.write('a.txt', 'worker A');
  await branchB.write('b.txt', 'worker B');
  const merged = swarm.mergeBranches(base, [
    { task: { title: 'A' }, workspace: branchA },
    { task: { title: 'B' }, workspace: branchB },
  ]);
  assert.deepEqual([...merged.workspace.changes.keys()].sort(), ['a.txt', 'b.txt']);
  assert.equal(merged.conflicts.length, 0);
  for (const path of ['../escape.txt', '.env', '.git/config', 'node_modules/pkg/index.js']) {
    assert.throws(() => swarm.guard(swarm.cleanPath(path)));
  }
  const messages = [{ role: 'user', content: 'Review the project.' }];
  let calls = 0;
  const result = await swarm.runAgent({
    workspace: base, model: 'test/model', task: 'Review this code', role: 'Read-only reviewer',
    tools: swarm.READ_ONLY_TOOLS,
    call: async () => {
      calls++;
      if (calls === 1) return { choices: [{ message: { content: null, tool_calls: [{
        id: 'write-attempt', type: 'function',
        function: { name: 'write_file', arguments: JSON.stringify({ path: 'README.md', content: 'changed' }) },
      }] } }] };
      return { choices: [{ message: { content: 'Review complete.' } }] };
    },
  });
  assert.equal(result.done, true);
  assert.equal(base.changes.size, 0);
  assert.match(result.messages.find((item) => item.role === 'tool').content, /does not have permission/);
  assert.match(read('swarm.js'), /Promise\.allSettled/);
  assert.match(read('swarm.js'), /routePool\.complete/);
  assert.match(read('swarm.js'), /maxTries, onFallback/);
  const routeEvents = [];
  await swarm.runAgent({
    workspace: base, model: 'auto', task: 'Check failover reporting', role: 'Worker',
    call: async (_body, _signal, onFallback) => {
      onFallback({ from: 'provider-a/model', to: 'provider-b/model', error: 'timed out' });
      return { choices: [{ message: { content: 'Fallback reported.' } }] };
    },
    onEvent: (event) => routeEvents.push(event),
  });
  assert.ok(routeEvents.some((event) => event.type === 'route-fallback' && event.to === 'provider-b/model'));

  assert.match(read('swarm.js'), /swarmApplyHint/);
  assert.match(read('swarm.js'), /empty workspace\. Swarm can create new files here/);
  assert.match(read('swarm.js'), /config\.preset === "multi" \? \(config\.activeModels \|\| \[\]\) : \(config\.models \|\| \[\]\)/);
  assert.match(read('app.js'), /activeModels:source\(\)==="multi"\?providers\.models\(\):\[\]/);
  assert.match(read('app.js'), /providers\.request\(body,signal,options\)/);
  assert.doesNotMatch(read('agent.js'), /runSwarm|agentSwarmEnabled/);
});

test('bundled prompt catalog is progressively loaded and every extra source is redistributable', () => {
  const html = read('index.html');
  const app = read('app.js');
  const features = read('features.js');
  const prompts = JSON.parse(read('data/prompts.json'));
  assert.equal(prompts.schema, 2);
  assert.equal(prompts.count, 10400);
  assert.equal(prompts.sources.length, 3);
  assert.deepEqual(prompts.sources.map(source => source.license), ['CC0-1.0', 'CC-BY-4.0', 'CC0-1.0']);
  assert.deepEqual(prompts.sources.map(source => source.count), [3258, 6913, 229]);
  assert.equal(prompts.sources.reduce((total, source) => total + source.files.length, 0), 10);
  const communityCsvParts = Array.from({ length: 6 }, (_, index) =>
    read('data/prompts-chat-2026-12-24-' + String(index + 1).padStart(2, '0') + '.csv'));
  assert.ok(communityCsvParts.every(part => part.startsWith('act,prompt,for_devs,type,contributor')));
  const communityUsable = communityCsvParts.flatMap(csvPromptRows).filter(row => String(row.prompt || '').trim().length > 30).length;
  assert.equal(communityUsable, prompts.sources.find(source => source.id === 'prompts-chat').count, 'manifest count must match the bundled CSV rows');
  assert.ok(communityCsvParts.reduce((total, part) => total + part.length, 0) > 12000000);
  const promptTensorParts = Array.from({ length: 3 }, (_, index) =>
    read('data/prompttensor-v1.0.1-' + String(index + 1).padStart(2, '0') + '.jsonl'));
  const promptTensorRows = promptTensorParts.flatMap(part => part.trim().split(/\r?\n/));
  assert.equal(promptTensorRows.length, 6913);
  assert.equal(promptTensorRows.filter(line => JSON.parse(line).license === 'CC-BY-4.0').length, 6906);
  assert.equal(promptTensorRows.filter(line => JSON.parse(line).license === 'CC0-1.0').length, 7);
  assert.ok(promptTensorRows.every(line => ['CC-BY-4.0', 'CC0-1.0'].includes(JSON.parse(line).license)));
  const extra = JSON.parse(read('data/awesome-prompt-library-2026-12-26.json'));
  assert.equal(extra.length, 229);
  assert.ok(extra.every(row => typeof row.prompt === 'string' && row.prompt.trim().length > 30));
  const extraSource = prompts.sources.find(source => source.id === 'awesome-prompt-library');
  assert.equal(extraSource.license, 'CC0-1.0');
  assert.equal(extraSource.count, extra.length);
  assert.match(extraSource.repository, /github\.com\/moustafarhat\/awesome-prompt-library/);
  assert.match(html, /Awesome Prompt Library · CC0 1\.0/);
  assert.match(html, /id="publicPromptSource"/);
  assert.match(html, /id="publicPromptList"/);
  assert.match(html, /id="publicPromptSearch"/);
  assert.match(html, /id="chatPromptSearchPanel"/);
  assert.match(html, /id="chatPromptSearchToggle"/);
  assert.match(html, /id="promptActionsMenu"/);
  assert.match(features, /for \(const source of manifest\.sources\)/);
  assert.doesNotMatch(features, /Promise\.all\(manifest\.sources/);
  assert.match(features, /publicPrompts\.push\(\.\.\.rows\)/);
  assert.match(features, /requestAnimationFrame\(\(\) => resolve\(\)\)/);
  assert.match(features, /searchPublicPrompts/);
  assert.match(app, /renderQuickPromptSearch/);
  assert.match(app, /aimonster:prompts-updated/);
  assert.equal((app.match(/const promptMenu = \$\("promptActionsMenu"\)/g) || []).length, 1);
  assert.doesNotMatch(app, /randomPromptCache|randomPromptRequest/);
  assert.doesNotMatch(app, /raw\.githubusercontent\.com\/f\/prompts\.chat/);
});

test('router exposes provider and model provenance headers to browser clients', () => {
  const server = fs.readFileSync(path.resolve('router/src/server.js'), 'utf8');
  assert.match(server, /access-control-expose-headers/);
  assert.match(server, /x-aimonster-provider, x-aimonster-model/);
  const adapter = fs.readFileSync(path.resolve('router/src/adapters/openai.js'), 'utf8');
  assert.match(adapter, /routerHeaders\(r\.meta\)/);
});

test('agent stays inside the project and away from secrets', async () => {
  const agent = loadAgent();
  const workspace = new agent.Workspace(project({ '.env': 'KEY=hidden-value', '.env.example': 'KEY=', 'a.txt': 'one\none\n' }));
  for (const path of ['../x', 'a/../../x', '.env', '.git/config', 'deploy/id_rsa', 'cert.pem', 'C:\\x', '']) {
    await assert.rejects(agent.runTool(workspace, 'read_file', { path }), undefined, path);
    await assert.rejects(agent.runTool(workspace, 'write_file', { path, content: 'x' }), undefined, path);
  }
  assert.equal(await agent.runTool(workspace, 'search', { query: 'hidden-value' }), 'No matches.');
  assert.equal(await agent.runTool(workspace, 'read_file', { path: '.env.example' }), 'KEY=');
  await assert.rejects(agent.runTool(workspace, 'edit_file', { path: 'a.txt', old_text: 'one', new_text: 'two' }), /2 times/);
  assert.equal(workspace.changes.size, 0);
});

test('agent diff shows only changed lines and their context', () => {
  const { diffLines } = loadAgent();
  const lines = Array.from({ length: 20 }, (_, i) => 'line ' + i);
  const after = [...lines]; after[10] = 'changed';
  const rows = Array.from(diffLines(lines.join('\n'), after.join('\n')), (r) => [...r]).map(([sign, text]) => sign + text);
  assert.deepEqual(rows, ['@…', ' line 7', ' line 8', ' line 9', '-line 10', '+changed', ' line 11', ' line 12', ' line 13', '@…']);
  assert.equal(diffLines(null, 'a\nb').map((r) => r[0]).join(''), '++');
});

test('build id is the same everywhere, so returning visitors get the new version', () => {
  const html = read('index.html'), { build } = JSON.parse(read('version.json'));
  assert.ok(html.includes(`<meta name="build" content="${build}">`));
  const versions = [...html.matchAll(/\?v=([^"]+)"/g)].map((m) => m[1]);
  assert.ok(versions.length >= 6);
  assert.ok(versions.every((v) => v === build));
});

test('the website lists the same providers as the bundled router catalogs', () => {
  const slugs = (file) => JSON.parse(fs.readFileSync(file, 'utf8')).providers.map((p) => p.slug);
  const site = JSON.parse(read('data/providers.json'));
  const listed = new Set(site.providers.map((p) => p.slug));
  for (const slug of slugs('router/catalog.local.json')) assert.ok(listed.has(slug), slug);
  assert.equal(listed.size, site.providers.length);
  assert.equal(site.provider_count, site.providers.length);
  assert.equal(site.model_count, site.providers.reduce((n, p) => n + p.models.length, 0));
});

test('navigation handles delegated links, page buttons, deep links and browser history', () => {
  const classList = (initial = []) => {
    const values = new Set(initial);
    return {
      toggle(name, force) {
        const enabled = force === undefined ? !values.has(name) : Boolean(force);
        if (enabled) values.add(name); else values.delete(name);
        return enabled;
      },
      remove(name) { values.delete(name); },
      contains(name) { return values.has(name); },
    };
  };
  const pageNames = ['overview', 'providers', 'connect', 'playground', 'models', 'activity', 'agent', 'router', 'settings'];
  const pages = pageNames.map(name => ({ id: 'page-' + name, classList: classList(name === 'overview' ? ['page', 'active'] : ['page']) }));
  const links = pageNames.map(name => ({
    dataset: { p: name },
    classList: classList(name === 'overview' ? ['on'] : []),
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this.attributes[k]; },
  }));
  const sidebar = { classList: classList(['open']) };
  const clickHandlers = new Set();
  const windowHandlers = new Map();
  const historyCalls = [];
  const win = {
    location: { hash: '#overview' },
    history: { pushState(state, title, url) { historyCalls.push(url); win.location.hash = url; } },
    addEventListener(name, fn) { windowHandlers.set(name, fn); },
    removeEventListener(name, fn) { windowHandlers.delete(name); },
  };
  const doc = {
    getElementById(id) { return id === 'sidebar' ? sidebar : pages.find(p => p.id === id) || null; },
    querySelectorAll(selector) { return selector === '.page' ? pages : selector === 'nav a[data-p]' ? links : []; },
    addEventListener(name, fn) { if (name === 'click') clickHandlers.add(fn); },
    removeEventListener(name, fn) { if (name === 'click') clickHandlers.delete(fn); },
  };
  const changed = [];
  const router = createPageNavigator({ document: doc, window: win, onNavigate: page => changed.push(page) });
  router.syncFromLocation();

  let prevented = false;
  const modelsLink = { dataset: { p: 'models' }, closest() { return this; } };
  for (const handler of clickHandlers) handler({ target: modelsLink, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(pages.find(p => p.id === 'page-models').classList.contains('active'), true);
  assert.equal(pages.find(p => p.id === 'page-overview').classList.contains('active'), false);
  assert.equal(links.find(x => x.dataset.p === 'models').attributes['aria-current'], 'page');
  assert.equal(sidebar.classList.contains('open'), false);
  assert.deepEqual(historyCalls, ['#models']);

  win.location.hash = '#settings';
  windowHandlers.get('popstate')();
  assert.equal(pages.find(p => p.id === 'page-settings').classList.contains('active'), true);
  assert.deepEqual(changed, ['overview', 'models', 'settings']);

  router.dispose();
  assert.equal(clickHandlers.size, 0);
  assert.equal(windowHandlers.size, 0);
});


test('all app pages are unique sibling sections inside main', () => {
  const html = read('index.html');
  const mainStart = html.indexOf('<main id="main">');
  const mainEnd = html.indexOf('</main>', mainStart);
  assert.ok(mainStart >= 0 && mainEnd > mainStart, 'main container must be present');
  const main = html.slice(mainStart, mainEnd);
  const pages = [...main.matchAll(/<section class="page(?: active)?" id="page-([^"]+)">/g)];
  const ids = pages.map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'page ids must be unique');
  assert.deepEqual(ids, ['overview','providers','connections','connect','playground','chats','models','activity','swarm','projects','library','router','settings']);
  assert.equal((main.match(/class="page active"/g) || []).length, 1, 'exactly one page is initially active');
  for (let index = 0; index < pages.length; index++) {
    const page = pages[index];
    const nextPage = pages[index + 1]?.index ?? -1;
    const closePage = main.indexOf('</section>', page.index);
    assert.ok(closePage > page.index, page[1] + ' must close');
    assert.ok(nextPage < 0 || closePage < nextPage, page[1] + ' must not contain another app page');
    assert.ok(main.slice(page.index, closePage).length < 20000, page[1] + ' must not swallow following sections');
  }
  const playground = main.slice(pages[4].index, pages[5].index);
  assert.match(playground, /<div class="agent-inline-view" id="page-agent" hidden>/);
  assert.doesNotMatch(playground, /Use the built-in CLI setup with an OpenAI-compatible endpoint/);
});

test('application delegates navigation to the independent runtime', () => {
  const app = read('app.js');
  const runtime = read('navigation-runtime.js');
  assert.ok(app.includes('window.FreeMonsterNavigation?.navigate'));
  assert.ok(app.includes('free-monster:navigate'));
  assert.ok(runtime.includes('document.addEventListener("click"'));
  assert.ok(runtime.includes('window.history.pushState'));
  assert.ok(!app.includes('link.addEventListener("click"'));
});

test('page navigation has an independent classic-script runtime before the application bundle', () => {
  const html = read('index.html');
  const runtime = read('navigation-runtime.js');
  assert.ok(html.indexOf('navigation-runtime.js') < html.indexOf('app.js'));
  assert.match(runtime, /document\.addEventListener\("click"/);
  assert.match(runtime, /\.closest\?\.\("a\[data-p\], \[data-goto\]"\)/);
  assert.match(runtime, /window\.addEventListener\("popstate"/);
  assert.match(runtime, /window\.addEventListener\("hashchange"/);
  assert.match(runtime, /classList\.toggle\("active"/);
  assert.match(runtime, /free-monster:navigate/);
});

test('provider directory is bundled and served from the Pages site', () => {
  const html = read('index.html');
  const app = read('app.js');
  const data = JSON.parse(read('data/providers.json'));
  assert.match(html, /id="providerCatalogList"/);
  assert.match(html, /id="providerCatalogSearch"/);
  assert.match(app, /fetch\("data\/providers\.json/);
  assert.equal(data.providers.length, data.provider_count);
  assert.equal(data.providers.reduce((n,p)=>n+(p.models||[]).length,0), data.model_count);
  assert.doesNotMatch(html, /href="https:\/\/free-llm\.com"/);
});

test('Models page can persist custom Router model chains from the browser', () => {
  const html = read('index.html');
  const app = read('app.js');
  assert.match(html, /id="customChainForm"/);
  assert.match(html, /id="customChainName"/);
  assert.match(html, /id="customChainModels"/);
  assert.match(html, /chain:my-coding-model/);
  assert.match(app, /routerAdmin\("chains"\)/);
  assert.match(app, /routerAdmin\("chains","POST"/);
  assert.match(app, /routerAdmin\("chains","DELETE"/);
  assert.ok(app.includes('"chain:"+chain.name'));
  assert.match(app, /state\.customChains\.forEach/);
});

test('icons and element ids used by the app exist in the page', () => {
  const html = read('index.html');
  const app = read('app.js');
  for (const [, id] of html.matchAll(/href="#(i-[a-z]+)"/g)) assert.ok(html.includes(`<symbol id="${id}"`), id);
  for (const [, name] of app.matchAll(/icon(?:Button)?\("([a-z]+)"/g)) assert.ok(html.includes(`<symbol id="i-${name}"`), name);
  for (const [, id] of app.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('Markdown answers are parsed to safe nodes', () => {
  const sandbox = {};
  runInNewContext(read('markdown.js'), sandbox);
  const parse = (text) => JSON.parse(JSON.stringify(sandbox.MonsterMarkdown.parse(text)));
  assert.deepEqual(parse('# Hi **you**'), [['h1', {}, 'Hi ', ['strong', {}, 'you']]]);
  assert.deepEqual(parse('```js\na < b\n```'), [['pre', { lang: 'js' }, 'a < b']]);
  assert.deepEqual(parse('```js\nstill streaming'), [['pre', { lang: 'js' }, 'still streaming']]);
  assert.deepEqual(parse('- a\n  - b\n- c'), [['ul', {}, ['li', {}, 'a', ['ul', {}, ['li', {}, 'b']]], ['li', {}, 'c']]]);
  assert.deepEqual(parse('| a | b |\n|---|---|\n| 1 | 2 |')[0][3], ['tbody', {}, ['tr', {}, ['td', {}, '1'], ['td', {}, '2']]]);
  assert.deepEqual(parse('[x](javascript:alert(1))').flat().filter(Array.isArray), []);
  assert.deepEqual(parse('snake_case_name and 2 * 3 * 4'), [['p', {}, 'snake_case_name and 2 * 3 * 4']]);
  assert.deepEqual(parse('<img src=x onerror=alert(1)>'), [['p', {}, '<img src=x onerror=alert(1)>']]);
});


test('standalone navigation runtime switches Chat and Agent inside the same Playground page', () => {
  const makeClassList = (initial = []) => {
    const values = new Set(initial);
    return {
      toggle(name, force) {
        const enabled = force === undefined ? !values.has(name) : Boolean(force);
        if (enabled) values.add(name); else values.delete(name);
        return enabled;
      },
      remove(name) { values.delete(name); },
      contains(name) { return values.has(name); },
    };
  };
  const names = ['overview', 'providers', 'connect', 'playground', 'models', 'activity', 'swarm', 'router', 'settings'];
  const pages = names.map(name => ({
    id: 'page-' + name, dataset: {},
    classList: makeClassList(name === 'overview' ? ['page', 'active'] : ['page']),
    attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
  }));
  const agentView = { id: 'page-agent', hidden: true };
  const links = [...names, 'agent'].map(name => ({
    dataset: { p: name },
    classList: makeClassList(name === 'overview' ? ['on'] : []),
    attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; },
  }));
  const modeButtons = ['chat', 'agent'].map(mode => ({
    dataset: { playgroundMode: mode }, classList: makeClassList(mode === 'chat' ? ['on'] : []),
    attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
  }));
  const sidebar = { classList: makeClassList(['open']) };
  const docHandlers = new Map(), windowHandlers = new Map(), historyCalls = [], replaceCalls = [], pageEvents = [];
  const win = {
    location: { hash: '#overview' },
    history: {
      pushState(_state, _title, url) { historyCalls.push(url); win.location.hash = url; },
      replaceState(_state, _title, url) { replaceCalls.push(url); win.location.hash = url; }
    },
    addEventListener(name, fn) { windowHandlers.set(name, fn); },
    dispatchEvent(event) { pageEvents.push(event.detail); },
  };
  const doc = {
    getElementById(id) { return id === 'sidebar' ? sidebar : id === 'page-agent' ? agentView : pages.find(p => p.id === id) || null; },
    querySelectorAll(selector) {
      if (selector === '.page') return pages;
      if (selector === 'nav a[data-p]') return links;
      if (selector === '[data-playground-mode]') return modeButtons;
      return [];
    },
    addEventListener(name, fn) { docHandlers.set(name, fn); },
  };
  class FakeCustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } }
  runInNewContext(read('navigation-runtime.js'), { document: doc, window: win, CustomEvent: FakeCustomEvent });

  assert.equal(pages.find(p => p.id === 'page-overview').classList.contains('active'), true);
  let prevented = false;
  const modelsLink = links.find(link => link.dataset.p === 'models');
  docHandlers.get('click')({
    target: { closest(selector) { return selector === '[data-playground-mode]' ? null : modelsLink; } },
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);
  assert.equal(pages.find(p => p.id === 'page-models').classList.contains('active'), true);
  assert.deepEqual(historyCalls, ['#models']);

  const agentLink = links.find(link => link.dataset.p === 'agent');
  docHandlers.get('click')({ target: { closest(selector) { return selector === '[data-playground-mode]' ? null : agentLink; } }, preventDefault() {} });
  assert.equal(pages.find(p => p.id === 'page-playground').classList.contains('active'), true);
  assert.equal(pages.find(p => p.id === 'page-agent'), undefined, 'Agent is an inline view, not a second page');
  assert.equal(agentView.hidden, false);
  assert.equal(pages.find(p => p.id === 'page-playground').dataset.mode, 'agent');
  assert.equal(links.find(link => link.dataset.p === 'agent').attrs['aria-current'], 'page');
  assert.equal(historyCalls.at(-1), '#agent');
  assert.equal(pageEvents.at(-1).page, 'playground');
  assert.equal(pageEvents.at(-1).mode, 'agent');

  const chatButton = modeButtons.find(button => button.dataset.playgroundMode === 'chat');
  docHandlers.get('click')({ target: { closest(selector) { return selector === '[data-playground-mode]' ? chatButton : null; } }, preventDefault() {} });
  assert.equal(pages.find(p => p.id === 'page-playground').dataset.mode, 'chat');
  assert.equal(agentView.hidden, true);
  assert.equal(modeButtons.find(button => button.dataset.playgroundMode === 'chat').attrs['aria-pressed'], 'true');
  assert.equal(modeButtons.find(button => button.dataset.playgroundMode === 'agent').attrs['aria-pressed'], 'false');
  assert.equal(replaceCalls.at(-1), '#playground');
  assert.equal(historyCalls.length, 2, 'mode switching does not push a navigation entry');

  win.location.hash = '#activity';
  windowHandlers.get('popstate')();
  assert.equal(pages.find(p => p.id === 'page-activity').classList.contains('active'), true);
});

test('the Router dashboard uses the same stylesheet and assets as the site', () => {
  for (const file of ['styles.css', 'markdown.js', 'assets/monster-mark.png', 'assets/icon.png', ...fs.readdirSync(path.join(root, 'assets/fonts')).map((f) => 'assets/fonts/' + f)]) {
    assert.ok(fs.readFileSync(path.join(root, file)).equals(fs.readFileSync(path.resolve('router/public/ui', file))), file + ' differs: run npm run sync-ui');
  }
});

function loadProviders(fetchMock, saved = {}) {
  const win = {}; vm.runInNewContext(read('providers.js'), { window: win, AbortController, setTimeout, clearTimeout, Map, Set, TypeError });
  const storage = (data) => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; } });
  const local = saved, session = {};
  const providers = win.MonsterProviders.createProviders({ fetch: fetchMock, local: storage(local), session: storage(session) });
  const make = (slug, extra) => ({ slug, name: slug.toUpperCase(), openai_base_url: `https://${slug}.test/v1`, models: [{ id: 'm1' }, { id: 'm2' }], ...extra });
  providers.setCatalog([make('a'), make('b'), make('free', { anonymous_key: '' }), make('account', { needs: ['account_id'] }), make('template', { openai_base_url: 'https://x.test/{id}/v1' })]);
  return { providers, local, session };
}

test('browser providers: several at once, each key only to its own provider, next one when one fails', async () => {
  const calls = [];
  const { providers } = loadProviders(async (url, init) => {
    calls.push([url, init.headers.Authorization, JSON.parse(init.body).model]);
    return url.startsWith('https://a.') ? new Response('{"error":{"message":"busy"}}', { status: 429 }) : new Response('{}');
  });
  providers.setRemember(false);
  assert.deepEqual(Array.from(providers.all, (p) => p.slug).sort(), ['a', 'b', 'free']);
  await assert.rejects(providers.request({ model: 'auto' }), /Turn on a provider/);
  providers.setKey('a', 'key-a'); providers.setKey('b', 'key-b'); providers.toggle('free', true);
  assert.equal(providers.models().length, 6);
  assert.equal((await providers.request({ model: 'auto' })).served, 'b/m1');
  assert.deepEqual(calls, [['https://a.test/v1/chat/completions', 'Bearer key-a', 'm1'], ['https://b.test/v1/chat/completions', 'Bearer key-b', 'm1']]);
  const fallbackCalls = [], fallbacks = [];
  const fallbackState = loadProviders(async (url, init) => {
    fallbackCalls.push([url, init.headers.Authorization, JSON.parse(init.body).model]);
    if (url.startsWith('https://a.')) throw new Error('no answer in 12 seconds');
    return new Response('{}');
  });
  fallbackState.providers.setKey('a', 'key-a');
  fallbackState.providers.setKey('b', 'key-b');
  assert.equal((await fallbackState.providers.request({ model: 'auto' }, undefined, {
    timeoutMs: 12000, maxTries: 4, onFallback: (event) => fallbacks.push(event),
  })).served, 'b/m1');
  assert.deepEqual(JSON.parse(JSON.stringify(fallbacks)), [{ from: 'a/m1', to: 'b/m1', error: 'no answer in 12 seconds' }]);
  assert.deepEqual(fallbackCalls, [['https://a.test/v1/chat/completions', 'Bearer key-a', 'm1'], ['https://b.test/v1/chat/completions', 'Bearer key-b', 'm1']]);
  calls.length = 0; await providers.request({ model: 'auto' });
  assert.equal(calls[0][1], 'Bearer key-b', 'a busy provider rests');
  calls.length = 0; await assert.rejects(providers.request({ model: 'a/m2' }), /cooling down/i);
  assert.equal(calls.length, 0, 'HTTP 429 cools down the provider key, including sibling models');
  providers.toggle('b', false);
  await assert.rejects(providers.request({ model: 'b/m1' }), /off/);
});


test('Agent can skip an explicitly selected model on HTTP 429 and continue with another provider', async () => {
  const calls = [], fallbacks = [];
  const { providers } = loadProviders(async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push([url, model]);
    if (url.startsWith('https://a.')) return new Response('{"error":{"message":"Rate limit exceeded"}}', { status: 429 });
    return new Response('{"choices":[{"message":{"content":"ok"}}]}');
  });
  providers.setKey('a', 'key-a');
  providers.setKey('b', 'key-b');
  const result = await providers.request({ model: 'a/m1' }, undefined, {
    allowFallback: true,
    onFallback: event => fallbacks.push(event),
  });
  assert.equal(result.served, 'b/m1');
  assert.deepEqual(calls, [
    ['https://a.test/v1/chat/completions', 'm1'],
    ['https://b.test/v1/chat/completions', 'm1'],
  ]);
  assert.equal(fallbacks.length, 1);
  assert.equal(fallbacks[0].from, 'a/m1');
  assert.equal(fallbacks[0].to, 'b/m1');

  const pinned = loadProviders(async (url, init) => {
    calls.push([url, JSON.parse(init.body).model]);
    return new Response('{"error":{"message":"Rate limit exceeded"}}', { status: 429 });
  });
  pinned.providers.setKey('a', 'key-a');
  pinned.providers.setKey('b', 'key-b');
  const before = calls.length;
  await assert.rejects(pinned.providers.request({ model: 'a/m1' }), /Rate limit exceeded/);
  assert.equal(calls.length, before + 1, 'normal Chat remains pinned unless fallback is explicitly enabled');
});

test('AIHubMix recharge quota errors cool the whole provider and fail over once', async () => {
  const calls = [], fallbacks = [];
  const { providers } = loadProviders(async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push([url, model]);
    if (url.startsWith('https://a.')) return new Response(JSON.stringify({
      error: { message: 'Sorry, to prevent abuse of free resources, accounts that have not been recharged can only try 10 times. You can increase the free quota after recharging; https://console.aihubmix.com/topup' }
    }), { status: 403 });
    return new Response('{"choices":[{"message":{"content":"ok"}}]}');
  });
  providers.setKey('a', 'key-a');
  providers.setKey('b', 'key-b');
  const result = await providers.request({ model: 'a/m1' }, undefined, {
    allowFallback: true,
    onFallback: event => fallbacks.push(event),
  });
  assert.equal(result.served, 'b/m1');
  assert.deepEqual(calls, [
    ['https://a.test/v1/chat/completions', 'm1'],
    ['https://b.test/v1/chat/completions', 'm1'],
  ], 'the second model on the exhausted provider must never be attempted');
  assert.equal(fallbacks.length, 1);
  assert.equal(fallbacks[0].from, 'a/m1');
  assert.equal(fallbacks[0].to, 'b/m1');
  const before = calls.length;
  await assert.rejects(providers.request({ model: 'a/m2' }), /cooling down/i);
  assert.equal(calls.length, before, 'all models under the exhausted key remain paused');
  const successStatusCalls = [];
  const successStatus = loadProviders(async (url, init) => {
    const model = JSON.parse(init.body).model;
    successStatusCalls.push([url, model]);
    if (url.startsWith('https://a.')) return new Response(JSON.stringify({
      error: { message: 'Account has not been recharged; free quota exhausted. Only try 10 times.' }
    }), { status: 200 });
    return new Response('{"choices":[{"message":{"content":"ok"}}]}');
  });
  successStatus.providers.setKey('a', 'key-a');
  successStatus.providers.setKey('b', 'key-b');
  assert.equal((await successStatus.providers.request({ model: 'a/m1' }, undefined, { allowFallback: true })).served, 'b/m1');
  assert.deepEqual(successStatusCalls, [
    ['https://a.test/v1/chat/completions', 'm1'],
    ['https://b.test/v1/chat/completions', 'm1'],
  ], 'quota JSON in a 2xx response must also trigger provider-wide failover');
});


test('browser providers treat exhausted daily quotas as provider-wide cooldowns', async () => {
  const calls = [];
  const { providers } = loadProviders(async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push([url, model]);
    if (url.startsWith('https://a.')) return new Response('{"error":{"message":"Daily request quota exceeded"}}', { status: 429 });
    return new Response('{}');
  });
  providers.setKey('a', 'key-a');
  providers.setKey('b', 'key-b');
  const response = await providers.request({ model: 'auto' }, undefined, { maxTries: 8 });
  assert.equal(response.served, 'b/m1');
  assert.deepEqual(calls.map(item => item[1]), ['m1', 'm1']);
  calls.length = 0;
  await assert.rejects(providers.request({ model: 'a/m2' }), /cooling down/i);
  assert.equal(calls.length, 0, 'a daily quota pauses sibling models on that provider');
});


test('browser auto routing lightly balances recent provider use and observed latency', async () => {
  const calls = [];
  const { providers } = loadProviders(async (url, init) => {
    calls.push([url, JSON.parse(init.body).model]);
    return new Response('{}');
  });
  providers.setKey('a', 'key-a');
  providers.setKey('b', 'key-b');
  const history = Array.from({ length: 14 }, (_, index) => ({
    at: new Date(Date.now() - index * 1000).toISOString(),
    model: 'a/m1', ok: true, duration: 30000,
  }));
  history.push({ at: new Date().toISOString(), model: 'b/m1', ok: true, duration: 500 });
  providers.setUsageHistory(history);
  assert.deepEqual(JSON.parse(JSON.stringify(providers.candidateDiagnostics().slice(0, 2))), [
    { route: 'b/m1', providerRequests: 1, modelRequests: 1, p50: 500 },
    { route: 'a/m2', providerRequests: 14, modelRequests: 0, p50: null },
  ]);
  assert.equal(providers.candidateOrder()[0], 'b/m1', 'candidate scoring reflects recent activity and p50 latency');
  const response = await providers.request({ model: 'auto' });
  assert.equal(response.served, 'b/m1', 'a measured slow and heavily used route yields to a faster alternative');
  assert.deepEqual(calls, [['https://b.test/v1/chat/completions', 'm1']], 'balancing does not probe several models before choosing');
});

test('key sync: tells new keys from removed ones and never loses a key it does not know', () => {
  const win = {}; vm.runInNewContext(read('providers.js'), { window: win, Map, Set, Object });
  const run = (o) => JSON.parse(JSON.stringify(win.MonsterProviders.reconcile({ hash: (k) => '#' + k, has: (s) => s !== 'unknown', ...o })));
  const plan = (o) => ({ add: {}, remove: {}, set: {}, drop: [], ...o });
  assert.deepEqual(run({ mine: { a: '1' }, theirs: { b: ['2'], unknown: ['3'] } }), plan({ add: { a: '1' }, set: { b: '2' } }));
  assert.deepEqual(run({ mine: { a: '1' }, theirs: { a: ['0', '1'] } }), plan({}));
  assert.deepEqual(run({ mine: {}, theirs: { a: ['1'] }, seen: { a: ['#1'] } }), plan({ set: { a: '1' } }), 'a closed tab forgot its keys: nothing is removed');
  assert.deepEqual(run({ mine: {}, theirs: { a: ['1'] }, gone: { a: '#1' } }), plan({ remove: { a: '1' } }), 'removed here');
  assert.deepEqual(run({ mine: { a: '1' }, theirs: {}, seen: { a: ['#1'] } }), plan({ drop: ['a'] }), 'removed there');
  assert.deepEqual(run({ mine: { a: '2' }, theirs: { a: ['1'] }, seen: { a: ['#1'] }, gone: { a: '#1' } }), plan({ add: { a: '2' }, remove: { a: '1' } }), 'replaced here');
  assert.deepEqual(run({ mine: { a: '1' }, theirs: { a: ['2'] }, seen: { a: ['#1'] } }), plan({ set: { a: '2' } }), 'replaced there');
  assert.deepEqual(run({ mine: { a: '1' }, theirs: { a: ['2'] }, seen: { a: ['#1', '#2'] } }), plan({ set: { a: '2' } }), 'replaced in another tab');
  assert.deepEqual(run({ mine: { a: '1' }, theirs: { a: ['2'] } }), plan({ add: { a: '1' } }), 'both keys are kept');
  assert.deepEqual(run({ mine: { a: '1' }, theirs: {}, skip: ['a'], seen: { a: ['#1'] } }), plan({}));
});

test('AnyModel costs money: auto never uses it, its models answer when named', async () => {
  const paid = JSON.parse(read('data/providers.json')).providers.find((p) => p.slug === 'anymodel');
  assert.equal(paid.explicit_only, true);
  const { providers } = loadProviders(async () => new Response('{}'));
  providers.setCatalog([paid]); providers.setKey('anymodel', 'k');
  await assert.rejects(providers.request({ model: 'auto' }), /free providers/);
  const id = 'anymodel/' + paid.models[0].id;
  assert.equal((await providers.request({ model: id })).served, id);
  const { buildIndex } = await import('../src/catalog.js');
  if (buildIndex) assert.equal(buildIndex({ providers: [paid] }).providers.get('anymodel').explicitOnly, true);
});

test('provider list merges identical browser and local keys without duplicates', () => {
  const { providers, local } = loadProviders(async () => new Response('{}'));
  const win = {};
  vm.runInNewContext(read('providers.js'), { window: win, AbortController, setTimeout, clearTimeout, Map, Set, TypeError });
  const merge = win.MonsterProviders.mergeProviderKeys;
  const combined = merge(
    [{ id: 'key', text: 'Browser · abcd…wxyz' }],
    [{ id: 'router:1', text: 'Local · abcd…wxyz' }]
  );
  assert.equal(combined.length, 1);
  assert.equal(combined[0].id, 'key', 'the browser-side remove action remains stable');
  assert.equal(combined[0].text, 'Browser + Local · abcd…wxyz');
  const distinct = merge(
    [{ id: 'key', text: 'Browser · abcd…wxyz' }],
    [{ id: 'router:2', text: 'Local · 1234…9876' }]
  );
  assert.equal(distinct.length, 2, 'different keys remain separately removable');
});

test('browser providers: keys reach localStorage only when they are to be remembered', () => {
  const { providers, local, session } = loadProviders(async () => new Response('{}'));
  providers.setRemember(false); providers.setKey('a', 'key-a');
  assert.ok(!JSON.stringify(local).includes('key-a') && JSON.stringify(session).includes('key-a'));
  providers.setRemember(true); assert.ok(JSON.stringify(local).includes('key-a'));
  providers.clear(); assert.ok(!JSON.stringify([local, session]).includes('key-a'));
});

test('fresh.js: reloads a page that was just opened, offers a reload to one in use', async () => {
  const run = async ({ busy = false, builds }) => {
    const store = {}, bars = [], timers = []; let reloads = 0;
    const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
    const el = (tag) => ({ tag, children: [], append(...c) { this.children.push(...c); }, setAttribute() {}, addEventListener(_, f) { this.click = f; }, remove() { bars.splice(bars.indexOf(this), 1); } });
    const ctx = { window: { MonsterApi: { busy: () => busy } }, localStorage: storage, sessionStorage: storage, navigator: {}, Date, console,
      location: { pathname: '/AIMonster/', origin: 'https://x', reload() { reloads++; } },
      document: { hidden: false, cookie: '', body: { append: (b) => bars.push(b) }, createElement: el, addEventListener() {}, querySelector: (q) => (q.startsWith('meta') ? { content: 'a' } : bars[0] || null) },
      setInterval: (f) => timers.push(f), fetch: async (url) => ({ ok: true, json: async () => ({ build: url === 'version.json' ? builds[0] : '' }) }) };
    runInNewContext(read('fresh.js'), ctx);
    const settle = () => new Promise((r) => setTimeout(r, 15));
    await settle();
    return { bars, builds, reloads: () => reloads, tick: async () => { timers.forEach((f) => f()); await settle(); } };
  };
  assert.equal((await run({ builds: ['b'] })).reloads(), 1);
  const p = await run({ builds: ['a'] });
  assert.equal(p.bars.length + p.reloads(), 0);
  p.builds[0] = 'b'; await p.tick(); await p.tick();
  assert.equal(p.reloads(), 0, 'a page in use is never reloaded by itself');
  assert.equal(p.bars.length, 1);
  p.bars[0].children[1].click(); await p.tick();
  assert.equal(p.bars.length, 0, 'Later: quiet until the next version');
  p.builds[0] = 'c'; await p.tick();
  p.bars[0].children[2].click(); await p.tick();
  assert.equal(p.reloads(), 1);
  assert.equal((await run({ busy: true, builds: ['b'] })).bars.length, 1);
});


test('static site keeps chat history locally and only offers opt-in local-router sync', () => {
  const html = read('index.html');
  const app = read('app.js');
  const server = fs.readFileSync(path.resolve('router/src/server.js'), 'utf8');
  const config = fs.readFileSync(path.resolve('router/src/config.js'), 'utf8');
  assert.match(html, /id="chatSyncEnabled"/);
  assert.match(html, /i18n\.js\?v=/);
  assert.ok(html.indexOf('i18n.js') < html.indexOf('app.js'));
  assert.match(app, /localStorage\.getItem\(CHATS_STORAGE/);
  assert.match(app, /localStorage\.setItem\(CHAT_SYNC_STORAGE/);
  assert.match(app, /routerAdmin\("chats\/sync"/);
  assert.match(server, /CHAT_SYNC_ORIGINS/);
  assert.match(server, /assertChatSyncOrigin\(req\)/);
  assert.match(server, /p === 'chats\/sync'/);
  assert.match(server, /PATHS\.chats/);
  assert.match(server, /const key = bearer\(req\)/);
  assert.match(config, /chats: path\.join\(HOME, 'chats\.json'\)/);
  assert.match(html, /data-language="ru"/);
  assert.match(html, /data-language="fr"/);
  assert.match(html, /data-language="zh-CN"/);
  assert.match(html, /id="sitePingValue"/);
  assert.doesNotMatch(html, /purchaseAlertActivation|purchaseAlertWidget|widget\.flovvy\.com/);
});

test('the language bundle contains a broad native-name locale selector', () => {
  const html = read('index.html');
  const bundle = read('i18n.js');
  assert.match(html, /id="languageButton"/);
  assert.match(html, /id="languageMenu"/);
  const codes = [...html.matchAll(/data-language="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(codes.length >= 20, 'at least 20 languages are available');
  assert.match(bundle, /localStorage\.setItem\(STORAGE, code\)/);
  assert.match(bundle, /document\.documentElement\.dir = locale === "ar" \? "rtl" : "ltr"/);
});


test('Swarm rotates exhausted providers out of the shared pool for every worker', async () => {
  const swarm = loadSwarm();
  const routes = [
    { provider: 'alpha', model: 'alpha/m1' },
    { provider: 'alpha', model: 'alpha/m2' },
    { provider: 'beta', model: 'beta/m1' },
    { provider: 'gamma', model: 'gamma/m1' },
  ];
  const pool = swarm.createSwarmRoutePool(routes, { now: () => Date.UTC(2026, 11, 24, 12) });
  const calls = [], events = [];
  const invoke = async (model) => {
    calls.push(model);
    if (model === 'alpha/m1') throw Object.assign(new Error('HTTP 429: Daily request quota exceeded'), { status: 429 });
    return { answer: 'ok', model };
  };
  const first = await pool.complete('alpha/m1', {}, null, invoke, event => events.push(event));
  assert.equal(first.model, 'beta/m1', 'daily quota skips all models from that provider');
  assert.deepEqual(calls, ['alpha/m1', 'beta/m1']);
  assert.ok(events.some(event => event.from === 'alpha/m1' && event.to === 'beta/m1' && /daily quota/.test(event.reason)));

  const second = await pool.complete('alpha/m2', {}, null, invoke, event => events.push(event));
  assert.equal(second.model, 'gamma/m1', 'a second worker sees the same provider cooldown and moves on');
  assert.deepEqual(calls, ['alpha/m1', 'beta/m1', 'gamma/m1']);
});

test('Swarm builds a provider-balanced fallback pool from enabled free browser models', () => {
  const swarm = loadSwarm();
  const config = {
    preset: 'multi',
    activeModels: [
      { id: 'alpha/a1' }, { id: 'alpha/a2' }, { id: 'beta/b1' },
      { id: 'paid/p1', explicit_only: true }, { id: 'off/o1', ready: false },
    ],
    models: [{ id: 'ignored/old' }],
  };
  const routes = Array.from(swarm.failoverRoutesFor(config, 'auto'), route => route.model);
  assert.deepEqual(routes, ['alpha/a1', 'beta/b1', 'alpha/a2']);
  const pinned = Array.from(swarm.failoverRoutesFor(config, 'beta/b1'), route => route.model);
  assert.equal(pinned[0], 'beta/b1', 'the selected model remains the first choice');
  assert.ok(!routes.some(model => model.startsWith('paid/')), 'paid-only models are never automatic fallbacks');
});


test('Providers, Models, Activity and Swarm use compact, functional layouts', () => {
  const html = read('index.html');
  const app = read('app.js');
  const providers = read('providers.js');
  const swarm = read('swarm.js');
  const css = read('styles.css');
  const providerPage = html.slice(html.indexOf('<section class="page" id="page-providers">'), html.indexOf('<section class="page" id="page-connections">'));
  assert.match(providerPage, /data-view-button="mine">Providers/);
  assert.match(providerPage, /data-view-button="catalog">Catalog/);
  assert.match(providerPage, /id="combinedProviders"/);
  assert.doesNotMatch(providerPage, /id="providerSource"|id="browserProviders"|id="routerProviders"/);
  assert.match(providerPage, /id="importKeys"/);
  assert.match(providerPage, /id="addProviderKey"/);
  assert.match(providerPage, /id="providerSyncStatus"/);
  assert.match(html, /id="agentModelSearch"/);
  assert.match(html, /id="swarmModelSearch"/);
  assert.match(html, /id="modelPickerSearch"/);
  assert.match(app, /ACTIVITY_LIMIT = 5000/);
  assert.match(app, /localStorage,ACTIVITY_STORAGE/);
  assert.match(providers, /providerIcon/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'model-picker.js')]));
  const catalog=JSON.parse(read('data/providers.json'));
  assert.ok(catalog.providers.length >= 90);
  assert.ok(catalog.providers.every(provider => {
    const valid = value => { try { return /^https?:$/.test(new URL(value).protocol); } catch { return false; } };
    const externalCatalog = value => /(^|\\.)free-llm(?:\\.|$)|(^|\\.)freellm(?:\\.|$)/i.test(new URL(value).hostname);
    return provider.website && valid(provider.website) && valid(provider.url) && valid(provider.key_help_url)
      && !externalCatalog(provider.website) && !externalCatalog(provider.url) && !externalCatalog(provider.key_help_url);
  }), 'provider links must be valid and must not point to the source catalog');
  assert.ok(catalog.providers.every(provider => {
    let host = '';
    try { host = new URL(String(provider.website)).hostname.toLowerCase(); } catch { return false; }
    return host && !/(^|\\.)free-llm(?:\\.|$)|(^|\\.)freellm(?:\\.|$)/i.test(host);
  }), 'provider links must open the provider itself, not Free-LLM');
  assert.doesNotMatch(providerPage, /Where answers come from|id="sourceCards"|value="multi"><b/);
  assert.match(providers, /bar\.append\(seg, count, allFree, allOff, wrap\)/);
  assert.match(app, /activityStatusFilter/);
  assert.match(app, /activityDurationFilter/);
  assert.match(html, /id="activityMostUsed"/);
  assert.doesNotMatch(html, /id="customModelName"/);
  assert.match(html, /id="customChainModels" rows="2"/);
  assert.doesNotMatch(html, /Save named fallback chains directly to the running Router config|The model ID exposed to clients will be/);
  assert.match(swarm, /swarm-agent-avatar/);
  assert.match(swarm, /swarm-agent-progress/);
  assert.match(html, /swarm-stage-icon/);
  assert.match(css, /\.provider-actions-row/);
  assert.match(css, /\.activity-toolbar/);
  assert.match(css, /\.swarm-agent-avatar/);
  const i18n = read('i18n.js');
  const picker = read('model-picker.js');
  assert.match(i18n, /function syncLocale\(reason\)/);
  assert.match(i18n, /free-monster:navigate", \(\) => syncLocale\("navigation"\)/);
  assert.match(i18n, /syncLocale\("visibility"\)/);
  assert.match(picker, /data-model-picker-manage/);
  assert.match(providerPage, /id="combinedProviders"/);
  assert.match(html, /data-i18n="picker\.manageProviders"/);
  assert.match(css, /\.swarm-model-control \.model-picker-menu\{right:auto;left:0;top:calc\(100% \+ 8px\);bottom:auto;z-index:80\}/);
  assert.match(app, /const CUSTOM_API_SLUG="aimonster:custom-api"/);
  assert.match(app, /optionalKey:true,manualOnly:true/);
  assert.match(app, /if\(slug===CUSTOM_API_SLUG\)return connect\("custom",true\)/);
  assert.match(providers, /!i\.manualOnly && !i\.on/);
  assert.match(providers, /item\.optionalKey/);
  assert.match(html, /data-i18n="providers\.addCustomEndpoint"/);
  assert.match(app, /const message=friendlyError\(error,from\);[\s\S]{0,180}if\(from==="router"\)\$\("routerOfflineText"\)\.textContent=message;[\s\S]{0,100}showSection\(state\.section\);[\s\S]{0,80}return \{ok:false,text:message\};/);
});

test('Swarm supports one to ten specialists and bounded concurrency', async () => {
  const swarm = loadSwarm();
  assert.equal(swarm.makePlan('not JSON', 1).tasks.length, 1);
  assert.equal(swarm.makePlan('not JSON', 10).tasks.length, 10);
  let active = 0, peak = 0;
  const results = await swarm.mapConcurrent(Array.from({ length: 10 }, (_, index) => index), 3, async value => {
    active++;
    peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active--;
    return value * 2;
  });
  assert.equal(peak, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(results.map(item => item.status))), Array(10).fill('fulfilled'));
  assert.deepEqual(JSON.parse(JSON.stringify(results.map(item => item.value))), Array.from({ length: 10 }, (_, index) => index * 2));
});

test('Library starts the public prompt catalog on a direct initial route and resolves local data URLs', () => {
  const features = read('features.js');
  assert.match(features, /if \(\$\("page-library"\)\?\.classList\.contains\("active"\)\) renderPublicPrompts\(\)/);
  assert.match(features, /new URL\("\.\/data\/prompts\.json", document\.baseURI\)/);
  assert.match(features, /new URL\(filePath, new URL\("\.\/", document\.baseURI\)\)/);
  assert.match(features, /loadedFiles[\s\S]{0,80}totalFiles/);
});

test('Swarm exposes ten workers, parallelism, selectable board layouts and optional audits', () => {
  const html = read('index.html');
  const css = read('styles.css');
  const swarm = read('swarm.js');
  assert.match(html, /id="swarmWorkers"[\s\S]*?<option value="10">10<\/option>/);
  assert.match(html, /id="swarmParallel"/);
  assert.match(html, /id="swarmRounds"[\s\S]*?<option value="0">0<\/option>[\s\S]*?<option value="5">5<\/option>/);
  assert.match(html, /id="swarmAgentLayout"/);
  assert.match(html, /id="swarmReviewLayout"/);
  assert.match(html, /<select id="swarmModel" class="model-picker-native"/);
  assert.match(html, /id="swarmModelSearch"/);
  assert.match(html, /id="agentModelSearch"/);
  assert.match(swarm, /window\.MonsterModelPicker\?\.refresh\("swarmModelPicker"\)/);
  assert.match(swarm, /Math\.max\(1, Math\.min\(10, Number\(\$\("swarmWorkers"\)\.value\)/);
  assert.match(swarm, /Math\.max\(0, Math\.min\(5, Number\(\$\("swarmRounds"\)\.value\)/);
  assert.match(swarm, /mapConcurrent\(plan\.tasks, parallelism/);
  assert.match(css, /#page-swarm\.page\{width:100%;max-width:none/);
  assert.match(css, /\.app\.collapsed \.feature-nav a\.nl/);
});


test('global search covers every main workspace route and handles keyboard selection without stale indices', () => {
  const features = read('features.js');
  const html = read('index.html');
  for (const route of ['overview','providers','connections','models','chats','agent','swarm','connect','activity','projects','library','router','settings']) {
    assert.ok(features.includes('"' + route + '"'), 'global search should expose ' + route);
  }
  assert.match(features, /let searchSequence = 0, activeSearchIndex = -1/);
  assert.match(features, /const q = String\(query \|\| ""\)\.trim\(\)\.toLowerCase\(\)/);
  assert.match(features, /const projects = q \? \(await window\.MonsterAgent/);
  assert.match(features, /activeSearchIndex = -1/);
  assert.match(html, /data-i18n-placeholder="search\.placeholder"/);
  assert.match(html, /data-i18n="search\.navigate"/);
});

test('Browser Agent explains that shell commands are unavailable instead of using a generic permission error', () => {
  const agent = read('agent.js');
  assert.match(agent, /This browser Agent has no terminal or shell/);
  assert.match(agent, /Terminal commands aren't available in Browser Agent/);
  assert.match(agent, /Connect a coding tool via Connect tools/);
});
test('CLōD free text models are included as a verified shared-quota provider', () => {
  const local = JSON.parse(fs.readFileSync(path.resolve('router/catalog.local.json'), 'utf8'));
  const directory = JSON.parse(read('data/providers.json'));
  for (const catalog of [local, directory]) {
    const provider = catalog.providers.find(item => item.slug === 'clod-ai');
    assert.ok(provider, 'CLōD must survive catalog rebuilds and be visible on the website');
    assert.equal(provider.openai_base_url, 'https://api.clod.io/v1');
    assert.equal(provider.free_tier, 'rate_limited_free');
    assert.equal(provider.verified, true);
    assert.deepEqual(JSON.parse(JSON.stringify(provider.models.map(model => model.id))), [
      'clod/trinity-mini', 'clod/gemma-4-31b-it', 'clod/qwen3p5-9b'
    ]);
    assert.ok(provider.models.every(model => model.free === true && model.kind === 'chat'));
    assert.match(provider.daily_limit, /200,000/);
    assert.match(provider.daily_limit, /billed|billing/i);
    assert.match(provider.rate_limit, /limit error/i);
  }
  assert.equal(directory.provider_count, directory.providers.length);
  assert.equal(directory.model_count, directory.providers.reduce((sum, provider) => sum + (provider.models || []).length, 0));
});
test('new open free-model catalog entries exist in both Browser and local Router catalogs', () => {
  const local = JSON.parse(fs.readFileSync(path.resolve('router/catalog.local.json'), 'utf8'));
  const directory = JSON.parse(read('data/providers.json'));
  const expected = {
    'kilo-code': ['recursive/flint-v1.0:free', 'xingchen-agi/xing4.0-29b-a4b:free', 'nvidia/nemotron-3.5-super-vl:free', 'stealth/glyph-cluster', 'dots-studio/dots-3-note-preview:free'],
    'opencode-zen': ['big-pickle', 'deepseek-v4-flash-free', 'laguna-s-2.1-free', 'ling-3.0-flash-free', 'longcat-2.0-free', 'mimo-v2.5-free', 'nemotron-3-ultra-free', 'north-mini-code-free'],
    'chutes-ai': ['deepseek-ai/DeepSeek-R1', 'meta-llama/Meta-Llama-3.1-70B-Instruct'],
    'glhf-chat': ['meta-llama/Meta-Llama-3.1-70B-Instruct', 'mistralai/Mixtral-8x7B-Instruct-v0.1']
  };
  for (const catalog of [local, directory]) {
    for (const [slug, ids] of Object.entries(expected)) {
      const provider = catalog.providers.find(item => item.slug === slug);
      assert.ok(provider, slug + ' must be present in both catalogs');
      assert.ok(provider.openai_base_url, slug + ' must have an OpenAI-compatible base URL');
      assert.ok(ids.every(id => provider.models.some(model => model.id === id)), slug + ' free models must be present');
    }
    const ovh = catalog.providers.find(item => item.slug === 'ovh-ai');
    assert.ok(ovh, 'OVH must reuse the existing provider rather than adding a duplicate');
    assert.ok(ovh.models.some(model => model.id === 'qwen3.6-27b'));
  }
  const kilo = local.providers.find(item => item.slug === 'kilo-code');
  assert.ok(kilo.key_help_url, 'Kilo free models use a user-supplied API key');
  assert.equal(kilo.openai_base_url, 'https://api.kilo.ai/api/gateway');
  assert.equal(kilo.models.length >= 5, true);
  const chutes = local.providers.find(item => item.slug === 'chutes-ai');
  assert.equal(chutes.verified, false, 'unverified community endpoint must be labelled honestly');
  assert.equal(chutes.free_tier, 'preview');
  assert.equal(directory.provider_count, directory.providers.length);
  assert.equal(directory.model_count, directory.providers.reduce((sum, provider) => sum + (provider.models || []).length, 0));
});



test('Agent and Swarm use shared chat history and one in-place fallback status', () => {
  const app = read('app.js');
  const agent = read('agent.js');
  const swarm = read('swarm.js');
  const html = read('index.html');
  const css = read('styles.css');
  assert.match(app, /function saveHistoryChat/);
  assert.match(app, /saveHistoryChat,/);
  assert.match(app, /chat\.mode/);
  assert.match(agent, /mode: "agent"/);
  assert.match(agent, /setRouteStatus\(text\)/);
  assert.match(html, /id="agentRouteStatus"/);
  assert.match(agent, /setRouteStatus\(text\)/);
  assert.match(swarm, /mode: "swarm"/);
  assert.match(swarm, /api\.saveHistoryChat/);
  assert.match(swarm, /setRouteStatus\(worker, from, to\)/);
  assert.match(html, /id="swarmRouteStatus"/);
  assert.match(css, /\.agent-route-status\[hidden\]/);
  assert.match(css, /position:sticky;bottom:6px/);
});

test('Models has separate inventory and preset tabs, and Swarm uses SVG icons in every pipeline stage', () => {
  const html = read('index.html');
  const app = read('app.js');
  const swarm = read('swarm.js');
  assert.match(html, /data-models-tab="models"/);
  assert.match(html, /data-models-tab="presets"/);
  assert.match(html, /data-models-pane="models"/);
  assert.match(html, /data-models-pane="presets"/);
  assert.match(app, /function setModelsView/);
  assert.match(swarm, /createElementNS\("http:\/\/www\.w3\.org\/2000\/svg"/);
  const pipeline = html.slice(html.indexOf('class="swarm-pipeline"'), html.indexOf('class="swarm-task'));
  assert.equal((pipeline.match(/<svg viewBox="0 0 24 24">/g) || []).length, 5);
  assert.doesNotMatch(pipeline, /🧭|⚙️|🔀|🛡️|📦/);
});

test('browser and local Router provider list styles remain synchronized', () => {
  assert.equal(read('styles.css'), fs.readFileSync(path.resolve('router/public/ui/styles.css'), 'utf8'));
});

test('plugin directory only lists integrations with real Router sign-in and working tools', () => {
  const sandbox = { window: {} };
  runInNewContext(read('plugin-catalog.js'), sandbox);
  const { plugins, types } = sandbox.window.MonsterPluginCatalog;
  assert.equal(plugins.map((plugin) => plugin.id).join(','), 'google-drive,google-sheets,github,vercel,yandex-disk');
  assert.equal(new Set(plugins.map((plugin) => plugin.id)).size, plugins.length, 'plugin ids are unique');
  for (const plugin of plugins) {
    assert.ok(plugin.name && plugin.by && plugin.desc, plugin.id + ' needs a name, a developer and a description');
    assert.ok(types[plugin.type], plugin.id + ' has an unknown type');
    assert.match(plugin.url, /^https:\/\//, plugin.id + ' must link out over HTTPS');
    assert.ok(Array.isArray(plugin.tags) && plugin.tags.length, plugin.id + ' needs at least one tag');
    assert.ok(plugin.builtin, plugin.id + ' must be backed by a real Router connection');
  }
  const builtin = new Set(plugins.map((plugin) => plugin.builtin));
  assert.deepEqual([...builtin].sort(), ['gdrive', 'github', 'vercel', 'yandex']);
  for (const removed of ['gmail', 'google-calendar', 'microsoft-365', 'canva']) {
    assert.ok(!plugins.some((plugin) => plugin.id === removed), removed + ' is not a working connector yet');
  }
  const pluginsUi = read('plugins.js');
  assert.match(pluginsUi, /providerIcon/);
  assert.doesNotMatch(pluginsUi, /window\.open\(plugin\.url/);
  assert.doesNotMatch(pluginsUi, /api[_-]?key|Bearer|Authorization/i, 'the plugin page sends no credentials anywhere');
  const html = read('index.html');
  assert.match(html, /<script defer src="plugin-catalog\.js\?v=[^"]+"><\/script>/);
  assert.match(html, /<script defer src="plugins\.js\?v=[^"]+"><\/script>/);
  for (const id of ['pluginSearch', 'pluginDirectory', 'pluginTags', 'pluginTabs', 'pluginAccounts', 'pluginDialog', 'pluginMenu', 'connectionsList']) assert.ok(html.includes(`id="${id}"`), id);
  const dashboard = fs.readFileSync(path.resolve('router/public/dashboard.html'), 'utf8');
  assert.match(dashboard, /<script src="\/ui\/plugin-catalog\.js"><\/script>/);
  assert.ok(fs.readFileSync(path.resolve('router/public/ui/plugin-catalog.js')).equals(fs.readFileSync(path.join(root, 'plugin-catalog.js'))), 'run npm run sync-ui');
});

test('notifications synthesize distinct WebAudio alerts and wire update, chat, provider and plugin events', () => {
  const notifications = read('notifications.js');
  assert.match(notifications, /createOscillator/);
  assert.match(notifications, /createDynamicsCompressor/);
  assert.match(notifications, /MonsterNotifications/);
  assert.match(read('fresh.js'), /MonsterNotifications\?\.play\("update"\)/);
  const app = read('app.js');
  assert.match(app, /activeRuns:new Map\(\)/);
  assert.match(app, /notify\("chat","Your chat is ready"/);
  assert.match(app, /notify\("plugin","Plugin connected"/);
  assert.match(app, /notify\("transfer","Device migration completed"/);
  assert.match(app, /openSwarmHistory/);
});

test('background Agent and Swarm buffer DOM updates until their page is visible', () => {
  const agent = read('agent.js');
  const swarm = read('swarm.js');
  assert.match(agent, /pendingAgentEvents/);
  assert.match(agent, /pendingAgentChanges = true/);
  assert.match(agent, /visibilitychange.*flushAgentUi/s);
  assert.match(swarm, /deferredLogs/);
  assert.match(swarm, /agentSnapshots/);
  assert.match(swarm, /changesDirty = true/);
  assert.match(swarm, /flushSwarmUi/);
});

test('cloud workspace chooser ignores late results from a previously selected provider', () => {
  const picker = read('workspace-picker.js');
  assert.match(picker, /let modeRequest = 0/);
  assert.match(picker, /requestIsCurrent\(request, mode\)/);
  assert.match(picker, /const request = \+\+modeRequest/);
  assert.match(picker, /if \(!requestIsCurrent\(request, mode\)\) return/);
});

test('Swarm can start an empty workspace and saves running work into Recent chats', () => {
  const swarm = read('swarm.js');
  const html = read('index.html');
  assert.match(swarm, /projectName = "Empty workspace"/);
  assert.match(swarm, /saveSwarmHistory\("running"/);
  assert.match(swarm, /notify\("swarm", "Swarm finished"/);
  assert.match(html, /Run summary/);
  assert.doesNotMatch(html, /No file is written until you explicitly apply the reviewed changes/);
});


test('chat history: fifteen recent chats, pins, archive, sorting, selection and branching', () => {
  const app = read('app.js');
  const html = read('index.html');
  assert.match(app, /RECENT_LIMIT = 15/);
  assert.match(app, /state\.recentsExpanded\?rest:rest\.slice\(0,RECENT_LIMIT\)/);
  assert.match(app, /state\.chats\.filter\(chat=>!chat\.archived\)/, 'archived chats leave the recent list');
  for (const sort of ['date', 'date-asc', 'size', 'size-asc', 'alpha', 'alpha-desc']) assert.ok(app.includes(`"${sort}"`), sort);
  assert.match(app, /chatSize\(chat\)/);
  assert.match(app, /item\("pin"/);
  assert.match(app, /item\(chat\.archived\?"retry":"archive"/);
  assert.match(app, /function branchChat\(chat,upto\)/);
  assert.match(app, /iconButton\("branch","Branch from here"/);
  assert.match(app, /function applySelection\(action\)/);
  assert.match(app, /state\.selected\.includes\(chat\.id\)/);
  assert.match(app, /CHAT_VIEW_STORAGE/);
  assert.match(html, /id="recentsMore"/);
  assert.match(html, /id="recentsFilterButton"/);
  assert.match(html, /id="recentsNew"/);
  assert.match(html, /id="chatMenu"/);
  assert.match(html, /data-chats-tab="archived"/);
  assert.match(html, /data-i18n="nav.recent">Recent/);
  assert.match(html, /data-chat-sort="size"/);
  // The dashboard keeps the same idea: 15 recent chats, pinned first, a menu per chat.
  const dashboard = fs.readFileSync(path.resolve('router/public/dashboard.html'), 'utf8');
  assert.match(dashboard, /RECENT_LIMIT = 15/);
  assert.match(dashboard, /data-chat-do="pin"/);
  assert.match(dashboard, /data-t="Recent">Recent/);
});

test('Unutterable is used for all interface text and shared with the Router dashboard', () => {
  const css = read('styles.css');
  assert.match(css, /font-family:"Unutterable"/);
  assert.match(css, /--sans:"Unutterable"/);
  assert.match(css, /--serif:"Unutterable"/);
  assert.ok(fs.readFileSync(path.resolve('site/unutterable.regular.woff2')).equals(fs.readFileSync(path.resolve('router/public/ui/unutterable.regular.woff2'))));
});


test('model picker is content-sized, one-line and uses a low-cost live indicator and bundled font', () => {
  const html = read('index.html');
  const styles = read('styles.css');
  assert.match(html, /id="modelPickerDetail">216 models/);
  assert.match(html, /class="model-live-dot"/);
  assert.doesNotMatch(html, /id="modelPickerDetail">[^<]*available/);
  assert.match(styles, /url\("\.\/unutterable\.regular\.woff2\?v=20261226-r33"\)/);
  assert.match(html, /rel="preload" href="unutterable\.regular\.woff2\?v=20261226-r33"/);
  assert.doesNotMatch(styles, /Anthropic Cloud Type/i);
  assert.match(styles, /model-live-dot/);
  assert.match(styles, /@keyframes model-live-pulse/);
  assert.match(styles, /prefers-reduced-motion:reduce\)\{\.model-live-dot\{animation:none/);
  assert.match(styles, /model-picker-trigger\{[^}]*width:max-content/);
});

test('Chat and Agent share one Playground page with independently buffered Agent rendering', () => {
  const html = read('index.html');
  const nav = read('navigation-runtime.js');
  const app = read('app.js');
  const agent = read('agent.js');
  const styles = read('styles.css');
  assert.match(html, /<section class="page active" id="page-playground">/);
  assert.match(html, /<div class="agent-inline-view" id="page-agent" hidden>/);
  assert.doesNotMatch(html, /<section class="page" id="page-agent">/);
  assert.match(nav, /const pageName = requestedPage === "agent" \? "playground" : requestedPage/);
  assert.match(nav, /data-playground-mode/);
  assert.match(nav, /detail: \{ page: pageName, mode:/);
  assert.match(app, /function playgroundMode\(\)/);
  assert.match(app, /playgroundMode\(\)==="chat"/);
  assert.match(app, /playgroundMode\(\)==="agent"\)\|\|state\.page==="swarm"/);
  assert.match(agent, /dataset\.mode === "agent"/);
  assert.match(agent, /pendingAgentEvents/);
  assert.match(styles, /#page-playground\.agent-mode #chatWrap/);
});
