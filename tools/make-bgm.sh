#!/bin/bash
# 把素材工廠交來的一首 FLAC 做成遊戲 BGM：交付登記（aimm deliver，帶 usage 標記）→ 照節拍切循環段 → 壓到 -28 LUFS 轉 mp3
# → 寫 bgm.mp3.usage.json（沿用原曲標記＋衍生說明）→ 把循環長度寫進 <slug>/js/audio.js 的 bgmDur
# 用法：tools/make-bgm.sh <slug> <素材工廠下載的 .flac（旁邊要有 .flac.usage.json）>
# 之後還要：README 授權表、tools/check-bgm.js 名單、跑 node tools/check-bgm.js 與 node tests/license.test.js
set -euo pipefail
SLUG="$1"; SRC="$2"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY=/Users/leon.lei/workspace/ai-multimodal/music/.venv/bin/python
AIMM=/Users/leon.lei/workspace/ai-multimodal/aimm
[ -f "$SRC.usage.json" ] || { echo "缺 $SRC.usage.json（沒有標記的素材一律當非商用，不能用）"; exit 1; }
mkdir -p "$ROOT/$SLUG/audio"
TMP="$(mktemp -d)"
cd "$ROOT"
"$AIMM" deliver --to mini-arcade "$SRC:$SLUG/audio/bgm.flac" | tail -1
OUT="$("$PY" -I "$ROOT/tools/bgm-loopcut.py" "$SRC" "$TMP/loop.wav" 2>/dev/null)"
echo "$OUT"
START=$(echo "$OUT" | sed -n 's/.*start \([0-9.]*\)s end \([0-9.]*\)s len \([0-9.]*\)s.*/\1/p')
END=$(echo "$OUT" | sed -n 's/.*start \([0-9.]*\)s end \([0-9.]*\)s len \([0-9.]*\)s.*/\2/p')
LEN=$(echo "$OUT" | sed -n 's/^samples [0-9]* seconds \([0-9.]*\)$/\1/p')
I=$(ffmpeg -hide_banner -nostats -i "$TMP/loop.wav" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated loudness" | tail -1 | awk '{print $2}')
G=$(python3 -c "print(-28-($I))")
ffmpeg -hide_banner -loglevel error -y -i "$TMP/loop.wav" -af "volume=${G}dB" -ar 44100 -b:a 128k "$SLUG/audio/bgm.mp3"
python3 - "$SLUG" "$START" "$END" "$LEN" <<'EOF'
import json, re, sys, datetime
slug, start, end, ln = sys.argv[1:]
d = json.load(open(f'{slug}/audio/bgm.flac.usage.json'))
d.setdefault('usage_notes', []).append(f'bgm.mp3 由 bgm.flac 衍生：照節拍切出 {start}–{end} 秒的循環段（{float(ln):g} 秒，接縫 40ms 交叉淡化），音量壓到 -28 LUFS，轉 mp3 128k（mini-arcade {datetime.date.today()}）')
json.dump(d, open(f'{slug}/audio/bgm.mp3.usage.json', 'w'), ensure_ascii=False, indent=1)
p = f'{slug}/js/audio.js'; s = open(p).read()
s2 = re.sub(r"bgm: 'audio/bgm.mp3', bgmDur: [0-9.]+", f"bgm: 'audio/bgm.mp3', bgmDur: {float(ln):g}", s)
if s2 == s and f'bgmDur: {float(ln):g}' not in s: sys.exit(f'{p} 找不到 bgm: \'audio/bgm.mp3\', bgmDur: …')
open(p, 'w').write(s2)
print('usage', d['usage'], [c['type'] for c in d.get('usage_conditions', [])], '｜bgmDur', float(ln))
EOF
ffmpeg -hide_banner -nostats -i "$SLUG/audio/bgm.mp3" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated loudness" | tail -1
rm -rf "$TMP"
