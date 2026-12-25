# AI Monster native builds

These are thin native shells around the same files in `/site`. They do not fork the web interface or add another product design.

## Windows

The GitHub Actions workflow builds a Tauri 2 NSIS setup executable. It embeds the website locally and uses the AI Monster icon. On Windows, Agent and Swarm use a native folder picker and a guarded local-file bridge. The bridge excludes secrets and dependency/build folders, limits file sizes, and refuses path traversal or writes through symlinks.

## Android

The GitHub Actions workflow builds an installable, debug-signed APK with Capacitor 9. It embeds the same website files. This is a debug APK for direct installation/testing, not a Play Store release. Android's system file picker does not provide the desktop folder-picker flow, so use the existing upload/ZIP workflow for project files where folder access is unavailable.

## Builds

Run **Actions → Build AI Monster apps → Run workflow**. The workflow also runs for relevant pull requests and pushes to `main`.

Artifacts:
- `aimonster-windows-x64` — NSIS `.exe` installer (unsigned).
- `aimonster-android-apk` — signed debug `.apk`.

Both wrappers load a local copy of `/site`; neither embeds API keys or a server credential. Browser providers work as they do on the web. The desktop app can connect to a separately running local AI Monster Router from Settings.
