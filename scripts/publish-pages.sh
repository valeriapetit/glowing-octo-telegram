#!/usr/bin/env bash
# Copies ONLY the website (app/) into the public "home-sweet-home" repo for GitHub Pages.
# Database files, tests, guide and roadmap stay in this private repo.
# Usage: scripts/publish-pages.sh /path/to/home-sweet-home-checkout
set -euo pipefail
dest="${1:?give the path of the public repo checkout}"
src="$(cd "$(dirname "$0")/.." && pwd)/app"
find "$dest" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R "$src"/. "$dest"/
rm -f "$dest/vercel.json"
touch "$dest/.nojekyll"
cat > "$dest/README.md" <<'TXT'
# Home Sweet Home (alpha)

Companion for first-time condo owners in Quebec. This repository only hosts the published website.

© 2026 the owner of github.com/valeriapetit. All rights reserved. No licence is granted to copy, modify or redistribute this code.
TXT
cat > "$dest/LICENSE" <<'TXT'
Copyright (c) 2026 the owner of github.com/valeriapetit. All rights reserved.

This code is published only so the website can be served. No permission is granted
to copy, modify, distribute or use it, in whole or in part, without written consent.
TXT
echo "Copied app/ to $dest"
