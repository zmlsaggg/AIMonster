import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.FREE_LLM_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'free-monster-quota-'));
process.env.FREE_LLM_NO_ENV_IMPORT = '1';
const state = await import('../src/state.js');
const { rankTargets, PROFILES } = await import('../src/router.js');

test('auto:quota is a supported profile', () => {
  assert.ok(PROFILES['auto:quota']);
});

test('auto:quota prefers the key with more remaining requests', () => {
  state.recordRateHeaders('alpha', 'nearly-empty', new Headers({
    'x-ratelimit-remaining-requests': '5',
    'x-ratelimit-limit-requests': '100',
  }));
  state.recordRateHeaders('beta', 'healthy', new Headers({
    'x-ratelimit-remaining-requests': '90',
    'x-ratelimit-limit-requests': '100',
  }));
  const targets = [
    { id: 'alpha/model#nearly-empty', provider: { slug: 'alpha' }, model: { id: 'model', quality: 80, coding: 80, rpd: null }, key: { id: 'nearly-empty', value: 'a', anonymous: false } },
    { id: 'beta/model#healthy', provider: { slug: 'beta' }, model: { id: 'model', quality: 80, coding: 80, rpd: null }, key: { id: 'healthy', value: 'b', anonymous: false } },
  ];
  const ranked = rankTargets(targets, { profile: 'auto:quota' }, { strategy: 'balanced', chain: [] }, {
    _promptTokens: 10,
    _hasTools: false,
    _hasImages: false,
  });
  assert.equal(ranked[0].key.id, 'healthy');
});

test('static daily quota is used when no rate-limit headers have been observed', () => {
  const target = {
    id: 'daily/model#key',
    provider: { slug: 'daily-provider' },
    model: { id: 'model', quality: 80, coding: 80, rpd: 10 },
    key: { id: 'key', value: 'k', anonymous: false },
  };
  // No prior usage means the static quota has full headroom and remains routable.
  const ranked = rankTargets([target], { profile: 'auto:quota' }, { strategy: 'balanced', chain: [] }, {
    _promptTokens: 10,
    _hasTools: false,
    _hasImages: false,
  });
  assert.equal(ranked[0], target);
});

test('auto:quota compares remaining token budgets when providers report them', () => {
  state.recordRateHeaders('token-low', 'key', new Headers({
    'x-ratelimit-remaining-requests': '90',
    'x-ratelimit-limit-requests': '100',
    'x-ratelimit-remaining-tokens': '100',
    'x-ratelimit-limit-tokens': '10000',
  }));
  state.recordRateHeaders('token-high', 'key', new Headers({
    'x-ratelimit-remaining-requests': '90',
    'x-ratelimit-limit-requests': '100',
    'x-ratelimit-remaining-tokens': '9000',
    'x-ratelimit-limit-tokens': '10000',
  }));
  const targets = [
    { id: 'token-low/model#key', provider: { slug: 'token-low' }, model: { id: 'model', quality: 80, coding: 80 }, key: { id: 'key', value: 'a', anonymous: false } },
    { id: 'token-high/model#key', provider: { slug: 'token-high' }, model: { id: 'model', quality: 80, coding: 80 }, key: { id: 'key', value: 'b', anonymous: false } },
  ];
  const ranked = rankTargets(targets, { profile: 'auto:quota' }, { strategy: 'balanced', chain: [] }, {
    _promptTokens: 10,
    _hasTools: false,
    _hasImages: false,
  });
  assert.equal(ranked[0].provider.slug, 'token-high');
});

test('auto:quota uses static TPD metadata and locally recorded token usage', () => {
  state.recordSuccess('token-spent', 'model', 'key', { latency: 1000, ttft: 100, tokensIn: 80, tokensOut: 20 });
  const targets = [
    { id: 'token-spent/model#key', provider: { slug: 'token-spent' }, model: { id: 'model', quality: 80, coding: 80, tpd: 100 }, key: { id: 'key', value: 'a', anonymous: false } },
    { id: 'token-available/model#key', provider: { slug: 'token-available' }, model: { id: 'model', quality: 80, coding: 80, tpd: 1000 }, key: { id: 'key', value: 'b', anonymous: false } },
  ];
  const ranked = rankTargets(targets, { profile: 'auto:quota' }, { strategy: 'balanced', chain: [] }, {
    _promptTokens: 10,
    _hasTools: false,
    _hasImages: false,
  });
  assert.equal(ranked[0].provider.slug, 'token-available');
});

test('provider quota exhaustion blocks all models using the same API key', () => {
  state.recordFailure('quota-provider', 'model-a', 'shared-key', 'quota', {
    message: 'account has not been recharged; only try 10 times',
  });
  const blocked = state.unavailableInfo('quota-provider', 'model-b', 'shared-key');
  assert.equal(blocked?.kind, 'rate_limit');
  assert.ok(blocked?.until > Date.now());
});
