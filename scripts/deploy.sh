#!/usr/bin/env bash
# Quran Fives — release console.
#   scripts/deploy.sh            interactive menu (arrows + Enter)
#   scripts/deploy.sh <command>  run one command, no menu (for scripts and Claude)
# Settings live in .deploy.env (git-ignored); copy .deploy.env.example to start.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# Started from the desktop icon, PATH has no nvm — load it so node, npm and npx are found
if ! command -v npm >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then set +u; . "$HOME/.nvm/nvm.sh" >/dev/null; set -u; fi
[ -f .deploy.env ] || { echo "✖ .deploy.env not found — copy .deploy.env.example to .deploy.env and fill it in"; exit 1; }
# shellcheck disable=SC1091
source .deploy.env
: "${SERVER:?SERVER is not set in .deploy.env}" "${SERVER_DIR:=/opt/quran-sync}" "${WEB_DIR:=/var/www/fives}"
: "${SYNC_URL:=https://sync.shahed.uk}" "${SITE_URL:=https://fives.shahed.uk}" "${PHONE:=}"
ADB="${ADB:-$HOME/Android/Sdk/platform-tools/adb}"
APP_ID="com.shoaib.quranfives"
PM2_NAME="quran-sync"
PM2_UNIT="pm2-root"
: "${DAFTAR_URL:=https://shopbook.shahed.uk}"   # shares the droplet: checked after a restart
WEB_FILES=(assets audio index.html sw.js manifest.webmanifest favicon.svg icons.svg pwa-192.png pwa-512.png)

# ── Output ──────────────────────────────────────────────────────────────────
if [ -t 1 ]; then B=$'\e[1m'; D=$'\e[2m'; G=$'\e[32m'; R=$'\e[31m'; Y=$'\e[33m'; C=$'\e[36m'; N=$'\e[0m'
else B= D= G= R= Y= C= N=; fi
ok()   { printf '  %s✔%s %s\n' "$G" "$N" "$*"; }
bad()  { printf '  %s✖%s %s\n' "$R" "$N" "$*"; }
warn() { printf '  %s!%s %s\n' "$Y" "$N" "$*"; }
info() { printf '  %s%s%s\n' "$D" "$*" "$N"; }
kv()   { printf '  %-14s %s\n' "$1" "$2"; }
step() { printf '\n%s▸ %s%s\n' "$B$C" "$*" "$N"; }
die()  { bad "$*"; exit 1; }

# BatchMode: never prompt for a password — fail fast if the SSH key is missing
remote() { ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 "$SERVER" "$@"; }
build_hash() { grep -o 'assets/index-[^"]*\.js' "$1" 2>/dev/null | head -1 || true; }
live_hash()  { curl -fsS -m 10 "$SITE_URL/" 2>/dev/null | grep -o 'assets/index-[^"]*\.js' | head -1 || true; }
app_version() { local f=android/app/build.gradle; echo "$(sed -n 's/^ *versionName "\(.*\)"/\1/p' $f) ($(sed -n 's/^ *versionCode \([0-9]*\)/\1/p' $f))"; }

# The server must ship from a branch that contains the current main —
# a stale app.js once took sync down (2026-11-12).
require_current_main() {
  git fetch -q origin
  git merge-base --is-ancestor origin/main HEAD \
    || die "Branch '$(git branch --show-current)' is behind origin/main — rebase or pull first."
}

# The website must not go live before the server it talks to (owner, 2026-12-28).
# cmd_server leaves the deployed commit on the server; newer server commits here stop the website.
# Exit 4: the console offers «Deploy server».
DEPLOYED_FILE="$SERVER_DIR/.deployed-commit"
require_server_deployed() {
  step "Check the server is up to date"
  local live waiting
  live=$(remote "cat $DEPLOYED_FILE 2>/dev/null || true") || die "SSH to $SERVER failed"
  if [[ "$live" =~ ^[0-9a-f]{40}$ ]] && git cat-file -e "$live^{commit}" 2>/dev/null; then
    waiting=$(git log --oneline --no-merges "$live..HEAD" -- server ':(exclude)server/test' ':(exclude)server/library/test' ':(exclude)server/*.md')
    if [ -z "$waiting" ]; then ok "Server is up to date"; return; fi
    warn "Server updates not live yet:"
    sed 's/^/      /' <<<"$waiting"
  else
    warn "No record of the last server deploy"
  fi
  bad "Server first: deploy the server, then the website."
  exit 4
}

do_build() { npm run build 2>&1 | grep -E "built in|error" || die "Build failed."; }

# ── Commands ────────────────────────────────────────────────────────────────
cmd_health() {
  step "Server"
  if curl -fsS -m 10 "$SYNC_URL/api/health" | grep -q '"ok":true'; then ok "API healthy  ${D}$SYNC_URL${N}"; else bad "API not responding  $SYNC_URL"; fi
  remote "pm2 jlist 2>/dev/null | node -e 'let s=\"\";process.stdin.on(\"data\",d=>s+=d).on(\"end\",()=>{for(const p of JSON.parse(s))console.log(\"  \"+(p.pm2_env.status===\"online\"?\"✔\":\"✖\")+\" pm2 \"+p.name.padEnd(12)+p.pm2_env.status+\"  restarts \"+p.pm2_env.restart_time)})'; \
    for t in ffmpeg pdftoppm; do command -v \$t >/dev/null && echo \"  ✔ \$t installed\" || echo \"  ✖ \$t missing\"; done; \
    df -h $SERVER_DIR | awk 'NR==2{print \"    disk: \"\$4\" free of \"\$2}'" || bad "SSH to $SERVER failed"

  step "Website"
  local live built; live=$(live_hash); built=$(build_hash dist/index.html)
  kv "Live" "${live:-unreachable}"
  kv "Local build" "${built:-none}"
  if [ -n "$live" ] && [ "$live" = "$built" ]; then ok "Live site matches local build"; else warn "Live site differs from local build"; fi

  step "Monitoring"
  local run; run=$(gh run list --workflow server-watch.yml --limit 1 2>/dev/null | cut -f2,9 || true)
  kv "Server watch" "${run:-no runs}"

  step "Repository"
  kv "Branch" "$(git branch --show-current)"
  kv "Commit" "$(git log --oneline -1)"
  kv "App version" "$(app_version)"
  local changes; changes=$(git status --short | wc -l)
  [ "$changes" -eq 0 ] && ok "Working tree clean" || warn "$changes uncommitted change(s)"
}

cmd_pull() {
  step "Sync local copy with GitHub"
  git checkout -q main && git pull -q --ff-only
  git log --oneline -3 | sed 's/^/  /'
  step "Install dependencies"
  info "app:    $(npm install --no-audit --no-fund 2>&1 | tail -1)"
  info "server: $(cd server && npm install --no-audit --no-fund 2>&1 | tail -1)"
  ok "Local copy matches GitHub main"
}

cmd_test() {
  step "App tests";    npx vitest run 2>&1 | grep -E "Tests |FAIL" | sed 's/^ */  /' || true
  step "Server tests"; (cd server && npm test 2>&1 | grep -E "^ℹ (pass|fail)" | sed 's/^/  /') || true
  step "Build";        do_build | sed 's/^/  /'
}

cmd_server() {
  require_current_main
  step "Upload server to $SERVER:$SERVER_DIR"
  scp -q server/*.js server/package.json server/package-lock.json "$SERVER:$SERVER_DIR/"
  scp -q -r server/pages server/tools server/backup server/agent server/library server/docs "$SERVER:$SERVER_DIR/"
  ok "Files uploaded"
  step "Install and restart"
  remote "cd $SERVER_DIR && npm install --omit=dev --no-audit --no-fund 2>&1 | tail -1 | sed 's/^/    /' && pm2 restart $PM2_NAME >/dev/null && sleep 3"
  if curl -fsS -m 10 "$SYNC_URL/api/health" | grep -q '"ok":true'; then
    ok "Server is up"
    remote "echo $(git rev-parse HEAD) > $DEPLOYED_FILE" || warn "Could not record this deploy — the website stays locked; deploy the server again"
  else
    bad "Server not responding — last log lines:"; remote "pm2 logs $PM2_NAME --lines 30 --nostream"; exit 1
  fi
}

cmd_web() {
  require_server_deployed
  step "Build website"; do_build | sed 's/^/  /'
  step "Upload to $SERVER:$WEB_DIR"
  info "mushaf pages are static and skipped"
  (cd dist && scp -q -r "${WEB_FILES[@]}" workbox-*.js "$SERVER:$WEB_DIR/")
  local built live; built=$(build_hash dist/index.html); live=$(live_hash)
  if [ "$live" = "$built" ]; then ok "Live site updated ($built)"; info "phones: tap «حدّث الآن» to load it"
  else die "Live site ($live) does not match build ($built)"; fi
}

cmd_release() { cmd_server; cmd_web; }

# Android Studio here is a snap; `npx cap open` looks in /usr/local/android-studio and failed silently.
# STUDIO in .deploy.env overrides. setsid: Studio stays open after the console job ends.
open_studio() {
  local studio="${STUDIO:-}"
  [ -n "$studio" ] || studio=$(command -v android-studio || command -v studio.sh || true)
  [ -n "$studio" ] || for p in /snap/bin/android-studio /opt/android-studio/bin/studio.sh /usr/local/android-studio/bin/studio.sh; do [ -x "$p" ] && studio=$p && break; done
  [ -n "$studio" ] || die "Android Studio not found — set STUDIO=/path/to/studio in .deploy.env"
  setsid "$studio" "$ROOT/android" >/dev/null 2>&1 < /dev/null &
}

cmd_apk() {
  step "Prepare Android release"
  kv "Version" "$(app_version)"
  do_build | sed 's/^/  /'
  npx cap sync android 2>&1 | grep -E "Sync finished|error" | sed 's/^/  /'
  open_studio
  ok "Android Studio is opening"
  info "Sign: Build → Generate Signed App Bundle / APK"
}

# Debug build on the connected phone; keeps its data (debug over debug)
cmd_phone() {
  local serial="${PHONE:-}"
  [ -n "$serial" ] || serial=$("$ADB" devices | awk 'NR>1 && $2=="device" && $1 !~ /^emulator/ {print $1; exit}')
  [ -n "$serial" ] || die "No phone connected — plug in USB and allow debugging."
  step "Install test build on $serial"
  do_build | sed 's/^/  /'
  npx cap sync android 2>&1 | grep -E "Sync finished|error" | sed 's/^/  /'
  (cd android && ANDROID_SERIAL="$serial" ./gradlew -q installDebug)
  "$ADB" -s "$serial" shell am force-stop "$APP_ID"
  "$ADB" -s "$serial" shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  ok "Installed and launched"
}

# New version on a release branch + pull request:  version <versionCode> <versionName>
cmd_version() {
  local code="${1:-}" name="${2:-}" gradle=android/app/build.gradle cur
  [[ "$code" =~ ^[0-9]+$ ]] || die "versionCode must be a whole number"
  [[ "$name" =~ ^[0-9]+(\.[0-9]+)+$ ]] || die "versionName must look like 1.50"
  step "Prepare main"
  [ -z "$(git status --porcelain -- "$gradle")" ] || die "$gradle has uncommitted changes"
  # check against main's version before switching anything
  git fetch -q origin
  cur=$(git show origin/main:"$gradle" | sed -n 's/^ *versionCode \([0-9]*\)/\1/p')
  [ "$code" -gt "$cur" ] || die "versionCode $code must be higher than the current $cur"
  git checkout -q main && git pull -q --ff-only
  git checkout -q -b "release/$name" || die "Branch release/$name already exists"
  sed -i "s/^\( *versionCode \)[0-9]*/\1$code/; s/^\( *versionName \)\"[^\"]*\"/\1\"$name\"/" "$gradle"
  git commit -q -m "الإصدار $name ($code)" -- "$gradle"
  ok "$(app_version) on branch release/$name"
  step "Open pull request"
  git push -q -u origin "release/$name" 2>&1 | grep -v "^remote:" || true
  gh pr create --title "الإصدار $name ($code)" --body "versionCode $code · versionName $name" | sed 's/^/  /'
  ok "Pull request opened — merge it from the console when ready"
}

# Oldest first; a draft is on hold and does not block newer ones (console: merge_order.py)
check_merge_order() {
  local n="$1" open first
  open="$(gh pr list --state open --limit 100 --json number,isDraft -q '.[] | "\(.number) \(.isDraft)"')" \
    || die "Could not read the open pull requests from GitHub"
  grep -qx "$n true" <<<"$open" && die "#$n is on hold (draft) — mark it ready on GitHub first"
  first="$(awk '$2 == "false" { print $1 }' <<<"$open" | sort -n | head -1)"
  if [ -n "$first" ] && [ "$first" -lt "$n" ]; then die "Not yet: #$first is still open. Please merge it first."; fi
}

# Merge a pull request, then bring local main up to date:  merge <number>
cmd_merge() {
  local n="${1:-}"
  [[ "$n" =~ ^[0-9]+$ ]] || die "Give the pull request number"
  step "Merge pull request #$n"
  kv "Title" "$(gh pr view "$n" --json title -q .title)"
  check_merge_order "$n"
  gh pr merge "$n" --merge >/dev/null
  [ "$(gh pr view "$n" --json state -q .state)" = "MERGED" ] || die "#$n was not merged"
  ok "#$n merged"
  step "Update local main"
  git checkout -q main && git pull -q --ff-only
  kv "Now at" "$(git log --oneline -1)"
  ok "Local main is up to date"
}

# Restart the whole droplet: Fives, Daftar and everything else on it stop for a minute or two.
# Nothing is restarted unless it is set to come back by itself; afterwards every service and
# container that ran before must run again.
running_now() { remote "systemctl list-units --type=service --state=running --no-legend --plain | awk '{print \$1}' | grep -vE '^(user@|serial-getty@|getty@|session|fwupd|packagekit|polkit|systemd-timedated|apt-|unattended)'; \
  command -v docker >/dev/null && docker ps --format 'container {{.Names}}'; pm2 jlist 2>/dev/null | node -e 'let s=\"\";process.stdin.on(\"data\",d=>s+=d).on(\"end\",()=>{for(const p of JSON.parse(s))if(p.pm2_env.status===\"online\")console.log(\"pm2 \"+p.name)})'"; }
boot_id() { remote "cat /proc/sys/kernel/random/boot_id" 2>/dev/null || true; }
cmd_restart() {
  local before after missing old new i wait="${RESTART_WAIT:-5}"
  step "Check everything starts again by itself"
  remote "for u in $PM2_UNIT nginx mysql; do systemctl is-enabled -q \$u || { echo \"  \$u does not start by itself\"; exit 1; }; done; \
    systemctl is-enabled -q ssh.socket || systemctl is-enabled -q ssh || { echo '  SSH does not start by itself'; exit 1; }; \
    pgrep -f '[b]ackup-data.sh|[u]nattended-upgrade\$|[d]pkg --' >/dev/null && { echo '  A backup or a system update is running'; exit 1; }; exit 0" \
    || die "Not restarted — nothing was changed."
  before=$(running_now | LC_ALL=C sort); old=$(boot_id)
  grep -q "^pm2 $PM2_NAME$" <<<"$before" && [ -n "$old" ] || die "Could not read what is running — not restarted."
  remote "pm2 save >/dev/null" || die "Could not save the app list — not restarted."
  ok "$(wc -l <<<"$before") services will be checked afterwards"

  step "Restart"
  remote "systemctl reboot" >/dev/null 2>&1 || true   # the connection drops here
  info "Fives and Daftar are offline for a minute or two"

  step "Wait for the server"
  new=""
  for ((i = 0; i < 72; i++)); do
    sleep "$wait"; new=$(boot_id)
    [ -n "$new" ] && [ "$new" != "$old" ] && break
    new=""
  done
  [ -n "$new" ] || die "Not back after 6 minutes — open the droplet's Console on DigitalOcean."
  ok "Server is back"

  step "Check every service"
  for ((i = 0; i < 24; i++)); do
    after=$(running_now 2>/dev/null | LC_ALL=C sort || true); missing=$(LC_ALL=C comm -23 <(echo "$before") <(echo "$after"))
    [ -z "$missing" ] && curl -fsS -m 10 "$SYNC_URL/api/health" 2>/dev/null | grep -q '"ok":true' \
      && curl -fsS -m 10 "$DAFTAR_URL/health" 2>/dev/null | grep -q '"status":"ok"' && { ok "Fives, Daftar and every service are running"; return; }
    sleep "$wait"
  done
  [ -z "$missing" ] || { warn "Not running:"; sed 's/^/      /' <<<"$missing"; }
  die "The server restarted, but something is not answering — run Status check."
}

cmd_logs() { step "Server log ($PM2_NAME)"; remote "pm2 logs $PM2_NAME --lines ${1:-60} --nostream"; }

# Today's times in Sanaa beside taqwimalsayegh.com's (also daily on GitHub: prayer-times.yml)
cmd_prayer() {
  step "Prayer times: app and site"
  node scripts/prayer-check/check.mjs "$@" || die "Not equal to the site — see above"
  ok "The app agrees with the site"
}

# ── Dispatch ────────────────────────────────────────────────────────────────
COMMANDS=(health pull test server web release apk phone logs version merge restart prayer)
MENU=(
  health  "Status check — server, website, monitoring, repo"
  pull    "Sync local copy from GitHub + install dependencies"
  test    "Run app tests, server tests and build"
  server  "Deploy server — upload, install, restart, verify"
  web     "Deploy website — build, upload, verify"
  release "Deploy server, then website"
  apk     "Prepare Android release — opens Android Studio"
  phone   "Install test build on connected phone"
  logs    "Show recent server log"
  prayer  "Compare today's prayer times with the site"
  version "New version (code + name) and its pull request"
  merge   "Merge a pull request and update main"
  restart "Restart the whole droplet, then check every service"
)
CONFIRM=" server web release restart "   # changes production: ask first in the menu

run() {
  local c="${1:-}"; shift || true
  [ "$c" = "all" ] && c=release
  if [[ " ${COMMANDS[*]} " == *" $c "* ]]; then
    local t=$SECONDS; "cmd_$c" "$@"; printf '\n%sDone in %ss%s\n' "$D" "$((SECONDS - t))" "$N"
  else
    echo "Usage: scripts/deploy.sh [${COMMANDS[*]}]" | sed 's/ /|/3g'; exit 1
  fi
}

if [ $# -gt 0 ]; then run "$@"; exit; fi

command -v whiptail >/dev/null || die "whiptail not installed — run: sudo apt install whiptail"
while :; do
  title="Quran Fives — Release Console"
  sub="Branch: $(git branch --show-current)   ·   App $(app_version)"
  choice=$(whiptail --title "$title" --menu "$sub\n\nSelect an action:" 22 76 10 "${MENU[@]}" \
    --ok-button "Run" --cancel-button "Quit" 3>&1 1>&2 2>&3) || break
  if [ "$choice" = version ]; then
    v=$(whiptail --inputbox "versionCode versionName (e.g. 51 1.50)" 9 60 3>&1 1>&2 2>&3) || continue
    set -- $v
  elif [ "$choice" = merge ]; then
    v=$(whiptail --inputbox "Pull request number" 9 60 3>&1 1>&2 2>&3) || continue
    set -- $v
  else
    set --
  fi
  if [[ "$CONFIRM" == *" $choice "* ]]; then
    whiptail --title "Confirm" --yesno "This updates production ($choice) from branch '$(git branch --show-current)'.\n\nContinue?" 10 64 \
      --yes-button "Deploy" --no-button "Cancel" || continue
  fi
  clear
  printf '%s%s%s\n' "$B" "$title — $choice" "$N"
  ( run "$choice" "$@" ) || bad "Stopped with an error."
  printf '\nPress Enter to return to the menu… '; read -r _
done
clear
