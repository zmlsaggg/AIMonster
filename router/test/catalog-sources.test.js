import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import {
  parseFreellmpoolToml,
  verifyFreeLlmApiCatalog,
  mergeCatalogSources,
} from '../src/catalog-sources.js';

test('freellmpool imports only enabled automatic model routes', () => {
  const toml = `[[provider]]
id = "llm7"
label = "LLM7"
base_url = "https://api.llm7.io/v1"
models = [
  { name = "default", rpd = 60 },
  { name = "fast", rpd = 60 },
  { name = "disabled", enabled = false },
  { name = "pin-only", auto = false },
  { name = "bad model id", rpd = 1 },
]
`;
  const providers = parseFreellmpoolToml(toml);
  assert.equal(providers.length, 1);
  assert.equal(providers[0].id, 'llm7');
  assert.equal(providers[0].models.length, 2);
  assert.deepEqual(providers[0].models.map(m => m.id), ['default', 'fast']);
  assert.equal(providers[0].models[0].rpd, 60);
  assert.equal(providers[0].models[0].source, 'freellmpool');
});

test('FreeLLMAPI feed requires a valid Ed25519 signature', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const bytes = Buffer.from(JSON.stringify({
    version: 'test-1',
    tier: 'monthly',
    models: [{ platform: 'llm7', modelId: 'default', enabled: true }],
  }));
  const signature = sign(null, bytes, privateKey).toString('base64');
  const parsed = verifyFreeLlmApiCatalog(bytes, signature, publicKey.export({ type: 'spki', format: 'pem' }));
  assert.equal(parsed.version, 'test-1');
  assert.throws(() => verifyFreeLlmApiCatalog(Buffer.from(bytes.toString() + ' '), signature, publicKey.export({ type: 'spki', format: 'pem' })), /signature verification failed/);
  assert.throws(() => verifyFreeLlmApiCatalog(bytes, '', publicKey.export({ type: 'spki', format: 'pem' })), /no x-catalog-signature/);
});

test('supplemental merge preserves primary rows and adds no provider/model duplicates', () => {
  const primary = {
    schema_version: 2,
    providers: [{
      slug: 'alpha',
      name: 'Primary Alpha',
      base_url: 'https://alpha.example/v1',
      openai_base_url: 'https://alpha.example/v1',
      models: [{ id: 'existing', name: 'Primary model' }],
    }],
  };
  const local = {
    providers: [
      {
        slug: 'alpha',
        name: 'Local Alpha duplicate',
        base_url: 'https://alpha.example/v1',
        openai_base_url: 'https://alpha.example/v1',
        models: [{ id: 'existing', name: 'Must not replace' }, { id: 'local-only', name: 'Local only' }],
      },
      {
        slug: 'llm7-io',
        name: 'LLM7.io',
        base_url: 'https://api.llm7.io/v1',
        openai_base_url: 'https://api.llm7.io/v1',
        models: [],
      },
    ],
  };
  const poolText = `[[provider]]
id = "llm7"
label = "LLM7"
base_url = "https://api.llm7.io/v1"
models = [
  { name = "default", rpd = 60 },
  { name = "pin-only", auto = false },
]
`;
  const api = {
    version: 'catalog-1',
    tier: 'monthly',
    models: [
      { platform: 'llm7', modelId: 'api-model', displayName: 'API model', enabled: true, modality: 'text', contextWindow: 128000, supportsTools: true, limits: { rpd: 80 } },
      { platform: 'llm7', modelId: 'disabled-model', enabled: false, modality: 'text' },
      { platform: 'llm7', modelId: 'image-model', enabled: true, modality: 'image' },
    ],
  };
  const { catalog, counts } = mergeCatalogSources(primary, { local, poolText, freeLlmApi: api });
  assert.equal(catalog.providers.length, 2, 'same endpoint/slug must not create another provider');
  const alpha = catalog.providers.find(p => p.slug === 'alpha');
  assert.equal(alpha.name, 'Primary Alpha');
  assert.equal(alpha.models.length, 2);
  assert.equal(alpha.models[0].name, 'Primary model');
  const llm7 = catalog.providers.find(p => p.slug === 'llm7-io');
  assert.deepEqual(llm7.models.map(m => m.id).sort(), ['api-model', 'default']);
  assert.equal(llm7.models.find(m => m.id === 'api-model').rpd, 80);
  assert.equal(llm7.models.find(m => m.id === 'default').rpd, 60);
  assert.equal(counts.localProviders, 1);
  assert.equal(counts.poolModels, 1);
  assert.equal(counts.freeLlmApiModels, 1);
  assert.equal(catalog.supplemental_sources.freellmpool_models, 1);
  assert.equal(catalog.supplemental_sources.freellmapi_models, 1);
});
