#!/usr/bin/env bash
# .claude/hooks/on-stop.sh
# Official Stop hook pattern ("Rethinking Claude Code best practices", Dec 2026).
# Runs scripts/check.sh in cloud sessions (or locally when CLAUDE_ENFORCE_LOCAL_HOOK=1).
# Exit 0 = allow Claude to stop; Exit 2 = block stop & feed stderr back to Claude.

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ] && [ "${CLAUDE_ENFORCE_LOCAL_HOOK:-}" != "1" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 2

TRIES_FILE="${TMPDIR:-/tmp}/claude-check.tries"
LOG_FILE="${TMPDIR:-/tmp}/claude-check.log"

# Checks pass -> allow stop
if bash scripts/check.sh > "$LOG_FILE" 2>&1 < /dev/null; then
  rm -f "$TRIES_FILE"
  exit 0
fi

# Circuit breaker: stop retrying after 3 consecutive failures
echo try >> "$TRIES_FILE"
if [ "$(wc -l < "$TRIES_FILE")" -gt 3 ]; then
  rm -f "$TRIES_FILE"
  echo '{"systemMessage": "scripts/check.sh is still failing after three tries"}'
  exit 0
fi

# Send failure tail back to Claude via stderr and exit 2
echo "scripts/check.sh failed:" >&2
tail -n 80 "$LOG_FILE" | tail -c 8000 >&2
echo "If a check is wrong or you can't reach something, don't work around it. Say what's blocking you." >&2
echo "Checks failed"
exit 2
