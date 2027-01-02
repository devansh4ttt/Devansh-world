#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

REPO_URL="https://github.com/devansh4ttt/Devansh-world.git"
BRANCH="main"

echo "=== Devansh Digital Identity v6.0.0 (Dual-Surface Android + Desktop Studio) -> GitHub ==="

if [ -z "$(git config --global user.name || true)" ]; then
  git config --global user.name "Devansh Mishra"
fi
if [ -z "$(git config --global user.email || true)" ]; then
  git config --global user.email "devansh003@yahoo.com"
fi

if [ ! -d ".git" ]; then
  git init
fi

git branch -M "$BRANCH"
git add -A
git commit -m "Release v6.0.0: Dual-Surface Architecture (Kinetic Pocket OS for Android + Swiss-Editorial Studio for Desktop)" || echo "No new changes."

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REPO_URL"
else
  git remote add origin "$REPO_URL"
fi

git push -u origin "$BRANCH" --force
echo ""
echo "Pushed! Cloudflare Workers Free Tier will auto-build and update https://devansh-world.web0studio.workers.dev"
