# Upstream integrations and provenance

FreeAIMonster keeps its own router behaviour, configuration model and UI. These integrations add provider/model metadata and independently implemented routing behaviour only; they do not import upstream dashboards, CSS, icons, artwork, names for this project, or branding.

## Catalog sources

### FreeLLMAPI
- Repository: https://github.com/tashfeenahmed/freellmapi
- License: MIT.
- Feed: https://api.freellmapi.co/v1/latest
- The response body is accepted only when its Ed25519 `x-catalog-signature` verifies against the published feed public key.
- Only enabled text-model rows from a valid `live` or `monthly` feed are eligible. Model IDs, context windows, declared tool/vision support and published RPM/RPD/TPM/TPD values are merged.
- Provider slugs are mapped through an explicit allowlist. Unknown platforms and unsigned/invalid feed responses are ignored.
- Provider-specific protocols that the router does not implement (for example the Sail background Responses workflow and Puter driver calls) are not imported as chat-completion endpoints.

### freellmpool
- Repository: https://github.com/0xzr/freellmpool
- License: MIT.
- Source: `src/freellmpool/providers.toml`.
- Only model rows with both `enabled=true` (or the TOML default) and `auto=true` (or the TOML default) are imported.
- Provider IDs are mapped to a fixed local slug and must match the expected canonical API base URL. Arbitrary endpoints, authentication settings, environment-variable names and credentials from the remote TOML are never imported.
- The bundled `catalog.local.json` contains a bootstrap snapshot. The runtime refreshes the source during normal catalog refreshes and caches it locally for offline fallback.
- `rpd=0` means that the upstream does not publish a reliable daily request count; it is not interpreted as unlimited quota.

### awesome-free-ai-coding and free-llm-api-hub
- Repositories: https://github.com/mvalentsev/awesome-free-ai-coding (MIT) and https://github.com/pacocartones/free-llm-api-hub (MIT code, see its `LICENSES/`).
- Imported into `catalog.local.json` on 2026-12-24: endpoint, exact model IDs and published limits of services that are OpenAI-compatible, need no card and had a recent check without failures. Services that need a prepaid balance, and models labelled uncensored or abliterated, were left out.
- `verified: true` is set only where the provider's own model list or free-tier page was read on that date. BlockRun's models come from https://blockrun.ai/free.

### open-free-llm-api/awesome-freellm-apis
- Repository: https://github.com/open-free-llm-api/awesome-freellm-apis. Its daily status feed records provider availability, free model counts, verified API protocols and endpoint URLs.
- Imported Kilo Code (`https://api.kilo.ai/api/gateway`) as a distinct OpenAI-compatible route with five explicitly listed free chat models. The catalog lists no credit card requirement and 200 requests/hour on the visible free routes. The legacy `api.kilo.ai/api/gateway` route is kept key-authenticated rather than assuming that anonymous access on Kilo's newer gateway host also applies to it.
- The other entries from this directory were checked against existing slugs and base URLs. Existing providers such as NVIDIA, ModelScope, OpenRouter, Cloudflare Workers AI, LLM7, Agnes AI, Gonka Broker, Chutes and Glhf were not duplicated; alternate slugs with the same endpoint were not added.

### freellms/awesome-freellm-apis
- Repository: https://github.com/freellms/awesome-freellm-apis (MIT). Machine-readable provider and model lists under `data/providers.json` and `data/models.json`.
- Imported on 2026-12-25: OpenCode Zen (`https://opencode.ai/zen/v1`), Chutes.ai (`https://llm.chutes.ai/v1`), and Glhf.chat (`https://glhf.chat/api/openai/v1`). Only records marked `free_tier_listing=true` are eligible; model modality details and upstream verification flags are retained, and the OpenCode Zen Chat Completions test model is included.
- Model-level upstream verification is preserved. Chutes.ai remains marked unverified/preview; OpenCode and Glhf use the upstream's published endpoint checks. OVHcloud free model rows are merged into the existing `ovh-ai` endpoint rather than creating a duplicate provider.
- The upstream feed is a discovery source, not a guarantee of uptime or permanently unchanged limits. Recheck its daily-updated catalog before relying on an entry.

### Free-LLM upstream
- Repository: https://github.com/nejib1/Free-LLM
- Its primary catalog remains the source of truth. FreeAIMonster-only providers are maintained in `catalog.local.json` so they survive upstream refreshes without overwriting primary metadata.

### CLōD
- Official model catalog: https://app.clod.io/models; API documentation: https://app.clod.io/docs.
- OpenAI-compatible endpoint: `https://api.clod.io/v1`. A free account and a user-created API key are required.
- Imported only the three text models explicitly marked Free in the official catalog on 2026-12-24: `clod/trinity-mini`, `clod/gemma-4-31b-it`, and `clod/qwen3p5-9b`.
- Published free allowance is shared across a team and across free text models: 50 requests and 200,000 tokens per day. Requests over 8,000 input tokens or with a maximum output above 2,000 tokens are billed as normal; they are not covered by the free allowance. The catalog marks this as rate-limited free, not unlimited. The free model list and quotas may change upstream.

### Self-hosted gateway compatibility
The projects below are gateway software, not free hosted API accounts by themselves. AI Monster can connect to a running OpenAI-compatible instance through Settings → Custom API by using its base URL and the user's own key:
- LiteLLM: https://github.com/BerriAI/litellm
- New API: https://github.com/QuantumNous/new-api
- Portkey Gateway: https://github.com/Portkey-AI/gateway
- OmniRoute: https://github.com/gaurav-chakraborty/OmniRoute
- 9RouterX: https://github.com/yanstd888/9routerx
- freellmpool: https://github.com/0xzr/freellmpool
- FreeLLMAPI: https://github.com/tashfeenahmed/freellmapi
- Free-LLM catalog/router: https://github.com/nejib1/Free-LLM
- Free LLM Gateway: https://github.com/MrFadiAi/free-llm-gateway
- Free LLM Proxy Router: https://github.com/kaiser-data/free-llm-proxy-router
- LLM API pool: https://github.com/GFardad/llm-apipool
- free-llm-router: https://github.com/itsPremkumar/free-llm-router
- free-llm-api-router: https://github.com/setan21/free-llm-api-router
- Puter account pool: https://github.com/Parithosh-Varma/puter-pool
- New API: https://github.com/QuantumNous/new-api
- One API: https://github.com/songquanpeng/one-api
- Bifrost: https://github.com/maximhq/bifrost
- Respan Gateway: https://github.com/respanai/respan-gateway

A gateway only exposes whichever credentials and upstream routes its operator configured. It is not marked as a built-in free provider until a concrete, compatible endpoint and its model/free-tier metadata can be verified.

## Routing behaviour

### `auto:quota`
A separate profile ranks routes using the smallest available headroom across provider-reported remaining requests/tokens and published model RPD/TPD limits. It uses locally observed usage as a soft tie-breaker when no quota is published. Unknown quotas are never presented as guaranteed capacity. Existing `auto:spread`, `auto:fusion`, sticky sessions and normal failover remain intact.

### Experiential Labs request compatibility
A small provider-specific sampling-parameter compatibility rule is implemented independently from the public behaviour notes in FreeLLMAPI. It removes unsupported Claude sampling combinations only for the Experiential endpoint; it does not affect other providers.

## Referenced projects not copied

- FeirRouter (MIT): https://github.com/Golopmoui3/FeirRouter. Used only as a feature-discovery reference. Its README describes a combination of other projects, including Free Claude Code, so its implementation was not copied.
- OmniRoute: used only as a feature-discovery reference for quota-aware scheduling. No source code, assets or UI were copied.
- Free Claude Code: https://github.com/Alishahryar1/free-claude-code is marked `AGPL-3.0-only`. No source code, assets or derived implementation files from that repository are included here. General interoperability concepts are implemented independently.

- **AnyModel** (anymodel.org): endpoint and model IDs from its public model page, read 2026-12-24. Paid per token; marked `explicit_only`, so `auto` never picks it.


### Retired or unavailable sources
- GitHub Models is not imported: GitHub retired its playground, model catalog, inference API and BYOK on 2026-07-30. Official notice: https://docs.github.com/en/github-models.
- A repository that combines upstream keys or runs a local proxy does not automatically grant AI Monster a public endpoint. Users must deploy it themselves and supply the endpoint/key through Custom API.
