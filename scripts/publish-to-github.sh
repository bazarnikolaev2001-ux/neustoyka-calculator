#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
GH_BIN="$ROOT/.tools/gh/gh_2.95.0_macOS_arm64/bin/gh"

if [[ -x "$GH_BIN" ]]; then
  GH="$GH_BIN"
elif command -v gh >/dev/null 2>&1; then
  GH="$(command -v gh)"
else
  echo "GitHub CLI (gh) не найден. Установите: https://cli.github.com/"
  exit 1
fi

cd "$ROOT"

if ! "$GH" auth status >/dev/null 2>&1; then
  echo "Сначала войдите в GitHub:"
  echo "  $GH auth login -h github.com -p https -w"
  exit 1
fi

REPO_NAME="neustoyka-calculator"

if ! "$GH" repo view "$REPO_NAME" >/dev/null 2>&1; then
  "$GH" repo create "$REPO_NAME" \
    --public \
    --description "Калькулятор неустойки по ст. 395 ГК РФ" \
    --source . \
    --remote origin \
    --push
else
  if ! git remote get-url origin >/dev/null 2>&1; then
    "$GH" repo set-default "$REPO_NAME"
    git remote add origin "$("$GH" repo view "$REPO_NAME" --json url -q .url).git"
  fi
  git push -u origin main
fi

echo ""
echo "Готово: $("$GH" repo view "$REPO_NAME" --json url -q .url)"
