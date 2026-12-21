# Free Monster Web Workspace

This directory is the static browser application deployed to GitHub Pages.

## What works in the static build

- Chat through an OpenAI-compatible provider endpoint.
- Connect to an existing Free Monster Router or supported hosted API.
- Load and search models exposed by the connected endpoint.
- Inspect status from a connected Free Monster Router.
- Keep provider credentials in the browser; keys are session-only by default.

## Current limitations

GitHub Pages is static hosting. It cannot run the Router, OpenCode, shell commands, or isolated project workspaces. The Agent page documents the planned integration and remains inactive until a sandboxed backend is available.

No shared API key or provider secret is shipped with this site.
