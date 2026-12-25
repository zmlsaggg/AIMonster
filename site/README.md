# Free Monster Web Workspace

The GitHub Pages site hosts the browser interface, the local MIT-licensed provider catalog snapshot, and the navigation runtime. The Router remains the local API/config backend.

## Provider directory

The Provider directory page reads `site/data/providers.json`, bundled into this Pages deployment and served from the same Free Monster domain. The catalog is searchable by provider and model, with category/free-tier filters, model IDs, official provider links, and copyable OpenAI-compatible base URLs.

## Providers

**Settings → Providers** has three sources: providers called straight from the browser (`providers.js`: several at once, one key each, `auto` tries the next one when a provider fails), the local server, or one custom API. Providers that need an account ID in their address, or are not OpenAI-compatible, are left out of the browser list. Some providers refuse calls from websites; those only work through the local server.

## Local Router backend

1. Install Node.js 18.17 or newer.
2. Clone this repository and run `npm run local-app` from its folder.
3. Leave that terminal open; the dashboard is at `http://127.0.0.1:4000`.
4. On the Pages website, open Settings, open **Local server**, press **Connect**, then **Allow** in the window that opens. The full installation guide is on the same page.
5. Approve Chrome's local-network permission prompt if it appears.

The website calls `http://127.0.0.1:4000/v1`. The Router stays bound to loopback and protected by its API key.

## Custom model presets

Open **Models → Your model presets** while connected to the local Router. Enter a preset name and one or more `provider/model` IDs. Saving calls the Router's authenticated `/admin/api/chains` endpoint and stores the chain in the Router's `~/.aimonster/config.json`. Use the resulting model ID `chain:<name>` in the Playground or compatible clients. Chains can be edited by saving the same name again or deleted in the UI.

## Plugins

`plugins.js` and the shared `plugin-catalog.js` turn the Plugins page into a directory: 94 connectors, skills and local MCP servers, most popular first, with search, tags, *Popular / All / Added* and a details window. *Add* keeps a plugin in *My plugins* in the chat menu. Only Google Drive, Google Docs, Google Sheets and Vercel are marked *Built in*: the router signs in to them in *Connected accounts*. Every other card is a shortcut to the plugin's own page and stores nothing. The dashboard reads the same catalog from `/ui/plugin-catalog.js`.

## Chats

The sidebar shows the last 15 chats under *Recent*, with *Show all chats*, a chevron to hide the list and a pencil for a new chat. Every row has a three-dot menu: pin, rename, branch into a new chat, archive and delete. The three-line button sorts by date, size (messages and files) or name in both directions and starts a selection for bulk archive or delete. The Chats page adds an *Archive* tab and the same menu. Pinned and archived flags live in the chat objects of `free-monster-chats-v2`, so they follow the optional router sync.

## What works

- Several chats per browser session (sidebar, search, delete, pin, archive, sort, branch), temporary chats, text-file attachments, Markdown answers, stop and retry.
- Chat, model discovery, Router status and local request activity.
- Same-domain provider directory from the bundled data snapshot.
- Browser-based creation and deletion of named Router model chains.
- Provider credentials stay in the local Router or browser session; no shared API key is shipped with Pages.

GitHub Pages is static hosting; it cannot start Node.js, OpenCode or shell commands. The local Router is the API/config backend. The **Agent** page (`agent.js`) runs in the browser: it calls the connected model with file tools for one folder the user picked, stages every edit, and saves only after **Apply changes** (or downloads a zip where the browser cannot write to folders). It cannot run commands.

## Releasing the site

Raise the build id in `version.json`, the `build` meta tag and every `?v=` in `index.html` (a test checks that they match). `fresh.js` compares them on load and refetches an outdated page once. `npm run sync-site-data` rebuilds `data/providers.json` from the router catalogs; `npm run sync-ui` copies shared styles to the dashboard.
