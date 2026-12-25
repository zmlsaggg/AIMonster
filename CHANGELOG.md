# Changelog

All notable changes to **AI Monster** are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the router follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Changes to the provider directory (new providers, ended free tiers, models added
or removed) are not listed here: see the live [directory changelog](https://free-llm.com/changelog)
and the monthly [`data-YYYY.MM` releases](https://github.com/nejib1/Free-LLM/releases).

## [Unreleased]

## [1.13.0] - 2026-12-25

### Added
- **Plugins page**, like a plugin directory: 94 connectors, skills and local MCP servers, most popular first, with search, tags, a *Popular / All / Added* switch and a details window. *Add* keeps a plugin in *My plugins* in the chat menu, one click from its page. Google Drive, Google Docs, Google Sheets and Vercel are marked *Built in* because the router signs in to them itself; everything else is a shortcut to its own page, where the account is connected.
- The same directory in the router dashboard, from one shared catalog file.
- **Chats in the sidebar became *Recent***: the last 15 chats, *Show all chats*, a chevron to hide the list and a pencil for a new chat.
- Sorting by date, size (messages and files) or name, in both directions; bulk selection with archive and delete; pin a chat to the top; archive with an *Archive* tab on the Chats page; rename; and **branch a chat** from any answer into a new one.
- A three-dot menu on every chat row, on the Chats page and in the sidebar.

### Changed
- The dashboard says *Recent* and *Plugins* instead of *Chats* and *Connections*; existing translations follow.

## [1.12.0] - 2026-12-24

### Added
- **Provider keys stay the same on the website and in the router.** After *Connect* (all keys are selected, *Select all* included), a key added or removed on one side follows on the other. Only a website you allowed gets them, only from this computer; *Connections* lists these websites and stops the sharing.
- The website remembers the connection to the local server until you press *Disconnect*.
- **An installed update starts by itself** when nobody has used the router for two minutes, or with *Restart now*. Before, the old version kept running until the next manual start, and with it the GitHub sign-in with a code.
- Provider AnyModel. It costs money after the starting tokens, so `auto` never uses it: pick its model by name.

### Changed
- The GitHub sign-in with a code is only offered after a failed sign-in. The website says when the running router is too old for the new one.

## [1.11.0] - 2026-12-24

### Added
- **Sign in to OpenRouter and Hugging Face** instead of copying a key: *Connections* or the provider's row in *Providers*. OpenRouter also works on the website without the router. The access of Hugging Face is renewed by the router.
- One click opens the page of the service; there is no second link to press.

### Changed
- **GitHub sign-in without a code.** The first time, GitHub creates a small private app in your own account (GitHub requires an app with a secret, and a secret inside a public program would not be one) and asks which repositories it may use. After that, signing in is one click. The sign-in with a code is still there: *Use a code instead*. An existing GitHub connection keeps working.
- The Claude row explains what Anthropic's official sign-in can and cannot do.

## [1.10.0] - 2026-12-24

### Added
- **Automatic updates.** A router installed with the installer checks our GitHub releases at the start and every half hour, verifies the checksum of a new version, installs it, and asks you in the dashboard to close and open AI Monster again. Other installs show the command to run. Settings → *Update automatically* turns the check off (or `AIMONSTER_NO_UPDATE_CHECK=1`).
- Website: a page that stays open notices a new version within a few minutes and offers to reload. Every deployment gets its own build number.

### Changed
- The menu icons are the same on the website and in the dashboard.

### Fixed
- The dashboard announced versions of the upstream project instead of ours.

## [1.9.0] - 2026-12-24

### Added
- **Connections**, on the website and in the dashboard: sign in to ChatGPT, GitHub, Vercel, Google Drive and Yandex Disk with your account, not with an API key. The sign-in happens on the page of the service, and its tokens are kept encrypted by the local server, which is therefore required. Chats and the Agent can use the connected accounts; every change is confirmed by you first.
- ChatGPT models of your own plan as `chatgpt/<model>`. `auto` never uses the plan.
- The website connects to the local server with one button and an **Allow** in a window of the server; the router key no longer has to be copied. The same window can copy provider keys you choose to the browser.
- The router key is shown under *Connect tools* in the dashboard.

### Changed
- The command is now `aimonster` (also `ai-monster`), settings are `AIMONSTER_*`, new installs live in `~/.aimonster`. The old command `free-llm`, `FREE_LLM_*` variables and an existing `~/.free-llm` folder keep working.
- The website and the dashboard have the same tabs under the same names; provider keys are on *Providers* in both.

## [1.8.0] - 2026-12-24

### Added
- Website: **several providers at once**. Settings lists every provider that can be called from a browser with a switch and its own key; `auto` moves to the next one when a provider is busy. The same list manages the providers of a connected local server.
- Dashboard: a switch for every provider, filters, and buttons to turn on all providers without a key or turn everything off.
- An installation guide for Windows, macOS and Linux in the settings of the website and of the dashboard.

### Changed
- Website: the Agent page looks and works like the chat page. A task sent before a folder is open starts once you pick one.
- Settings are split into sections. A connection saved by an older version of the website is kept.

### Fixed
- The key of a provider that is turned off is still shown and can be tested.
- README: the npm command installed the upstream project instead of this one.

## [1.7.0] - 2026-12-24

### Added
- 22 more providers in the bundled catalog, among them SambaNova, BlockRun and Pollinations (both without a key), CrowLLM, BeatAPI, TokenRouter, NovAI, Inception Labs and LG EXAONE, plus 74 model IDs for providers already listed. The website and the router now list the same 128 providers.
- Website: a working **Agent** that reads and edits a project folder you pick, shows a diff and saves only what you apply. Every provider of the directory can be chosen in Settings. "Reset this site" removes all its data from the browser.

### Changed
- Green replaces the orange accent on the website and the dashboard.
- The router and its installers are named AI Monster Router in the terminal.
- A request without the router key gets an error that says so and where to go.
- **New look** for the website and the router dashboard: warm neutral light and dark themes, a collapsible sidebar with your chats, and a chat-first home page. The dashboard opens on the chat once the router can answer, and on the overview before that.
- Chat: several conversations per browser tab, Markdown answers with copyable code, stop and retry. The website also has chat search, temporary chats and text-file attachments.

### Fixed
- `free-llm start` replaces an older router that is still running, instead of opening its old dashboard.
- Browsers no longer keep outdated copies of the website page or the dashboard images.
- Website: choosing another provider no longer sends it the previous provider's key.
- Dashboard: the Copy buttons confirm the copy again (they raised a script error instead).

## [1.6.2] - 2026-12-04

### Added
- Activity page: on a day the router avoided a few errors, one line invites you to star the project on GitHub. "Hide" removes it for good.

## [1.6.1] - 2026-12-04

### Fixed
- A key the provider refuses, when you add it or press Test in the dashboard, is now shown as rejected with the provider's message, and the router stops trying it. Before, its line kept a green "active" dot. Press Test again after fixing the key to bring it back.

## [1.6.0] - 2026-12-04

### Added

- **Guided key setup** on the Free keys page. Each provider without a key now shows three numbered steps (get the key on the provider's site, paste it, add and test) and says what the key unlocks before you add it: how many free chat models, and whether signing up needs a card or a phone number. After adding, the row itself says whether it works, how fast, and how many more models are ready, or shows the provider's own error message with what to do next.
- **Where you stand**: a three-step indicator at the top of the Free keys page (no key and guest mode, 1–2 keys, 3 keys or more).
- **Activity page that explains itself.** Three figures for today: requests answered, errors avoided by switching to another provider, and providers paused right now with the reason (daily quota used up, rate limited, key rejected…) and when they come back if that is known. Every line of the request log now says why that model answered: first try for the profile, first available model of a chain, the exact model asked for, or after how many switches and what went wrong with each model tried before.
- `GET /admin/api/activity` returns the same summary (today's outcomes and paused providers) for scripts.

### Changed

- Requests are now also counted once per request, as the app saw them (answered or not, rescued by a switch or not). The existing per-model counters are unchanged. Everything stays on your computer, as before.

## [1.5.0] - 2026-12-04

### Added

- **The installers no longer need Node.js.** When Node.js is missing or older than 18, `install.ps1` and `install.sh` download a private copy from nodejs.org into `~/.free-llm/node` (checksum verified, no admin rights, nothing else on the system is touched). An existing Node.js 18+ is used as before. Each step is announced, failures say what went wrong and leave everything outside `~/.free-llm` as it was, and running the installer over a router that is running in the background restarts it on the new version.
- **A first run that proves it works.** Before asking for anything, the guided setup sends a real question to a free model and shows the answer, with no key. Keys are then optional (and can be added later in the dashboard), the question about coding tools is kept, and one last question offers to keep the router running in the background and start it at login. The dashboard opens in the browser on its own.
- **`free-llm upgrade`** installs the newest release in place for installer installs (keys and settings are kept, a running background router is restarted); for npm, npx, Docker and git installs it prints the right command.
- **Update notice**: the dashboard overview, `free-llm status`, `free-llm doctor` and the start banner say when a newer version is out. The information comes with the catalog the router already downloads: no extra request.
- Adding a key in the dashboard says how many more models it made ready.

### Changed

- The catalog download now says which router version, operating system family, Node.js major version and install method are asking (for example `free-llm-router/1.5.0 (win32; node 24; installer)`), so a broken installer or release can be spotted. There is still no identifier and nothing about keys or requests; `FREE_LLM_UA=minimal` sends the version alone. Requests to providers are unchanged.
- `free-llm service install` writes quoted paths in the systemd unit, passes `FREE_LLM_HOME` to launchd, and hides the console window on Windows.

### Fixed

- `free-llm doctor` no longer reports "0 API key(s)" as an error while guest mode answers without a key.
- The dashboard's *Get set up* list ticked "Connect your tools" after three playground messages; it now waits for a real tool (a request from something other than the dashboard, or a coding agent configured with `free-llm setup`).

## [1.4.2] - 2026-12-04

### Fixed

- **The router could download the catalog continuously.** A `catalog.refresh_hours` above about 596 hours (24.8 days), or a value that is not a number such as `"24h"`, overflowed Node's timer, which then fired every millisecond. The value is now kept between 1 hour and 7 days. Calls made while a download is running share it, and automatic refreshes are at least a minute apart; `free-llm update` and the dashboard's refresh button still download at once.

## [1.4.1] - 2026-12-04

### Fixed

- **A model the provider has shut down no longer stops the request** (#55, thanks @Pazaak). Cloudflare answers `410 Model has been deprecated` for the Workers AI models it retired on 2026-11-20; the router counted that as "the request is invalid", and three such models on the same provider ended the request with a 400 even though other providers could serve it. Such answers (HTTP 410, or "deprecated" / "decommissioned" / "no longer available" about the model) are now recognised: the model is parked for 30 days, shown as *retired by the provider*, and does not use up the attempt budget. "Three providers rejected it, so it's the request" now really needs three different providers. The six retired models were also removed from the live catalog, so routers drop them at their next catalog refresh even without updating.
- **Long requests and per-request token caps** (#55). Some free tiers cap a single request far below the model's context window (Groq: 8,000 tokens per minute on the free plan, counting the prompt plus `max_tokens`), and some providers count `max_tokens` against the window. After a "request too large" answer the router now retries the same model once with a smaller `max_tokens` when the prompt itself fits (using the provider's own `Limit` / `Requested` / `exceeded by N tokens` figures when it gives them, otherwise 4096). When the prompt alone is too big, the router remembers it for that key and model and stops sending requests that large there for 7 days (*Clear cooldowns* resets it), instead of failing on the same models every time. These answers no longer count against `max_attempts`.
- Error messages say why the other models were not tried (for example `Not tried: google-ai-studio: 8× cooling down (quota); cohere: 2× context too small`), how big the request was when size is the problem, and whether more models were left when `max_attempts` was reached. "They usually recover within a minute" is only said when it is likely to be true.
- OpenRouter's `No endpoints found that support tool use` now only rules the model out for requests with tools, instead of parking it for 6 hours for every request.
- Cloudflare's error format (`{"errors":[{"message":…}]}`) is read properly, so its messages show in full.
- Windows installer: Node.js was reported as too old on Windows PowerShell 5.1 (it strips the inner quotes of `node -p`); the version is now read from `node -v`. TLS 1.2 is forced, a failed archive extraction stops the install, and an empty user PATH is handled.
- The 1.4.0 release had no `free-llm.tgz` archive, so `install.sh` and `install.ps1` failed with a 404; 1.4.1 ships it again.

## [1.4.0] - 2026-11-29

### Added

- **Named fallback chains**: `"chains": { "mycode": ["groq-cloud/…", "cerebras/…"] }`, used as the model `chain:mycode` (or `auto:mycode` when no built-in profile has that name). Models are tried strictly in order, then normal routing takes over unless `chain_fallback` is off (globally, or per chain with `{ "models": [...], "fallback": false }`). Edit them in the dashboard (*Settings → Fallback chains*), with `free-llm chain add|list|rm`, or through `/admin/api/chains`.
- **`GET /v1/models?ready=1`**: only the models that can answer right now. Every model now carries `capabilities` (`tools`, `vision`, `reasoning`: true, false or null when unknown), `context_length`, `max_output_tokens` and `ready`. Tool support is learned from real tool calls. `free-llm models --ready` and a *Ready only* filter in the dashboard.
- **Tool-output trimming**, on by default: tool results above 24 KB keep their first and last 8 KB with a `[… N lines trimmed by Free-LLM Router …]` marker, ANSI codes are stripped and repeated lines collapsed. Only tool results are changed. Saved bytes are shown in *Activity*; configurable in Settings (`trim_tool_outputs`).
- **Outgoing proxy** with no dependencies: HTTP(S) proxies (CONNECT tunnels for https upstreams) and SOCKS5 (no auth or user/password). Global `proxy`, per-provider `providers.<slug>.proxy` (`direct` to bypass), or `FREE_LLM_PROXY`. `free-llm proxy`, *Settings → Outgoing proxy*, and a line in `free-llm doctor`.
- **Usage view**: tokens and requests per provider and model per day, with today's use and pace against each free tier's published daily limit. `free-llm usage [--days N] [--json]`, a card on the *Activity* page, and `/admin/api/usage`.
- `free-llm setup crush`, and copy-paste recipes for Cline, Roo Code, Kilo Code, Continue, Goose, Crush, Zed, Open WebUI, LibreChat and LobeChat (`free-llm connect <tool>`). Gemini CLI only speaks Google's own API: its recipe points to Qwen Code, its OpenAI-compatible fork.

### Changed

- **Retired models are pruned automatically**: when the live catalog stops listing a model (or flags it as no longer free), the router stops routing to it, even if an older cached or bundled catalog still lists it, and revives it if it comes back. Retired models are shown as such in the dashboard and in `free-llm chain list`; what was learned about them is forgotten after 90 days.
- In a named chain, a server error from one model no longer skips the other models of the same provider.
- `/v1/models?all=1` lists each `provider/model` once, however many keys you have for it.

## [1.3.0] - 2026-11-28

### Added

- `free-llm doctor`, `free-llm status`, and the dashboard *Connect your tools* page now show the `ssh -L` tunnel tip (and `--host 0.0.0.0` alternative) when running on localhost (#46, #50, thanks @pvnpll).
- `free-llm completion bash|zsh|fish` prints a tab-completion script, including provider names after `free-llm keys add` (#41).
- Unit tests for the think-tag stripper and the tool-call rescue in `router/src/filters.js` (#42).
- The dashboard is translated into French, Spanish, Simplified and Traditional Chinese, Japanese and Korean. It follows the browser language, and a selector in the sidebar switches instantly. Adding a language is one JSON file in `router/public/i18n/` (#44).

## [1.2.1] - 2026-11-26

### Changed

- Dashboard overview: the router's own key is labelled "Router key, created for you" so nobody thinks they have to find an API key first, and guest mode is presented as what it is: the router already answers with no key at all.

## [1.2.0] - 2026-11-26

### Changed

- Redesigned dashboard: grouped navigation with icons and the router's status always visible, an overview with your connection details (key hidden until you reveal it) and a setup checklist, connected providers listed first on the keys page, a chat-style playground with example prompts, switches in the models list and settings, a sign-in screen for remote access, and a reworked dark theme. Same features and API, still a single file with no build step and no network requests.

## [1.1.1] - 2026-11-26

### Added

- When the router is started in an SSH session and listens on localhost only, the startup message prints the `ssh -L` command to run on your own computer to open the dashboard.

## [1.1.0] - 2026-11-26

### Added

- `--json` for `free-llm status`, `free-llm models` and `free-llm providers`: the same information as JSON on stdout, for scripts, status bars and CI checks (#43, thanks @tridev-tej).

## [1.0.3] - 2026-11-24

### Added

- `CHANGELOG.md`, `SECURITY.md`, `SUPPORT.md` and a code of conduct.

### Fixed

- `auto:reasoning` now recognizes MiniMax-M3.1-Flash across its catalog IDs (#40, thanks @octo-patch). Always-thinking models without a keyword in their id now go in one `ALWAYS_THINKING` list.

### Documentation

- A requested model or `provider/model` is a preference: with `fallback_to_auto` on (the default) another free model may answer. Thanks to the Open Agent API test in discussion #39.

## [1.0.2] - 2026-11-23

### Changed
- No more "guest mode" promise: the last provider that answered without an account has ended its free tier, so the router now says clearly that it needs at least one free key (start banner, dashboard, guided setup, `doctor`). Guest access still switches itself on if the catalog lists a no-account provider again.
- `free-llm keys add` no longer keeps a key the provider refuses (use `--force` to keep it anyway), and an unknown provider name gets a "did you mean" instead of the usage line.
- `free-llm service` without `install` / `uninstall` prints its usage instead of installing.
- Provider examples in the dashboard and docs follow the current catalog.

### Fixed
- The CLI crashed with `EPIPE` when its output was piped into a command that stops early (`free-llm providers | head`).
- Dashboard: the Models and Activity tables no longer overflow on a phone.
- `free-llm update` reported a custom catalog address as "GitHub mirror".
- `free-llm keys` showed short keys in full; "1 models" is now "1 model".

## [1.0.1] - 2026-11-18

### Security

- API keys are now locked to their provider's address. The first time a key is used it is pinned to that provider's domain (for example `api.groq.com`). If the catalog ever pointed that provider somewhere else, the router refuses to send the key and shows a warning (`free-llm doctor` explains how to clear it).

### Added

- Privacy information where a key is requested: in the guided setup, next to every key field in the dashboard ("sent only to api.groq.com") and in a new "Is it safe?" section of the router README.
- A test covering key pinning.

## [1.0.0] - 2026-11-18

First public release.

### Added

- One local endpoint, compatible with the OpenAI Chat Completions and Responses APIs, the Anthropic Messages API, the Ollama API, embeddings, and an MCP server.
- Live catalog of free providers and models from free-llm.com, refreshed automatically, with a bundled snapshot as offline fallback.
- Instant failover on rate limits, daily quotas, errors, timeouts and empty answers; reads `Retry-After` and rate-limit headers; rotates several keys per provider.
- Routing profiles: `auto`, `auto:coding`, `auto:fast`, `auto:smart`, `auto:long`, `auto:vision`, `auto:reasoning`, `auto:spread` and `auto:fusion`.
- Guest mode: works with zero keys to try it out.
- One-command setup for coding agents: `free-llm setup claude` (also `codex`, `opencode`, `aider`), with a backup of the previous configuration.
- Compatibility fixes for weaker free models: tool calls written as text are recovered, `<think>` blocks hidden, unsupported parameters retried.
- Web dashboard (keys, models, playground, live activity, settings) and CLI (`free-llm help`, `free-llm doctor`).
- Keys stored on the user's computer, encrypted with AES-256-GCM. No account, no telemetry.
- Installers for macOS/Linux (`install.sh`) and Windows (`install.ps1`), `npx`/`npm` install from GitHub, and a Dockerfile.
- Zero runtime dependencies, Node.js 18+.

[Unreleased]: https://github.com/nejib1/Free-LLM/compare/router-v1.6.0...HEAD
[1.6.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.5.0...router-v1.6.0
[1.5.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.4.2...router-v1.5.0
[1.4.2]: https://github.com/nejib1/Free-LLM/compare/router-v1.4.1...router-v1.4.2
[1.4.1]: https://github.com/nejib1/Free-LLM/compare/router-v1.4.0...router-v1.4.1
[1.4.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.3.0...router-v1.4.0
[1.3.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.2.1...router-v1.3.0
[1.2.1]: https://github.com/nejib1/Free-LLM/compare/router-v1.2.0...router-v1.2.1
[1.2.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.1.1...router-v1.2.0
[1.1.1]: https://github.com/nejib1/Free-LLM/compare/router-v1.1.0...router-v1.1.1
[1.1.0]: https://github.com/nejib1/Free-LLM/compare/router-v1.0.3...router-v1.1.0
[1.0.3]: https://github.com/nejib1/Free-LLM/compare/router-v1.0.2...router-v1.0.3
[1.0.2]: https://github.com/nejib1/Free-LLM/compare/router-v1.0.1...router-v1.0.2
[1.0.1]: https://github.com/nejib1/Free-LLM/compare/router-v1.0.0...router-v1.0.1
[1.0.0]: https://github.com/nejib1/Free-LLM/releases/tag/router-v1.0.0
