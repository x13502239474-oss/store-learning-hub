#!/usr/bin/env bash
# scripts/check.sh — store-learning-hub fast verification entrypoint (local, cloud, PR CI)

set -u
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR" || exit 1

FAILED=()

run_step() {
  local label="$1"
  shift
  echo "==> [check] $label"
  if ! "$@"; then
    FAILED+=("$label")
    echo "FAIL: $label" >&2
  fi
}

if [ ! -d "node_modules" ]; then
  run_step "npm ci" npm ci --no-audit --no-fund
fi

run_step "typecheck" npm run typecheck
run_step "build with GitHub Pages subpath (VITE_BASE=/store-learning-hub/)" env VITE_BASE=/store-learning-hub/ npm run build
run_step "acceptance smoke tests" env VITE_BASE=/store-learning-hub/ node --test tests/acceptance/smoke.test.mjs

if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "" >&2
  echo "=== FAILED CHECKS (${#FAILED[@]}) ===" >&2
  for item in "${FAILED[@]}"; do
    echo " - $item" >&2
  done
  exit 1
fi

echo "==> All checks passed."
exit 0
