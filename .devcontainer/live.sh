#!/usr/bin/env bash
# Dealflo preview. Starts straight away with the live-reload dev server, builds a fast production version
# in the background and switches to it (pages then load near-instantly). Every minute it pulls new commits
# for this branch and rebuilds in the background, swapping over only when the new build works.
# DEALFLO_PREVIEW_MODE=dev keeps the dev server only (changes show as you edit files).
cd "$(dirname "$0")/../web" || exit 1
test -f .env.local || cp .env.demo .env.local   # Next.js reads it itself
export ALLOW_MEMORY_STORE=true
NEXT=./node_modules/.bin/next
port_busy() { (exec 3<>/dev/tcp/127.0.0.1/3000) 2>/dev/null; }
MODE=${DEALFLO_PREVIEW_MODE:-fast}
LOG=/tmp/dealflo-build.log
pid=""; slot=""

serve_dev() { $NEXT dev --turbopack -p 3000 & pid=$!; }
build() { echo "[preview] Building the fast version ($1)…"; NEXT_DIST_DIR=$1 $NEXT build >"$LOG" 2>&1; }
serve_built() { NEXT_DIST_DIR=$1 $NEXT start -p 3000 & pid=$!; slot=$1; }
swap_to() { # stop whatever is on port 3000, then serve the new build
  [ -n "$pid" ] && kill "$pid" 2>/dev/null && wait "$pid" 2>/dev/null
  for _ in $(seq 20); do port_busy || break; sleep 1; done
  port_busy && pkill -f 'next-server|next (dev|start)' 2>/dev/null && sleep 2
  serve_built "$1"; echo "[preview] Now serving the fast version. It updates itself when new commits arrive."
}
cleanup() { [ -n "$pid" ] && kill "$pid" 2>/dev/null; exit 0; }
trap cleanup INT TERM

echo "[preview] Starting Dealflo on port 3000. Open the Ports tab if a browser tab doesn't open."
serve_dev
if [ "$MODE" = fast ]; then
  if build .next-a; then swap_to .next-a; else echo "[preview] The fast build didn't work (details in $LOG). Staying on the dev server."; MODE=dev; fi
fi

while sleep 60; do
  before=$(git rev-parse HEAD)
  git pull --ff-only -q 2>/dev/null || continue
  [ "$(git rev-parse HEAD)" = "$before" ] && continue
  echo "[preview] Updated to $(git log -1 --format='%h %s')"
  if git diff --name-only "$before" HEAD | grep -q 'web/package.*json'; then npm install --silent && echo "[preview] Installed new packages"; fi
  if [ "$MODE" = fast ]; then
    next_slot=$([ "$slot" = .next-a ] && echo .next-b || echo .next-a)
    if build "$next_slot"; then swap_to "$next_slot"; else echo "[preview] The new version didn't build (details in $LOG). Still serving the last good one."; fi
  fi
done
