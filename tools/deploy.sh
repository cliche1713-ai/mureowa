#!/usr/bin/env bash
# dist/를 웹 폴더로 옮긴다. 사용: WEB_ROOT=/srv/www/mureowa tools/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${WEB_ROOT:?WEB_ROOT를 정해 주세요}"
node tools/build.mjs
find dist -type d -exec chmod 755 {} +
find dist -type f -exec chmod 644 {} +
rsync -a --delete-after dist/ "$WEB_ROOT/"
