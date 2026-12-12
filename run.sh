#!/bin/bash
# mini-arcade 本機預覽：靜態伺服器（只聽 127.0.0.1）
# 用法：/Users/leon.lei/workspace/mini-arcade/run.sh start|stop|restart|status|logs [n]|open|test
ROOT="/Users/leon.lei/workspace/mini-arcade"
PORT="${MINI_ARCADE_PORT:-8945}"
RUN="$ROOT/.run"; PIDF="$RUN/server.pid"; LOG="$RUN/server.log"
mkdir -p "$RUN"

running() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

case "$1" in
  start)
    if running; then echo "已在執行：http://127.0.0.1:$PORT/"; exit 0; fi
    cd "$ROOT" && nohup python3 "$ROOT/tools/serve.py" "$PORT" >"$LOG" 2>&1 &
    echo $! > "$PIDF"; sleep 0.5
    running && echo "啟動：http://127.0.0.1:$PORT/" || { echo "啟動失敗，看 $LOG"; exit 1; } ;;
  stop)
    running && kill "$(cat "$PIDF")" && echo "已停止" || echo "沒有在執行"; rm -f "$PIDF" ;;
  restart) "$0" stop; "$0" start ;;
  status) running && echo "執行中 pid $(cat "$PIDF")：http://127.0.0.1:$PORT/" || { echo "沒有在執行"; exit 1; } ;;
  logs) tail -n "${2:-50}" "$LOG" ;;
  open) "$0" start >/dev/null; open "http://127.0.0.1:$PORT/${2:-}" ;;
  test)
    fail=0
    for f in "$ROOT"/tests/*.test.js; do [ -e "$f" ] || continue; node "$f" || fail=1; done
    [ $fail = 0 ] && echo "全部測試通過" || { echo "有測試失敗"; exit 1; } ;;
  *) echo "用法：$0 start|stop|restart|status|logs [n]|open [路徑]|test"; exit 1 ;;
esac
