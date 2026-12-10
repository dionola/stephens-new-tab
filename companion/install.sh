#!/bin/sh
# Install the Tabliss Plus companion as a macOS LaunchAgent (starts at login, restarts if it crashes).
# Usage: sh companion/install.sh           install / update
#        sh companion/install.sh uninstall remove
set -e
LABEL="dev.tabliss-plus.companion"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
DIR="$(cd "$(dirname "$0")" && pwd)"
NODE="$(command -v node)"
LOGDIR="$HOME/.tabliss-companion"

if [ "$1" = "uninstall" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Removed $LABEL"
  exit 0
fi

[ -n "$NODE" ] || { echo "node not found on PATH"; exit 1; }
mkdir -p "$LOGDIR" "$HOME/Library/LaunchAgents"
CLAUDE_BIN="$(command -v claude || true)"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>$NODE</string><string>$DIR/index.mjs</string></array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>TABLISS_LETTERBOXD_USER</key><string>${TABLISS_LETTERBOXD_USER:-}</string>
    <key>PATH</key><string>$(dirname "$NODE"):$(dirname "${CLAUDE_BIN:-/usr/local/bin/claude}"):/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOGDIR/companion.log</string>
  <key>StandardErrorPath</key><string>$LOGDIR/companion.log</string>
</dict>
</plist>
PLIST
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Installed $LABEL → http://127.0.0.1:4747 (logs: $LOGDIR/companion.log)"
echo "macOS will ask once for access to Reminders, Notes, Calendars and Spotify."
