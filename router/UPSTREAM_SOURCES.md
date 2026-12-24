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

### Free-LLM upstream
- Repository: https://github.com/nejib1/Free-LLM
- Its primary catalog remains the source of truth. FreeAIMonster-only providers are maintained in `catalog.local.json` so they survive upstream refreshes without overwriting primary metadata.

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
