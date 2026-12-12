#!/bin/bash
# mini-arcade 本機預覽：靜態伺服器（只聽 127.0.0.1）
# 用法：/Users/leon.lei/workspace/mini-arcade/run.sh start|stop|restart|status|logs [n]|open|test
ROOT="/Users/leon.lei/workspace/mini-arcade"
PORT="${MINI_ARCADE_PORT:-8945}"
RUN="$ROOT/.run"; LOG="$RUN/server.log"
mkdir -p "$RUN"

# macOS 的 python3 會再 exec 成 Python.app，$! 的 pid 不可靠 → 一律用 port 找行程
portpid() { lsof -t -nP -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | head -1; }
running() { [ -n "$(portpid)" ]; }

case "$1" in
  start)
    if running; then echo "已在執行：http://127.0.0.1:$PORT/"; exit 0; fi
    cd "$ROOT" && nohup python3 "$ROOT/tools/serve.py" "$PORT" >"$LOG" 2>&1 &
    sleep 0.8
    running && echo "啟動：http://127.0.0.1:$PORT/" || { echo "啟動失敗，看 $LOG"; exit 1; } ;;
  stop)
    if running; then kill "$(portpid)"; sleep 0.5; running && { echo "停止失敗，port $PORT 還在聽"; exit 1; } || echo "已停止"; else echo "沒有在執行"; fi ;;
  restart) "$0" stop; "$0" start ;;
  status) running && echo "執行中 pid $(portpid)：http://127.0.0.1:$PORT/" || { echo "沒有在執行"; exit 1; } ;;
  logs) tail -n "${2:-50}" "$LOG" ;;
  open) "$0" start >/dev/null; open "http://127.0.0.1:$PORT/${2:-}" ;;
  test)
    fail=0
    for f in "$ROOT"/tests/*.test.js; do [ -e "$f" ] || continue; node "$f" || fail=1; done
    [ $fail = 0 ] && echo "全部測試通過" || { echo "有測試失敗"; exit 1; } ;;
  *) echo "用法：$0 start|stop|restart|status|logs [n]|open [路徑]|test"; exit 1 ;;
esac
