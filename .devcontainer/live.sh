#!/usr/bin/env bash
# Runs the Dealflo preview and keeps it up to date: every minute it pulls new commits for this branch from GitHub,
# and the page reloads by itself. Local edits are never overwritten (it only fast-forwards).
cd "$(dirname "$0")/../web" || exit 1
test -f .env.local || cp .env.demo .env.local
(
  while sleep 60; do
    before=$(git rev-parse HEAD)
    if git pull --ff-only -q 2>/dev/null && [ "$(git rev-parse HEAD)" != "$before" ]; then
      echo "[preview] Updated to $(git log -1 --format='%h %s')"
      git diff --name-only "$before" HEAD | grep -q 'package.*json' && npm install --silent && echo "[preview] Installed new packages"
    fi
  done
) &
echo "[preview] Starting Dealflo on port 3000. Open the Ports tab if a browser tab doesn't open."
exec npm run dev
