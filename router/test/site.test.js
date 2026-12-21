import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createPageNavigator } from '../../site/navigation.js';

const root = path.resolve('site');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Pages app uses the original Free Monster dashboard navigation and sections', () => {
  const html = read('index.html');
  for (const section of ['overview','providers','connect','playground','models','activity','agent','settings']) {
    assert.match(html, new RegExp('id="page-' + section + '"'));
    assert.match(html, new RegExp('data-p="' + section + '"'));
  }
  assert.match(html, /class="app"/);
  assert.match(html, /class="hero/);
  assert.match(html, /class="[^"]*\bkpi\b/);
  assert.match(html, /class="[^"]*\bchatwrap\b/);
  const css = read('styles.css');
  assert.match(css, /\.ph h1\{font-size:30px/);
  assert.match(css, /\.kpi b\{font-size:27px/);
  assert.ok(css.includes('.composer textarea{min-height:54px;max-height:190px;resize:vertical;font-size:15px;line-height:1.5}'));
  assert.ok(html.includes('assets/free-monster.png'));
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /<script defer src="navigation-runtime\.js\?v=[^"]+"><\/script>/);
  assert.match(html, /<script defer src="app\.js\?v=[^"]+"><\/script>/);
  assert.doesNotMatch(read('app.js'), /from ["']\.\/navigation\.js["']/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, 'app.js')]));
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

test('agent page clearly states the isolated backend requirement', () => {
  const html = read('index.html');
  assert.match(html, /separate backend/);
  assert.match(html, /will not fake execution/);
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
  assert.match(app, /adminEndpoint\("chains"\)/);
  assert.match(app, /method:"POST"/);
  assert.match(app, /method:"DELETE"/);
  assert.ok(app.includes('"chain:"+chain.name'));
  assert.match(app, /state\.customChains\.forEach/);
});

test('navigation icons are white outline SVGs with no black fill', () => {
  const css = read('styles.css');
  assert.match(css, /stroke:#f4fff1!important/);
  assert.match(css, /fill:none!important/);
});


test('standalone navigation runtime switches actual page nodes and handles page buttons', () => {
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
  const names = ['overview', 'providers', 'connect', 'playground', 'models', 'activity', 'agent', 'router', 'settings'];
  const pages = names.map(name => ({
    id: 'page-' + name,
    classList: makeClassList(name === 'overview' ? ['page', 'active'] : ['page']),
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
  }));
  const links = names.map(name => ({
    dataset: { p: name },
    classList: makeClassList(name === 'overview' ? ['on'] : []),
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    removeAttribute(k) { delete this.attrs[k]; },
  }));
  const sidebar = { classList: makeClassList(['open']) };
  const docHandlers = new Map();
  const windowHandlers = new Map();
  const historyCalls = [];
  const pageEvents = [];
  const win = {
    location: { hash: '#overview' },
    history: { pushState(_state, _title, url) { historyCalls.push(url); win.location.hash = url; } },
    addEventListener(name, fn) { windowHandlers.set(name, fn); },
    dispatchEvent(event) { pageEvents.push(event.detail.page); },
  };
  const doc = {
    getElementById(id) { return id === 'sidebar' ? sidebar : pages.find(p => p.id === id) || null; },
    querySelectorAll(selector) { return selector === '.page' ? pages : selector === 'nav a[data-p]' ? links : []; },
    addEventListener(name, fn) { docHandlers.set(name, fn); },
  };
  class FakeCustomEvent {
    constructor(type, init) { this.type = type; this.detail = init.detail; }
  }

  runInNewContext(read('navigation-runtime.js'), { document: doc, window: win, CustomEvent: FakeCustomEvent });
  assert.equal(pages.find(p => p.id === 'page-overview').classList.contains('active'), true);
  let prevented = false;
  docHandlers.get('click')({
    target: { closest() { return links.find(link => link.dataset.p === 'models'); } },
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);
  assert.equal(pages.find(p => p.id === 'page-models').classList.contains('active'), true);
  assert.equal(pages.find(p => p.id === 'page-overview').classList.contains('active'), false);
  assert.equal(links.find(link => link.dataset.p === 'models').attrs['aria-current'], 'page');
  assert.equal(sidebar.classList.contains('open'), false);
  assert.deepEqual(historyCalls, ['#models']);

  const button = { dataset: { goto: 'settings' } };
  docHandlers.get('click')({ target: { closest() { return button; } }, preventDefault() {} });
  assert.equal(pages.find(p => p.id === 'page-settings').classList.contains('active'), true);
  assert.deepEqual(historyCalls, ['#models', '#settings']);
  assert.deepEqual(pageEvents, ['overview', 'models', 'settings']);

  win.location.hash = '#activity';
  windowHandlers.get('popstate')();
  assert.equal(pages.find(p => p.id === 'page-activity').classList.contains('active'), true);
});
