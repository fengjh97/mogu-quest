#!/bin/bash
# 构建并发布到 gh-pages 分支(GitHub Pages)
set -e
cd "$(dirname "$0")/.."
npm run build
cd dist
git init -q
git checkout -qb gh-pages
git add -A
git -c user.name="fengjh97" -c user.email="fjh83639@gmail.com" commit -qm "deploy $(date +%F-%H%M)"
git push -f https://github.com/fengjh97/mogu-quest.git gh-pages:gh-pages
cd ..
rm -rf dist/.git
echo "✅ deployed → https://fengjh97.github.io/mogu-quest/"
