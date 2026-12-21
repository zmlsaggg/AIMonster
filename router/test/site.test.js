import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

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