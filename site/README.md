# Free Monster Web Workspace

This directory is the static browser application deployed to GitHub Pages.

## Use the local backend

GitHub Pages hosts the interface only. The API runs on the user's computer in the Free Monster Router process.

1. Install Node.js 18.17 or newer.
2. Clone this repository and run `npm run local-app` from its folder.
3. Open the local Router dashboard at `http://127.0.0.1:4000` and copy the API key shown there.
4. Open the GitHub Pages website, choose **Connect local app**, paste the key into Settings, and test the connection.
5. Approve Chrome's local-network permission prompt if it appears.

The website calls `http://127.0.0.1:4000/v1` from the browser. The Router remains bound to loopback; it is not exposed to the LAN or internet. Its existing API key is required for every protected API request. Chrome prompts the user for Loopback network access when the HTTPS Pages origin first calls 127.0.0.1. The Router already permits standard cross-origin API requests and still requires its API key.

## What works

- Chat through the local Free Monster Router or an OpenAI-compatible provider.
- Load and search models exposed by the connected endpoint.
- Inspect Router status, activity and routing results.
- Keep provider credentials on the user's computer (Router) or in the browser for direct provider connections.

## Limitations

GitHub Pages cannot itself run Node.js, OpenCode, shell commands or isolated project workspaces. The local Router provides the AI API backend. The Agent page remains unavailable until a separately permissioned local workspace/agent runtime is implemented.

No shared API key or provider secret is shipped with this site.
