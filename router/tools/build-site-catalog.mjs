// Rebuild site/data/providers.json from the router's bundled catalogs, so the website and
// localhost:4000 list the same providers: npm run sync-site-data
import fs from 'node:fs';
import { mergeCatalogSources } from '../src/catalog-sources.js';
import { flaggedRetired } from '../src/catalog.js';

const read = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'));
const primary = read('../catalog.snapshot.json');
const local = read('../catalog.local.json');
const { catalog } = mergeCatalogSources(primary, { local });
const providers = catalog.providers
  .map((p) => ({ ...p, models: (p.models || []).filter((m) => m.id && !flaggedRetired(m)) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
const data = {
  name: 'AI Monster Provider Directory',
  description: 'Free and trial LLM API providers with model metadata, built from the router catalogs.',
  source: 'https://github.com/zmlsaggg/AIMonster/blob/main/router/UPSTREAM_SOURCES.md',
  license: 'MIT',
  schema_version: 2,
  updated_at: [primary.updated_at, local.generated_at].map((d) => new Date(d).toISOString()).sort().at(-1),
  provider_count: providers.length,
  model_count: providers.reduce((n, p) => n + p.models.length, 0),
  attribution: 'Free-LLM open catalog (MIT) and the lists named in UPSTREAM_SOURCES.md',
  providers,
};
fs.writeFileSync(new URL('../../site/data/providers.json', import.meta.url), JSON.stringify(data) + '\n');
console.log(`${data.provider_count} providers / ${data.model_count} models`);
