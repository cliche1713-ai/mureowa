#!/usr/bin/env bash
# dist/를 웹 폴더로 옮긴다. 사용: WEB_ROOT=<웹 폴더> tools/deploy.sh
# 화면이 부르는 파일, HTML, 새 주를 알리는 now.json 순서로 올린다. 지난 판의 답 파일은 지우지 않는다.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${WEB_ROOT:?WEB_ROOT를 정해 주세요}"
node tools/build.mjs
find dist -type d -exec chmod 755 {} +
find dist -type f -exec chmod 644 {} +
rsync -a --exclude='*.html' --exclude='/data/now.json' dist/ "$WEB_ROOT/"
rsync -a --exclude='/data/now.json' dist/ "$WEB_ROOT/"
rsync -a dist/ "$WEB_ROOT/"
