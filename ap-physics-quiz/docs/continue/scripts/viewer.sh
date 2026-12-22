#!/usr/bin/env bash
# viewer.sh "hash:name hash:name ..." : checks repo pages in the real viewer (light), plus the map and progress (dark)
S=/tmp/claude-0/s/039514690110/scratchpad; cd /home/user/storage/ap-physics-quiz
rm -rf $S/emu/site && mkdir -p $S/emu/site && git ls-files . | grep -vE '^(tools/|docs/|examples/)|\.md$|^data/guide/|^data/(notes|formulas)-' | while read -r f; do mkdir -p "$S/emu/site/$(dirname $f)"; cp "$f" "$S/emu/site/$f"; done
L=$(for x in $1; do printf "['#%s', '%s'], " "${x%%:*}" "${x##*:}"; done)
cd $S/emu && python3 - "$L" <<'PY'
import sys
s=open('look-v3.txt').read(); o="[['#progress', 'progress'], ['#recap-1.1', 'recap'], ['#learn-1.5', 'lesson15'], ['#reviews', 'reviews']]"
assert s.count(o)==1; open('look-v4.txt','w').write(s.replace(o,'['+sys.argv[1].rstrip(', ')+']'))
PY
timeout 110 bash look-v4.txt 2>&1 | grep -v "^\[frame" | cut -c1-900
