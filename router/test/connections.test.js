// Connected accounts: sign-in, token storage, tools and the ChatGPT plan, against fake services.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'aimonster-conn-'));
process.env.AIMONSTER_HOME = HOME;
delete process.env.FREE_LLM_HOME;
const { loadConfig, providerKeys } = await import('../src/config.js');
const C = await import('../src/connections.js');
const cfg = loadConfig();
C.initConnections(cfg, 4123);

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwt = (claims, key = privateKey) => {
  const body = [{ alg: 'RS256', kid: 'k1' }, claims].map((x) => Buffer.from(JSON.stringify(x)).toString('base64url')).join('.');
  return `${body}.${crypto.sign('RSA-SHA256', Buffer.from(body), key).toString('base64url')}`;
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
let handler, seen = [];
globalThis.fetch = async (url, init = {}) => { seen.push({ url: String(url), init }); return handler(String(url), init); };
const view = (id) => C.connectionsView().find((c) => c.id === id);
const waitFor = async (check) => { for (let i = 0; i < 100 && !check(); i++) await new Promise((r) => setTimeout(r, 50)); assert.ok(check()); };

test('ChatGPT: sign-in with PKCE, verified identity, models of the plan, encrypted storage', async () => {
  await C.connectionAction('start', { id: 'chatgpt' });
  const url = new URL(view('chatgpt').url), q = url.searchParams;
  assert.equal(url.origin + url.pathname, 'https://auth.openai.com/api/accounts/authorize');
  assert.equal(q.get('redirect_uri'), 'http://127.0.0.1:4123/auth/callback');
  assert.equal(q.get('client_id'), 'dynamic_agent_client');
  assert.equal(q.get('code_challenge_method'), 'S256');
  assert.match(q.get('ext_agent_host_id'), /^urn:uuid:/);

  const claims = { iss: 'https://auth.openai.com', aud: 'oaiapp_1', exp: Date.now() / 1000 + 600, nonce: q.get('nonce'), email: 'me@example.com' };
  let idToken = jwt(claims, crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey);
  handler = (u, init) => {
    if (u.endsWith('/oauth/token')) {
      const form = new URLSearchParams(init.body);
      assert.equal(form.get('client_id'), 'oaiapp_1');
      assert.equal(crypto.createHash('sha256').update(form.get('code_verifier')).digest('base64url'), q.get('code_challenge'));
      return json({ access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3600, id_token: idToken, scope: 'openid chatgpt.tokens.use.direct' });
    }
    if (u.endsWith('/jwks.json')) return json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1' }] });
    if (u.endsWith('/v1/models')) return json({ models: [{ slug: 'gpt-x', display_name: 'GPT X', visibility: 'list' }, { slug: 'hidden', visibility: 'hide' }] });
    throw new Error(`unexpected ${u}`);
  };
  const back = (state) => C.oauthCallback(new URLSearchParams({ state, code: 'c', client_id: 'oaiapp_1' }));
  assert.equal((await back('wrong')).ok, false);
  assert.equal((await back(q.get('state'))).ok, false, 'an identity signed with another key is refused');
  assert.equal(view('chatgpt').state, 'off');

  await C.connectionAction('start', { id: 'chatgpt' });
  const again = new URL(view('chatgpt').url).searchParams;
  for (const [k, v] of again) q.set(k, v);
  idToken = jwt({ ...claims, nonce: again.get('nonce') });
  assert.deepEqual(await back(again.get('state')).then((r) => r.ok), true);
  assert.equal(view('chatgpt').state, 'on');
  assert.equal(view('chatgpt').account, 'me@example.com');
  assert.equal((await back(again.get('state'))).ok, false, 'a state works once');
  assert.doesNotMatch(fs.readFileSync(path.join(HOME, 'connections.json'), 'utf8'), /at-1|rt-1|example/);
  assert.doesNotMatch(JSON.stringify(C.connectionsView()), /at-1|rt-1/);
  assert.deepEqual(C.chatgptTargets(cfg).map((t) => t.model.id), ['gpt-x']);
});

test('ChatGPT: requests in the Responses form, streamed text and tool calls', async () => {
  const target = C.chatgptTargets(cfg)[0];
  const call = { id: 'call_1', type: 'function', function: { name: 'find', arguments: '{}' } };
  const events = [
    { type: 'response.output_text.delta', delta: 'Hi' },
    { type: 'response.output_item.added', item: { type: 'function_call', id: 'fc', call_id: 'call_2', name: 'find' } },
    { type: 'response.function_call_arguments.delta', item_id: 'fc', delta: '{"a":1}' },
    { type: 'response.function_call_arguments.done', item_id: 'fc', arguments: '{"a":1}' },
    { type: 'response.completed', response: { usage: { input_tokens: 3, output_tokens: 2 } } },
  ];
  handler = () => new Response(events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
  const { events: stream } = await C.callChatgpt(target, { model: 'gpt-x', temperature: 1, messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'Q' }, { role: 'assistant', content: null, tool_calls: [call] }, { role: 'tool', tool_call_id: 'call_1', content: 'R' }], tools: [{ type: 'function', function: { name: 'find', description: 'd', parameters: {} } }] });
  const got = [];
  for await (const e of stream) got.push(e);
  assert.deepEqual(got.map((e) => e.t), ['text', 'tool_start', 'tool_args', 'usage', 'finish']);
  assert.equal(got[1].id, 'call_2');
  assert.equal(got.at(-1).reason, 'tool_calls');
  const body = JSON.parse(seen.at(-1).init.body);
  assert.equal(body.store, false);
  assert.equal(body.temperature, undefined);
  assert.equal(body.instructions, 'S');
  assert.deepEqual(body.input.map((i) => i.type), ['message', 'function_call', 'function_call_output']);
  assert.equal(body.input[1].namespace, body.tools[0].name);
  assert.equal(body.tools[0].type, 'namespace');

  handler = () => json({ error: { code: 'subscription_sharing_usage_limit_exceeded', message: 'x' } }, 429);
  await assert.rejects(C.callChatgpt(target, { model: 'gpt-x', messages: [] }), (e) => e.kind === 'quota' && /settings\/usage/.test(e.message));
  handler = () => new Response('data: {"type":"response.output_text.delta","delta":"cut"}\n\n');
  const cut = await C.callChatgpt(target, { model: 'gpt-x', messages: [] });
  await assert.rejects(async () => { for await (const e of cut.events) assert.ok(e); }, /ended the answer early/);
});

test('Yandex Disk: own client ID, code pasted by the user, renewal runs once, changes need a confirmation', async () => {
  await assert.rejects(C.connectionAction('start', { id: 'yandex' }), /client ID/);
  await C.connectionAction('app', { id: 'yandex', client_id: 'ya-id' });
  await C.connectionAction('start', { id: 'yandex' });
  assert.equal(view('yandex').input, true);
  let renewals = 0;
  handler = async (u, init) => {
    if (u.endsWith('/token')) {
      const form = new URLSearchParams(init.body);
      if (form.get('grant_type') === 'authorization_code') return json({ access_token: 'ya-1', refresh_token: 'yr-1', expires_in: 1 });
      assert.equal(form.get('refresh_token'), `yr-${renewals + 1}`, 'the newest refresh token is used');
      renewals++; await new Promise((r) => setTimeout(r, 30));
      return json({ access_token: 'ya-2', refresh_token: `yr-${renewals + 1}`, expires_in: renewals === 1 ? 1 : 3600 });
    }
    if (u.endsWith('/v1/disk')) return json({ user: { login: 'vasya' } });
    if (u.includes('/resources/upload')) return json({ href: 'https://upload.example/x' });
    if (u.includes('/resources?')) { assert.equal(init.headers.authorization, 'OAuth ya-2'); return json({ _embedded: { items: [{ path: 'disk:/a.txt', type: 'file' }] } }); }
    if (u === 'https://upload.example/x') { assert.equal(init.headers.authorization, undefined, 'the token stays with Yandex'); return new Response('', { status: 201 }); }
    throw new Error(`unexpected ${u}`);
  };
  await C.connectionAction('finish', { id: 'yandex', code: ' 1234567 ' });
  assert.equal(view('yandex').account, 'vasya');
  const list = await Promise.all([C.runConnectionTool('yadisk_list', {}), C.runConnectionTool('yadisk_list', { path: '/Docs' })]);
  assert.match(list[0], /a\.txt/);
  assert.equal(renewals, 2, 'one at sign-in, one for both lists together');
  assert.ok(C.connectionTools().some((t) => t.function.name === 'yadisk_write_file' && t.writes));
  await assert.rejects(C.runConnectionTool('yadisk_write_file', { path: '/a', content: 'x' }), /confirm/);
  assert.match(await C.runConnectionTool('yadisk_write_file', { path: '/a', content: 'x' }, true), /saved/);
  await assert.rejects(C.runConnectionTool('yadisk_create_folder', { path: '/workspace' }), /confirm/);
  assert.match(await C.runConnectionTool('yadisk_create_folder', { path: '/workspace' }, true), /workspace/);
  handler = () => json({ error: 'gone' }, 401);
  await assert.rejects(C.runConnectionTool('yadisk_list', {}));
  assert.equal(view('yandex').expired, true);
  assert.ok(!C.connectionTools().some((t) => t.service === 'yandex'));
});

test('GitHub: the code of the official app is shown, its token is taken over and used', { skip: process.platform === 'win32' }, async () => {
  const gh = path.join(HOME, 'gh');
  fs.writeFileSync(gh, `#!/bin/sh
if [ "$2" = token ]; then cat "$GH_CONFIG_DIR/t"; exit 0; fi
[ -z "$SOME_API_KEY" ] || exit 3
echo "! First copy your one-time code: AB12-CD34" >&2
echo "Open this URL to continue in your web browser: https://github.com/login/device" >&2
sleep 0.4; echo gho_secret > "$GH_CONFIG_DIR/t"
`, { mode: 0o755 });
  process.env.FREE_LLM_CLI_GITHUB = gh;
  process.env.SOME_API_KEY = 'x';
  handler = (u, init) => {
    assert.equal(init.headers.authorization, 'Bearer gho_secret');
    if (u.endsWith('/user')) return json({ login: 'octo' });
    if (u.includes('/contents/')) return new Response('hello');
    throw new Error(`unexpected ${u}`);
  };
  await C.connectionAction('start', { id: 'github', code: true });
  await waitFor(() => view('github').code === 'AB12-CD34');
  assert.equal(view('github').url, 'https://github.com/login/device');
  await waitFor(() => view('github').state === 'on');
  assert.equal(view('github').account, 'octo');
  assert.ok(!fs.existsSync(path.join(HOME, 'tools', 'github-login')), 'the plain copy of the token is deleted');
  assert.equal(await C.runConnectionTool('github_read_file', { repo: 'a/b', path: 'x y.md' }), 'hello');
  assert.match(seen.at(-1).url, /\/repos\/a\/b\/contents\/x%20y\.md$/);
  await assert.rejects(C.runConnectionTool('github_read_file', { repo: 'a/b', path: '../../user' }), /must not contain/);
  await assert.rejects(C.runConnectionTool('github_list_files', { repo: 'a/b/../../user' }), /owner\/name/);
  await C.connectionAction('disconnect', { id: 'github' });
  assert.equal(view('github').state, 'off');
  delete process.env.FREE_LLM_CLI_GITHUB;
});

test('a downloaded app with a wrong checksum is refused', async () => {
  handler = () => new Response('not the real one');
  await C.connectionAction('start', { id: 'github', code: true });
  await waitFor(() => view('github').error);
  assert.match(view('github').error, /checksum|no sign-in app/);
});

test('OpenRouter: the sign-in gives a provider key, kept with the others and removed on disconnect', async () => {
  await C.connectionAction('start', { id: 'openrouter' });
  const url = new URL(view('openrouter').url), q = url.searchParams;
  assert.equal(url.origin + url.pathname, 'https://openrouter.ai/auth');
  assert.equal(q.get('callback_url'), 'http://localhost:4123/auth/callback');
  assert.equal(q.get('client_id'), null);
  handler = (u, init) => {
    assert.equal(u, 'https://openrouter.ai/api/v1/auth/keys');
    const body = JSON.parse(init.body);
    assert.equal(crypto.createHash('sha256').update(body.code_verifier).digest('base64url'), q.get('code_challenge'));
    return json({ key: 'sk-or-1' });
  };
  assert.equal((await C.oauthCallback(new URLSearchParams({ state: q.get('state'), code: 'c' }))).ok, true);
  assert.equal(view('openrouter').state, 'on');
  assert.deepEqual(providerKeys(cfg, 'openrouter').map((k) => k.value), ['sk-or-1']);
  assert.doesNotMatch(fs.readFileSync(path.join(HOME, 'config.json'), 'utf8'), /sk-or-1/);
  await C.connectionAction('disconnect', { id: 'openrouter' });
  assert.equal(providerKeys(cfg, 'openrouter').length, 0);
  assert.equal(view('openrouter').state, 'off');
});

test('Hugging Face: public client, access renewed before a request, a dead sign-in takes its key along', async () => {
  const doc = JSON.parse(fs.readFileSync('site/oauth-client.json', 'utf8'));
  await C.connectionAction('start', { id: 'huggingface' });
  const q = new URL(view('huggingface').url).searchParams;
  assert.equal(q.get('client_id'), doc.client_id);
  assert.ok(doc.redirect_uris.includes(q.get('redirect_uri').replace(':4123', '')));
  assert.equal(q.get('scope'), doc.scope);
  let dead = false;
  handler = (u, init) => {
    if (u.endsWith('/oauth/userinfo')) return json({ preferred_username: 'hugger' });
    assert.ok(u.endsWith('/oauth/token'), u);
    const form = new URLSearchParams(init.body);
    if (form.get('grant_type') === 'authorization_code') return json({ access_token: 'hf-1', refresh_token: 'hr-1', expires_in: 61 });
    return dead ? json({ error: 'invalid_grant' }, 400) : json({ access_token: 'hf-2', refresh_token: 'hr-2', expires_in: 1 });
  };
  assert.equal((await C.oauthCallback(new URLSearchParams({ state: q.get('state'), code: 'c' }))).ok, true);
  assert.equal(view('huggingface').account, 'hugger');
  const key = providerKeys(cfg, 'huggingface-router')[0];
  assert.equal(key.value, 'hf-1');
  assert.ok(C.isShortLived(key.id));
  await new Promise((r) => setTimeout(r, 1100));
  const target = { provider: { slug: 'huggingface-router' }, key };
  await C.renewKey(target);
  assert.equal(target.key.value, 'hf-2');
  assert.equal(providerKeys(cfg, 'huggingface-router')[0].value, 'hf-2');
  dead = true;
  await assert.rejects(C.renewKey(target), (e) => e.kind === 'auth');
  assert.equal(view('huggingface').expired, true);
  assert.equal(providerKeys(cfg, 'huggingface-router').length, 0);
});

test('GitHub: a private app of the user, then a sign-in without a code; later one click', async () => {
  await C.connectionAction('start', { id: 'github' });
  const state = new URL(view('github').url).searchParams.get('state');
  assert.equal(view('github').url, `http://127.0.0.1:4123/auth/github?state=${state}`);
  assert.equal(C.githubForm('wrong'), null);
  const f = C.githubForm(state), manifest = JSON.parse(f.manifest);
  assert.equal(f.action, `https://github.com/settings/apps/new?state=${state}`);
  assert.equal(manifest.public, false);
  assert.deepEqual(manifest.callback_urls, ['http://127.0.0.1:4123/auth/callback']);
  assert.ok(manifest.name.length <= 34);
  let installed = 0;
  handler = (u, init) => {
    if (u.endsWith('/app-manifests/made/conversions')) return json({ client_id: 'Iv1', client_secret: 'shh', slug: 'ai-monster-x', pem: 'PEM' });
    if (u.endsWith('/login/oauth/access_token')) {
      const form = new URLSearchParams(init.body);
      assert.equal(form.get('client_secret'), 'shh');
      return form.get('code') === 'old' ? json({ error: 'bad_verification_code', error_description: 'The code is incorrect' }) : json({ access_token: 'ghu_1', refresh_token: 'ghr_1', expires_in: 28800 });
    }
    if (u.endsWith('/user')) return json({ login: 'octo' });
    if (u.includes('/user/installations')) return json({ total_count: installed });
    throw new Error(`unexpected ${u}`);
  };
  const back = (values) => C.oauthCallback(new URLSearchParams(values));
  const go = new URL((await back({ state, code: 'made' })).redirect);
  assert.equal(go.origin + go.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(go.searchParams.get('client_id'), 'Iv1');
  assert.equal((await back({ state, code: 'made' })).ok, false, 'a state works once');
  assert.deepEqual(await back({ state: go.searchParams.get('state'), code: 'c' }), { redirect: 'https://github.com/apps/ai-monster-x/installations/new' });
  assert.equal(view('github').account, 'octo');
  assert.equal((await back({ setup_action: 'install', installation_id: '1' })).ok, true);
  assert.doesNotMatch(JSON.stringify(C.connectionsView()), /shh|ghu_1/);
  assert.doesNotMatch(fs.readFileSync(path.join(HOME, 'connections.json'), 'utf8'), /shh|ghu_1/);

  const gitCalls = [];
  let blobNumber = 0, branchLookups = 0;
  handler = (u, init = {}) => {
    gitCalls.push({ url: u, method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null });
    if (u.endsWith('/git/ref/heads/aimonster/test') && !init.method) {
      branchLookups++;
      return branchLookups === 1 ? json({ message: 'not found' }, 404) : json({ object: { sha: 'new-head' } });
    }
    if (u.endsWith('/repos/octo/demo')) return json({ default_branch: 'main' });
    if (u.endsWith('/git/ref/heads/main')) return json({ object: { sha: 'base-head' } });
    if (u.endsWith('/git/refs') && init.method === 'POST') return json({ ref: 'refs/heads/aimonster/test' });
    if (u.endsWith('/git/commits/base-head')) return json({ sha: 'base-head', tree: { sha: 'base-tree' } });
    if (u.endsWith('/git/commits/new-head')) return json({ sha: 'new-head', tree: { sha: 'base-tree' } });
    if (u.endsWith('/git/blobs') && init.method === 'POST') return json({ sha: 'blob-' + (++blobNumber) });
    if (u.endsWith('/git/trees') && init.method === 'POST') {
      assert.equal(init.body ? JSON.parse(init.body).base_tree : null, 'base-tree');
      assert.equal(JSON.parse(init.body).tree.length, 2);
      return json({ sha: 'new-tree' });
    }
    if (u.endsWith('/git/commits') && init.method === 'POST') return json({ sha: 'final-commit', html_url: 'https://github.com/octo/demo/commit/final-commit' });
    if (u.endsWith('/git/refs/heads/aimonster/test') && init.method === 'PATCH') return json({ object: { sha: 'final-commit' } });
    throw new Error('unexpected GitHub workspace request ' + init.method + ' ' + u);
  };
  const committed = JSON.parse(await C.runConnectionTool('github_commit_files', {
    repo: 'octo/demo', branch: 'aimonster/test', message: 'Agent workspace update',
    files: [{ path: 'src/a.js', content: 'one' }, { path: 'README.md', content: 'two' }]
  }, true));
  assert.equal(committed.files, 2);
  assert.equal(committed.branch, 'aimonster/test');
  assert.match(committed.commit, /octo\/demo\/commit/);
  assert.equal(gitCalls.filter(x => x.url.endsWith('/git/commits') && x.method === 'POST').length, 1, 'one atomic commit for the whole workspace');
  await assert.rejects(C.runConnectionTool('github_commit_files', {
    repo: 'octo/demo', branch: 'aimonster/test', message: 'secret', files: [{ path: '.env', content: 'SECRET=x' }]
  }, true), /Secret and dependency files/);

  // The next assertions exercise the OAuth flow, so restore its own HTTP fixture
  // after the bulk-commit mock above.
  handler = (u, init = {}) => {
    if (u.endsWith('/login/oauth/access_token')) {
      const form = new URLSearchParams(init.body);
      return form.get('code') === 'old'
        ? json({ error: 'bad_verification_code', error_description: 'The code is incorrect' })
        : json({ access_token: 'ghu_1', refresh_token: 'ghr_1', expires_in: 28800 });
    }
    if (u.endsWith('/user')) return json({ login: 'octo' });
    if (u.includes('/user/installations')) return json({ total_count: installed });
    throw new Error('unexpected OAuth request ' + u);
  };

  await C.connectionAction('disconnect', { id: 'github' });
  installed = 1;
  await C.connectionAction('start', { id: 'github' });
  const again = new URL(view('github').url);
  assert.equal(again.pathname, '/login/oauth/authorize', 'the app is reused');
  assert.match((await back({ state: again.searchParams.get('state'), code: 'old' })).text, /incorrect/);
  await C.connectionAction('start', { id: 'github' });
  assert.equal((await back({ state: new URL(view('github').url).searchParams.get('state'), code: 'c' })).ok, true);
  await C.connectionAction('disconnect', { id: 'github' });
  C.initConnections(cfg, 4999);
  await C.connectionAction('start', { id: 'github' });
  assert.match(view('github').url, /4999\/auth\/github/, 'another port needs another app');
  await C.connectionAction('disconnect', { id: 'github' });
  C.initConnections(cfg, 4123);
});

test('names from before 1.9.0 keep working: folder, settings and command file', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'aimonster-old-'));
  const env = { PATH: process.env.PATH, HOME: home, USERPROFILE: home };
  const where = (extra = {}) => execFileSync(process.execPath, ['--input-type=module', '-e', "const c = await import('./router/src/config.js'); console.log(c.HOME, c.loadConfig().port)"], { env: { ...env, ...extra }, encoding: 'utf8' }).trim();
  assert.equal(where(), `${path.join(home, '.aimonster')} 4000`);
  fs.rmSync(path.join(home, '.aimonster'), { recursive: true, force: true });
  fs.mkdirSync(path.join(home, '.free-llm'));
  assert.equal(where({ FREE_LLM_PORT: '4001' }), `${path.join(home, '.free-llm')} 4001`);
  assert.equal(where({ FREE_LLM_PORT: '4001', AIMONSTER_PORT: '4002' }), `${path.join(home, '.free-llm')} 4002`);
  assert.match(execFileSync(process.execPath, ['router/bin/free-llm.js', '--version'], { env, encoding: 'utf8' }), /\d+\.\d+\.\d+/);
});
