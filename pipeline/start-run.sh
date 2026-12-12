#!/usr/bin/env bash
# Creates a private evidence folder for one orchestration run from the tracked templates.
# Usage: bash pipeline/start-run.sh <feature-number> <feature-slug>
set -eu

cd "$(dirname "$0")/.." || exit 1

FEATURE_NUMBER="${1:-}"
FEATURE_SLUG="${2:-}"

case "$FEATURE_NUMBER" in
  ''|*[!0-9]*)
    echo "usage: bash pipeline/start-run.sh <feature-number> <feature-slug>" >&2
    exit 2
    ;;
esac

SAFE_SLUG="$(printf '%s' "$FEATURE_SLUG" \
  | tr '[:upper:]' '[:lower:]' \
  | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
if [ -z "$SAFE_SLUG" ]; then
  echo "feature-slug must contain at least one letter or digit" >&2
  exit 2
fi

TEMPLATE="pipeline/run-evidence-template"
if [ ! -d "$TEMPLATE" ]; then
  echo "missing run evidence template: $TEMPLATE" >&2
  exit 1
fi

RUN_ID="$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short HEAD 2>/dev/null || printf 'no-commit')-${RANDOM}"
RUN_DIR="pipeline/runs/feature-${FEATURE_NUMBER}-${SAFE_SLUG}/${RUN_ID}"
mkdir -p "$RUN_DIR"
cp -R "$TEMPLATE/." "$RUN_DIR/"

BRANCH="$(git branch --show-current 2>/dev/null || printf 'unknown')"
STARTED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
{
  printf '# Orchestration run\n\n'
  printf -- '- Feature: %s (%s)\n' "$FEATURE_NUMBER" "$SAFE_SLUG"
  printf -- '- Run ID: %s\n' "$RUN_ID"
  printf -- '- Branch at start: `%s`\n' "$BRANCH"
  printf -- '- Started (UTC): %s\n' "$STARTED_AT"
  printf -- '- Status: in progress\n'
  printf -- '- Current stage: 0 - memory read\n'
  printf -- '- Resume point: none\n'
} > "$RUN_DIR/manifest.md"

printf '%s\n' "$RUN_DIR"
