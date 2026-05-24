#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
NODE_PATH="$SKILL_DIR/node_modules${NODE_PATH:+:$NODE_PATH}" \
  node "$SCRIPT_DIR/generate-chatgpt-image-playwright.js" "$@"
