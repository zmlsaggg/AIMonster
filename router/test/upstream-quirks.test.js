import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBody } from '../src/upstream.js';

function request(model, slug = 'experiential') {
  return buildBody({
    model,
    messages: [{ role: 'user', content: 'hello' }],
    temperature: 0.7,
    top_p: 0.8,
  }, {
    provider: { slug },
    model: { id: model },
  });
}

test('Experiential fixed-sampling Claude routes omit temperature and top_p', () => {
  const body = request('claude-opus-5');
  assert.equal('temperature' in body, false);
  assert.equal('top_p' in body, false);
});

test('other Experiential Claude routes do not send temperature and top_p together', () => {
  const body = request('claude-sonnet-4-5');
  assert.equal(body.temperature, 0.7);
  assert.equal('top_p' in body, false);
});

test('sampling parameters are untouched for other providers', () => {
  const body = request('claude-opus-5', 'another-provider');
  assert.equal(body.temperature, 0.7);
  assert.equal(body.top_p, 0.8);
});

test('AIHubMix recharge-required free quota errors classify as quota for 403 and embedded 200 JSON', async () => {
  const { classify } = await import('../src/upstream.js');
  const message = 'Sorry, to prevent abuse of free resources, accounts that have not been recharged can only try 10 times. You can increase the free quota after recharging.';
  assert.equal(classify(403, JSON.stringify({ error: { message } }), null, {}).kind, 'quota');
  assert.equal(classify(500, JSON.stringify({ error: { message } }), null, {}).kind, 'quota');
});
