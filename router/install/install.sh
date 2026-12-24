#!/bin/sh
# AI Monster installer
#   curl -fsSL https://raw.githubusercontent.com/zmlsaggg/AIMonster/main/router/install/install.sh | sh
# Installs into ~/.aimonster and adds a `aimonster` command to ~/.local/bin.
# No sudo, no npm, no global changes. Node.js is not required: when it is missing
# (or older than 18) a private copy is downloaded from nodejs.org into ~/.aimonster/node.
# Uninstall: rm -rf ~/.aimonster ~/.local/bin/aimonster ~/.local/bin/ai-monster ~/.local/bin/free-llm
set -e

URL="${AIMONSTER_TARBALL:-https://github.com/zmlsaggg/AIMonster/releases/latest/download/aimonster.tgz}"
ROOT="${AIMONSTER_HOME:-$FREE_LLM_HOME}"
# An install made before 1.9.0 lives in ~/.free-llm: it is updated in place, with its keys and settings.
if [ -z "$ROOT" ]; then ROOT="$HOME/.aimonster"; [ ! -d "$ROOT" ] && [ -d "$HOME/.free-llm" ] && ROOT="$HOME/.free-llm"; fi
APP="$ROOT/app"
NODE_DIR="$ROOT/node"
BIN="$HOME/.local/bin"

say() { printf '%s\n' "$*"; }
fail() { say ""; say "The installation stopped: $*"; say "Nothing was changed outside $ROOT. Help: https://github.com/zmlsaggg/AIMonster/issues"; exit 1; }
fetch() { # fetch <url> <file>
  if command -v curl >/dev/null 2>&1; then curl -fsSL --retry 3 "$1" -o "$2"
  elif command -v wget >/dev/null 2>&1; then wget -q --tries=3 -O "$2" "$1"
  else fail "curl or wget is needed to download files."; fi
}
node_major() { "$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1
  else echo ""; fi
}

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$ROOT" "$BIN"

say ""
say "⚡ AI Monster — every free LLM API behind one local address."
say "   Installing for this user only: no sudo, nothing outside $ROOT and $BIN."
say ""

# ---- 1. Node.js: use the one that is installed, or fetch a private copy ----
NODE=""
NODE_CMD=""   # what the aimonster command calls: plain `node` when it is on PATH (version managers move it around)
if command -v node >/dev/null 2>&1 && [ "$(node_major node)" -ge 18 ]; then
  NODE=$(command -v node); NODE_CMD="node"
  say "[1/3] Node.js found ($(node -v))"
elif [ -x "$NODE_DIR/bin/node" ] && [ "$(node_major "$NODE_DIR/bin/node")" -ge 18 ]; then
  NODE="$NODE_DIR/bin/node"
  say "[1/3] Node.js: using the private copy already in $NODE_DIR"
else
  OS=$(uname -s); CPU=$(uname -m); LINE="latest-v24.x"
  case "$OS" in
    Darwin) PLAT="darwin" ;;
    Linux) PLAT="linux" ;;
    *) fail "No ready-made Node.js for $OS. Install Node.js 18+ (https://nodejs.org) and run this installer again." ;;
  esac
  case "$CPU" in
    x86_64|amd64) ARCH="x64" ;;
    arm64|aarch64) ARCH="arm64" ;;
    armv7l) ARCH="armv7l"; LINE="latest-v22.x" ;;   # Node 24 has no 32-bit ARM build
    *) fail "No ready-made Node.js for a $CPU processor. Install Node.js 18+ (https://nodejs.org) and run this installer again." ;;
  esac
  if [ "$PLAT" = "linux" ] && { [ -f /etc/alpine-release ] || (ldd --version 2>&1 | grep -qi musl); }; then
    [ "$ARCH" = "x64" ] || fail "On Alpine, install Node.js first:  apk add nodejs   then run this installer again."
    ARCH="x64-musl"
  fi
  EXT="tar.gz"; command -v xz >/dev/null 2>&1 && EXT="tar.xz"
  say "[1/3] Node.js is not installed: downloading a private copy from nodejs.org (30–55 MB, one time)…"
  BASE="https://nodejs.org/dist/$LINE"
  fetch "$BASE/SHASUMS256.txt" "$TMP/sums" || fail "Could not reach nodejs.org. Check your connection and run the installer again."
  FILE=$(grep -E "  node-v[0-9.]+-$PLAT-$ARCH\.$EXT\$" "$TMP/sums" | head -n 1 | awk '{print $2}')
  WANT=$(grep -E "  node-v[0-9.]+-$PLAT-$ARCH\.$EXT\$" "$TMP/sums" | head -n 1 | awk '{print $1}')
  [ -n "$FILE" ] || fail "No Node.js build for $PLAT-$ARCH. Install Node.js 18+ (https://nodejs.org) and run this installer again."
  fetch "$BASE/$FILE" "$TMP/$FILE" || fail "The Node.js download failed. Run the installer again."
  GOT=$(sha256_of "$TMP/$FILE")
  if [ -n "$GOT" ] && [ "$GOT" != "$WANT" ]; then fail "The Node.js download is damaged (checksum mismatch). Run the installer again."; fi
  # Only the node binary is needed.
  DIRNAME=${FILE%.$EXT}
  mkdir -p "$TMP/node"
  if [ "$EXT" = "tar.xz" ]; then xz -dc "$TMP/$FILE" | tar -xf - -C "$TMP/node" "$DIRNAME/bin/node"
  else tar -xzf "$TMP/$FILE" -C "$TMP/node" "$DIRNAME/bin/node"; fi
  mkdir -p "$NODE_DIR/bin"
  mv -f "$TMP/node/$DIRNAME/bin/node" "$NODE_DIR/bin/node"
  chmod +x "$NODE_DIR/bin/node"
  NODE="$NODE_DIR/bin/node"
  [ "$(node_major "$NODE")" -ge 18 ] || fail "The downloaded Node.js does not start on this system. Install Node.js 18+ (https://nodejs.org) and run this installer again."
  say "      Node.js $("$NODE" -v) ready in $NODE_DIR (private to the router)"
fi
[ -n "$NODE_CMD" ] || NODE_CMD="\"$NODE\""

# ---- 2. The router itself ----
say "[2/3] Downloading AI Monster…"
fetch "$URL" "$TMP/r.tgz" || fail "Could not download the router from GitHub. Check your connection and run the installer again."
tar -xzf "$TMP/r.tgz" -C "$TMP" || fail "Could not unpack the download."
[ -d "$TMP/package" ] || fail "The download does not look like the router archive."
WAS_RUNNING=0
OLD="$APP/router/bin/free-llm.js"   # present in every version
if [ -f "$OLD" ] && [ -f "$ROOT/router.pid" ]; then
  STATE=$("$NODE" "$OLD" status 2>/dev/null || true)
  case "$STATE" in *"not running"*) ;; *running*) WAS_RUNNING=1 ;; esac
fi
rm -rf "$APP"
mv "$TMP/package" "$APP"
echo installer > "$APP/.install-method"

# ---- 3. The `aimonster` command ----
say "[3/3] Adding the aimonster command…"
cat > "$BIN/aimonster" <<WRAP
#!/bin/sh
exec $NODE_CMD "$APP/router/bin/aimonster.js" "\$@"
WRAP
chmod +x "$BIN/aimonster"
for name in ai-monster free-llm; do cp "$BIN/aimonster" "$BIN/$name"; done   # aliases: free-llm is the old name of the command

say ""
say "✓ Installed AI Monster $("$NODE" "$APP/router/bin/aimonster.js" version)"
say "  Command:  aimonster        Files: $ROOT"
case ":$PATH:" in
  *":$BIN:"*) ;;
  *)
    for rc in "$HOME/.bashrc" "$HOME/.zshrc" "$HOME/.profile"; do
      [ -f "$rc" ] && ! grep -q '.local/bin' "$rc" && printf '\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$rc"
    done
    say "  (added ~/.local/bin to your PATH — open a new terminal, or run: export PATH=\"\$HOME/.local/bin:\$PATH\")"
    ;;
esac
say ""
[ -z "$AIMONSTER_NO_START" ] || exit 0
if [ "$WAS_RUNNING" = 1 ]; then
  say "A router was running in the background: restarting it on the new version…"
  "$BIN/aimonster" stop >/dev/null 2>&1 || true
  exec "$BIN/aimonster" start --daemon
fi
if [ -t 1 ] && [ -r /dev/tty ]; then
  exec "$BIN/aimonster" </dev/tty
else
  say "Run it with:  aimonster"
fi
