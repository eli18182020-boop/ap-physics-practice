#!/usr/bin/env bash
# push.sh "commit subject" : commits ap-physics-quiz in both repositories and pushes; then lists files that differ from the live site
set -euo pipefail
MSG="$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T1xsvCA9qSD4LQETPGB8BF"
try() { for i in 1 2 3 4; do "$@" && return 0; sleep $((2**i)); done; return 1; }
cd /home/user/storage && git add -A ap-physics-quiz && git commit -q -m "$MSG" && try git push -q -u origin claude/blissful-cori-11e8n3 && git log --oneline -1
git ls-files ap-physics-quiz | while read -r f; do mkdir -p "/home/user/ap-physics-practice/$(dirname "$f")"; cp "$f" "/home/user/ap-physics-practice/$f"; done
cd /home/user/ap-physics-practice && git add -A && git commit -q -m "$MSG" && try git -c push.negotiate=true push -q origin main && git log --oneline -1
