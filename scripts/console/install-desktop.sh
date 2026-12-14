#!/usr/bin/env bash
# Adds "Quran Fives Console" to the app grid and the desktop. Safe to run again.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"
APP_ID="uk.shahed.QuranFivesConsole"
APPS="$HOME/.local/share/applications"
ICONS="$HOME/.local/share/icons/hicolor/512x512/apps"
mkdir -p "$APPS" "$ICONS"
cp "$ROOT/public/pwa-512.png" "$ICONS/$APP_ID.png"
chmod +x "$DIR/app.py"
cat > "$APPS/$APP_ID.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Quran Fives Console
Comment=Check, test and deploy Quran Fives and Daftar
Exec=/usr/bin/python3 $DIR/app.py
Icon=$APP_ID
Terminal=false
Categories=Development;
StartupNotify=true
DESKTOP
update-desktop-database "$APPS" 2>/dev/null || true
gtk-update-icon-cache -q "$HOME/.local/share/icons/hicolor" 2>/dev/null || true
DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
if [ -d "$DESKTOP_DIR" ]; then
  cp "$APPS/$APP_ID.desktop" "$DESKTOP_DIR/"
  chmod +x "$DESKTOP_DIR/$APP_ID.desktop"
  gio set "$DESKTOP_DIR/$APP_ID.desktop" metadata::trusted true 2>/dev/null || true
  echo "✔ Desktop icon: $DESKTOP_DIR/$APP_ID.desktop"
fi
echo "✔ App grid: search for “Quran Fives Console”"
