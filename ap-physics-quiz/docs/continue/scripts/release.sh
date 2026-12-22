#!/usr/bin/env bash
# Puts reviewed content into the repository: release.sh "1.2 1.3 ..." "1 2 ..."  (lessons, then units whose guide is done)
# Only what is named is copied, so work in progress never gets in. Then rebuilds the guide, cards, formulas and index.
set -euo pipefail
S=/tmp/claude-0/s/039514690110/scratchpad; P=$S/phys; R=/home/user/storage/ap-physics-quiz
for id in ${1:-}; do node $P/tools/check-lessons.js $P $id --quiet >/dev/null || { echo "STOP: $id has problems"; exit 1; }; cp $P/data/lessons/$id.json $R/data/lessons/; done
mkdir -p $R/data/guide
for u in ${2:-}; do for f in guide/u$u notes-u$u formulas-u$u; do [ -f $P/data/$f.json ] && cp $P/data/$f.json $R/data/$f.json; done; done
cd $R && node tools/build-content.js .
for f in data/guide.json data/notes.json data/lessons/index.json formulas.js; do cp $R/$f $P/$f; done
cd /home/user/storage && git status --short
