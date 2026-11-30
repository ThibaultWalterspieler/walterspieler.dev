#!/usr/bin/env bash
# Builds the VS Code corpus and installs the tools, in the folder given as $1.
# Then: node bench.mjs "$1/corpus" "$1/results.json" 1 5 3
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mkdir -p "$1" && cd "$1" && pwd)"
TAG=1.147.0

# Tools, pinned to the versions measured in November 2026.
mkdir -p "$WORK/tools"
cp "$HERE/configs/package.json" "$WORK/tools/package.json"
(cd "$WORK/tools" && npm install --silent --no-audit --no-fund --save-exact \
  @biomejs/biome@2.6.8 eslint@10.15.0 @eslint/js@10.0.1 typescript-eslint@8.73.0 \
  typescript@6.0.3 prettier@3.10.1 oxlint@1.95.0 oxfmt@0.79.0)

# VS Code's src folder, TypeScript files only, without VS Code's own tool configs.
git clone --quiet --depth 1 --branch "$TAG" --filter=blob:none --sparse \
  https://github.com/microsoft/vscode.git "$WORK/vscode"
git -C "$WORK/vscode" sparse-checkout set src
mkdir -p "$WORK/corpus"
rsync -a --include='*/' --include='*.ts' --include='*.tsx' --exclude='*' \
  --prune-empty-dirs "$WORK/vscode/src" "$WORK/corpus/"

# The same configs for every run; a git repo so bench.mjs can reset formatted files.
cp "$HERE"/configs/{biome.json,eslint.config.js,package.json} "$HERE"/configs/.[a-z]*.json "$WORK/corpus/"
ln -sfn "$WORK/tools/node_modules" "$WORK/corpus/node_modules"
cd "$WORK/corpus"
git init --quiet
git add -A
git -c user.email=bench@local -c user.name=bench commit --quiet -m corpus
echo "Corpus ready: $(git ls-files 'src/**' | wc -l | tr -d ' ') files"
