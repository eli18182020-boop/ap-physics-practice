#!/usr/bin/env bash
# every test, four at a time; one line each, failures shown. par.sh [app folder] [port], normally phys 8766
cd /tmp/claude-0/s/039514690110/scratchpad; mkdir -p t8/out; D=${1:-phys}; export BASE=http://127.0.0.1:${2:-8766}/index.html
one() { local n=$1; shift; timeout 170 "$@" > t8/out/$n.txt 2>&1; echo "$n rc=$? $(tail -1 t8/out/$n.txt | cut -c1-100)"; grep -E '^(FAIL|ERROR)' t8/out/$n.txt | head -5 | cut -c1-250; }
export -f one
printf '%s\n' "store node conv/store-test.js $D" "engine node conv/etest.js $D" "expr node t6/exprtest.js" "smoke node conv/smoke.js" "flow node conv/flow.js" "flowunit env CARD=unit node conv/flow.js" "flow2 node conv/flow2.js" "fx node conv/fx.js" "comm node conv/comm.js" "friend node conv/friend.js" "twodev node conv/twodev.js" "forms node conv/forms.js" "dgtest node conv/dgtest.js" "learn node conv/learntest.js" "learnv2 node conv/v2test.js" "reviewfix node conv/reviewfix.js" "quick node conv/quicktest.js" "units node conv/unitstest.js" | xargs -P 4 -I{} bash -c 'one {}'
