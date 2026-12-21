import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve('site');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('GitHub Pages site ships the browser workspace and its static assets', () => {
  const html = read('index.html');
  assert.match(html, /Free Monster — AI workspace/);
  assert.match(html, /id="page-chat"/);
  assert.match(html, /id="page-models"/);
  assert.match(html, /id="page-agent"/);
  assert.match(html, /id="page-router"/);
  assert.match(html, /id="page-settings"/);
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /app\.js/);
  assert.match(html, /styles\.css/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ["--check", path.join(root, "app.js")]));
  assert.ok(fs.statSync(path.join(root, 'assets', 'free-monster.png')).size > 1000);
  assert.ok(fs.statSync(path.join(root, 'assets', 'favicon.svg')).size > 100);
});

test('browser app does not contain baked-in provider credentials', () => {
  const app = read('app.js');
  assert.match(app, /sessionStorage/);
  assert.match(app, /localStorage/);
  assert.match(app, /Authorization = "Bearer "/);
  assert.match(app, /HTTP is allowed only for localhost/);
  assert.doesNotMatch(app, /sk-[A-Za-z0-9]{20,}/);
});

test('agent page clearly states the backend requirement instead of faking execution', () => {
  const html = read('index.html');
  assert.match(html, /needs a separate sandboxed backend/);
  assert.match(html, /will not pretend to run tasks/);
});