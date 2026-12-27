#!/bin/bash
# 吃 CPU 的指令（測試、量難度、建置、模擬器測試）一律用這支跑：全機一次只跑一支、優先權最低、每支最多 3 個程序
# 用法：tools/quiet.sh <指令…>　（在任何資料夾都可以，用絕對路徑叫）
# 起因：2026-12-27 三個子代理同時測試，load 130，使用者的其他服務沒反應。使用者 23:46：「以後你的測試不要一次開太多, 不然其他服務無法運作」
[ $# -gt 0 ] || { echo "用法：tools/quiet.sh <指令…>"; exit 2; }
[ -n "$QUIET_IN" ] && exec "$@"   # 裡面再叫一次：已經輪到了，直接跑
L=${QUIET_LOCK:-$HOME/.cache/mini-arcade-quiet.lock}
mkdir -p "${L%/*}"
# lockf 由系統管鎖：程序被砍掉也會自動放開，不會卡死
export QUIET_IN=1 LANES=${LANES:-3} GRADLE_OPTS="$GRADLE_OPTS -Dorg.gradle.workers.max=2 -Dorg.gradle.priority=low"
exec /usr/bin/lockf -k "$L" nice -n 19 "$@"
