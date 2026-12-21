import crypto from 'node:crypto';

export const FREELLMAPI_CATALOG_URL = 'https://api.freellmapi.co/v1/latest';
export const FREELLMPool_CATALOG_URL = 'https://raw.githubusercontent.com/0xzr/freellmpool/main/src/freellmpool/providers.toml';

const FREE_LLMAPI_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAq9yv4+3EeyMHKsfVYBhkcz1lYgIXSUeHNnN6tNgYX3k=
-----END PUBLIC KEY-----`;

const SAFE_MODEL_ID = /^[A-Za-z0-9@][A-Za-z0-9._:/@+-]{0,199}$/;
const RETIRED = (m) => m?.retired === true || m?.free === false || /^(retired|deprecated|removed|paid)$/i.test(String(m?.status || ''));

const FREE_LLMAPI_SLUGS = {
  google: 'google-ai-studio',
  groq: 'groq-cloud',
  cerebras: 'cerebras',
  electronhub: 'electronhub',
  experiential: 'experiential',
  bai: 'bai',
  anyapi: 'anyapi',
  powertokens: 'powertokens',
  tokenreply: 'tokenreply',
  radeon: 'amd-radeon-cloud-china',
  huggingface: 'huggingface-router',
  ollama: 'ollama-cloud',
  kilo: 'kilo-public-gateway',
  llm7: 'llm7-io',
  cloudflare: 'cloudflare-workers-ai',
  cohere: 'cohere',
  openrouter: 'openrouter',
  mistral: 'mistral-ai',
  nvidia: 'nvidia-nim',
  zhipu: 'z-ai',
  modelscope: 'modelscope',
  ovh: 'ovh-ai',
  requesty: 'requesty',
  aion: 'aion-labs',
  cheapllm: 'cheapllm',
  llmkiwi: 'llm-kiwi',
  opencode: 'opencode-zen',
  pollinations: 'pollinations-ai',
  siliconflow: 'siliconflow',
  routeway: 'routeway',
  bazaarlink: 'bazaarlink',
  ainative: 'ainative',
  vaaya: 'vaaya',
  orcarouter: 'orcarouter',
  unorouter: 'unorouter',
  xkiro: 'xkiro',
  qianfan: 'baidu-qianfan',
  volcengine: 'volcengine',
  longcat: 'longcat',
  xfyun: 'iflytek-spark',
  aihorde: 'ai-horde',
};

const POOL_SLUGS = {
  llm7: 'llm7-io',
  kilo: 'kilo-public-gateway',
  ollama: 'ollama-cloud',
  huggingface: 'huggingface-router',
  ovh: 'ovh-ai',
  groq: 'groq-cloud',
  cloudflare: 'cloudflare-workers-ai',
  cohere: 'cohere',
  modelscope: 'modelscope',
  openrouter: 'openrouter',
  requesty: 'requesty',
  nvidia: 'nvidia-nim',
  vaaya: 'vaaya',
  zhipu: 'z-ai',
  siliconflow: 'siliconflow',
  aion: 'aion-labs',
  cerebras: 'cerebras',
  vercel: 'vercel-ai-gateway',
  gemini: 'google-ai-studio',
  mistral: 'mistral-ai',
  sambanova: 'sambanova',
};
function canonicalBase(provider) {
  const value = provider?.openai_base_url || provider?.base_url;
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '').toLowerCase() : '';
}

function providerIndexes(providers) {
  const bySlug = new Map();
  const byBase = new Map();
  for (const p of providers) {
    if (p?.slug) bySlug.set(String(p.slug).toLowerCase(), p);
    const base = canonicalBase(p);
    if (base && !byBase.has(base)) byBase.set(base, p);
  }
  return { bySlug, byBase };
}

function mergeProviderRows(providers, incoming, { allowDifferentSlug = true } = {}) {
  if (!incoming || typeof incoming.slug !== 'string' || !incoming.slug) return null;
  const { bySlug, byBase } = providerIndexes(providers);
  const localBase = canonicalBase(incoming);
  let target = bySlug.get(incoming.slug.toLowerCase());
  if (target && localBase && canonicalBase(target) && canonicalBase(target) !== localBase) {
    // A provider slug may have been repointed upstream. Never mix model IDs
    // from a different endpoint into the authoritative endpoint.
    return target;
  }
  if (!target && allowDifferentSlug && localBase) target = byBase.get(localBase);
  if (!target) {
    const added = structuredClone(incoming);
    added.models = Array.isArray(added.models) ? added.models : [];
    providers.push(added);
    return added;
  }

  const modelMap = new Map((target.models || []).filter(m => m?.id).map(m => [String(m.id), m]));
  for (const model of incoming.models || []) {
    if (!model?.id || RETIRED(model)) continue;
    const id = String(model.id);
    const existing = modelMap.get(id);
    if (existing) {
      // The primary Free-LLM record wins. A supplement only fills genuinely
      // absent fields such as documented context or rate limits.
      for (const [key, value] of Object.entries(model)) {
        if (existing[key] === undefined || existing[key] === null) existing[key] = value;
      }
      continue;
    }
    target.models ||= [];
    target.models.push(structuredClone(model));
    modelMap.set(id, target.models.at(-1));
  }
  return target;
}

function readTomlValue(raw) {
  const s = String(raw || '').trim().replace(/\s+#.*$/, '');
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if (s.startsWith('"')) {
    try { return JSON.parse(s.slice(0, s.lastIndexOf('"') + 1)); } catch { return null; }
  }
  return null;
}

/**
 * Parse only the bounded subset of freellmpool's public TOML catalog that
 * describes providers and model rows. Remote URLs and auth settings are never
 * imported; they are used only to match an endpoint already in our allowlist.
 */
export function parseFreellmpoolToml(text) {
  if (typeof text !== 'string' || text.length > 512 * 1024) return [];
  const blocks = text.split(/(?=^\[\[provider\]\]\s*$)/m).filter(x => /^\[\[provider\]\]/.test(x));
  const result = [];
  for (const block of blocks) {
    const get = (name) => {
      const match = block.match(new RegExp('^\\s*' + name + '\\s*=\\s*(.*)$', 'm'));
      return match ? readTomlValue(match[1]) : null;
    };
    const id = get('id');
    const baseUrl = get('base_url');
    if (typeof id !== 'string' || typeof baseUrl !== 'string' || !/^https:\/\//i.test(baseUrl)) continue;
    const modelBlock = block.match(/^\s*models\s*=\s*\[([\s\S]*?)^\s*\]/m)?.[1] || '';
    const models = [];
    for (const item of modelBlock.matchAll(/\{([^{}]*)\}/g)) {
      const fields = {};
      for (const line of item[1].split(/,\s*(?=[a-z_]+\s*=)/i)) {
        const kv = line.match(/^\s*([a-z_]+)\s*=\s*([\s\S]*?)\s*$/i);
        if (kv) fields[kv[1]] = readTomlValue(kv[2]);
      }
      const name = fields.name;
      if (typeof name !== 'string' || !SAFE_MODEL_ID.test(name)) continue;
      if (fields.enabled === false || fields.auto === false) continue;
      models.push({
        id: name,
        name,
        key: name,
        kind: 'chat',
        free: true,
        source: 'freellmpool',
        ...(Number.isInteger(fields.context) && fields.context > 0 ? { context_tokens: fields.context } : {}),
        ...(Number.isInteger(fields.rpd) && fields.rpd > 0 ? { rpd: fields.rpd } : {}),
      });
    }
    result.push({ id, baseUrl: baseUrl.replace(/\/+$/, ''), models });
  }
  return result;
}

export function verifyFreeLlmApiCatalog(bytes, signature, publicKey = FREE_LLMAPI_PUBLIC_KEY) {
  const body = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (!signature || typeof signature !== 'string') throw new Error('FreeLLMAPI catalog has no x-catalog-signature header');
  if (body.length > 12 * 1024 * 1024) throw new Error('FreeLLMAPI catalog exceeds the 12 MiB safety limit');
  let key;
  try { key = crypto.createPublicKey(publicKey); } catch { throw new Error('FreeLLMAPI catalog public key is invalid'); }
  const sig = Buffer.from(signature, 'base64');
  if (!sig.length || !crypto.verify(null, body, key, sig)) throw new Error('FreeLLMAPI catalog signature verification failed');
  let payload;
  try { payload = JSON.parse(body.toString('utf8')); } catch { throw new Error('FreeLLMAPI catalog is not valid JSON'); }
  if (!payload || typeof payload.version !== 'string' || !Array.isArray(payload.models)) {
    throw new Error('FreeLLMAPI catalog has an unexpected schema');
  }
  if (payload.tier !== 'live' && payload.tier !== 'monthly') throw new Error('FreeLLMAPI catalog has an unknown tier');
  return payload;
}

function mergeFreeLlmApiModels(providers, payload) {
  if (!payload || !Array.isArray(payload.models)) return { added: 0, enriched: 0, skipped: 0 };
  const indexes = providerIndexes(providers);
  let added = 0, enriched = 0, skipped = 0;
  for (const row of payload.models) {
    if (!row || row.enabled !== true || (row.modality && row.modality !== 'text')) { skipped++; continue; }
    if (typeof row.modelId !== 'string' || !SAFE_MODEL_ID.test(row.modelId) || typeof row.platform !== 'string') { skipped++; continue; }
    const slug = FREE_LLMAPI_SLUGS[row.platform.toLowerCase()] || row.platform.toLowerCase();
    const provider = indexes.bySlug.get(slug);
    if (!provider) { skipped++; continue; }
    provider.models ||= [];
    const existing = provider.models.find(m => m?.id === row.modelId);
    const limits = row.limits && typeof row.limits === 'object' ? row.limits : {};
    const incoming = {
      id: row.modelId,
      name: typeof row.displayName === 'string' && row.displayName ? row.displayName : row.modelId,
      key: row.modelId,
      kind: 'chat',
      source: 'freellmapi',
      ...(Number.isInteger(row.contextWindow) && row.contextWindow > 0 ? { context_tokens: row.contextWindow } : {}),
      ...(typeof row.supportsVision === 'boolean' ? { vision: row.supportsVision } : {}),
      ...(typeof row.supportsTools === 'boolean' ? { tools: row.supportsTools } : {}),
      ...(['rpm', 'rpd', 'tpm', 'tpd'].filter(k => Number.isInteger(limits[k]) && limits[k] >= 0)
        .reduce((out, key) => ({ ...out, [key]: limits[key] }), {})),
    };
    if (existing) {
      let changed = false;
      for (const [key, value] of Object.entries(incoming)) {
        if (existing[key] === undefined || existing[key] === null) {
          existing[key] = value;
          changed = true;
        }
      }
      if (changed) enriched++;
    } else {
      provider.models.push(incoming);
      added++;
    }
  }
  return { added, enriched, skipped };
}

/**
 * Merge first-party fork additions, active freellmpool routes, and verified
 * FreeLLMAPI rows into the primary Free-LLM catalog. Primary rows always win.
 */
export function mergeCatalogSources(primary, { local = null, poolText = '', freeLlmApi = null } = {}) {
  const merged = structuredClone(primary);
  merged.providers = Array.isArray(merged.providers) ? merged.providers : [];
  const counts = { localProviders: 0, poolModels: 0, freeLlmApiModels: 0, freeLlmApiEnriched: 0, freeLlmApiSkipped: 0 };

  for (const provider of local?.providers || []) {
    const before = merged.providers.length;
    mergeProviderRows(merged.providers, provider);
    if (merged.providers.length > before) counts.localProviders++;
  }

  const poolProviders = parseFreellmpoolToml(poolText);
  for (const source of poolProviders) {
    const slug = POOL_SLUGS[source.id] || source.id;
    const provider = merged.providers.find(p => p.slug === slug);
    if (!provider || !source.models.length) continue;
    const poolBase = source.id === 'kilo' ? 'https://api.kilo.ai/api/gateway/v1' : source.baseUrl;
    if (canonicalBase(provider) !== poolBase.toLowerCase().replace(/\/+$/, '')) continue;
    const before = (provider.models || []).length;
    mergeProviderRows([provider], { ...provider, slug, models: source.models });
    counts.poolModels += (provider.models || []).length - before;
  }

  if (freeLlmApi) {
    const result = mergeFreeLlmApiModels(merged.providers, freeLlmApi);
    counts.freeLlmApiModels = result.added;
    counts.freeLlmApiEnriched = result.enriched;
    counts.freeLlmApiSkipped = result.skipped;
    merged.free_llmapi_version = freeLlmApi.version;
    merged.free_llmapi_tier = freeLlmApi.tier;
  }
  const poolTotal = merged.providers.reduce((sum, p) => sum + (p.models || []).filter(m => m?.source === 'freellmpool').length, 0);
  const apiTotal = merged.providers.reduce((sum, p) => sum + (p.models || []).filter(m => m?.source === 'freellmapi').length, 0);
  merged.supplemental_sources = {
    ...(merged.supplemental_sources || {}),
    freellmpool_models: poolTotal,
    freellmapi_version: freeLlmApi?.version || merged.free_llmapi_version || null,
    freellmapi_models: apiTotal,
    freellmapi_enriched: counts.freeLlmApiEnriched || merged.supplemental_sources?.freellmapi_enriched || 0,
  };
  merged.supplemental_version = [
    merged.free_llmapi_version || 'no-freellmapi-feed',
    poolTotal,
    apiTotal,
    merged.providers.length,
  ].join(':');
  return { catalog: merged, counts };
}
