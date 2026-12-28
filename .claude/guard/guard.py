#!/usr/bin/env python3
# lei-tools:guard 轉發檔（install.py 產生，勿手改）：程式在 lei-tools 一份，這裡只指過去；規則在同目錄 rules.json。
# 找不到 guard.py 時 hook 一律放行（守門壞了不能卡工作），selftest 會報 FAIL。
import glob
import os
import re
import sys
from pathlib import Path

REPO = str(Path(__file__).resolve().parents[2])
REL = "skills/guard/scripts/guard.py"
MARKET = os.path.expanduser("~/workspace/claude-ws/lei-marketplace/plugins/lei-tools/" + REL)


def newest_cache():
    found = glob.glob(os.path.expanduser("~/.claude/plugins/cache/*/lei-tools/*/" + REL))
    return sorted(found, key=lambda p: [int(x) for x in re.findall(r"\d+", p.split("/lei-tools/")[1].split("/")[0])], reverse=True)


for cand in [os.environ.get("GUARD_SCRIPT"), MARKET, *newest_cache()]:
    if cand and os.path.isfile(cand):
        os.execv(sys.executable, [sys.executable, "-I", cand, "--project", REPO, *sys.argv[1:]])
if sys.argv[1:2] == ["selftest"]:
    print("FAIL guard 找不到 lei-tools 的 guard.py（~/workspace/claude-ws/lei-marketplace 或 plugin cache）")
    sys.exit(1)
sys.exit(0)
