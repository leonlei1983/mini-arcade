#!/bin/bash
# 上架前遊戲試玩網址。用法：tools/serve-games.sh start | stop | status
cd "$(dirname "$0")/.." || exit 1
PORT=8941; PIDF=.run/serve-games.pid; mkdir -p .run
alive() { [ -s "$PIDF" ] && ps -p "$(cat "$PIDF")" -o command= 2>/dev/null | grep -q "tools/serve-games.py"; }
case "$1" in
  start)
    alive && { echo "已在跑 :$PORT"; exit 0; }
    lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null && { echo "port $PORT 被別的程式占用"; exit 1; }
    nohup python3 tools/serve-games.py $PORT >.run/serve-games.log 2>&1 </dev/null & echo $! >"$PIDF"
    sleep 1; alive && echo "已啟動 http://127.0.0.1:$PORT" || { cat .run/serve-games.log; exit 1; } ;;
  stop) alive && kill "$(cat "$PIDF")"; : >"$PIDF"; echo "已停止" ;;
  status) alive && echo "在跑 :$PORT" || { echo "沒在跑"; exit 1; } ;;
  *) sed -n 2p "$0"; exit 1 ;;
esac
