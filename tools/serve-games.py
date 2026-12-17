#!/usr/bin/env python3
"""上架前遊戲的試玩伺服器：只聽 127.0.0.1，手機經 Tailscale 連。
/ → 遊戲清單，/game-xxx/ → games/game-xxx/web/。其他檔案（原始碼說明、.git、金鑰）一律看不到。
用法：tools/serve-games.sh start|stop|status"""
import html
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

GAMES = Path(__file__).resolve().parent.parent / "games"
NONE = str(GAMES / "__not_found__")


def games():
    return sorted(p.name for p in GAMES.iterdir() if re.fullmatch(r"game-[a-z0-9-]+", p.name) and (p / "web" / "index.html").is_file())


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path == "/":
            return self.home()
        super().do_GET()

    def home(self):
        links = "".join(f'<a href="/{n}/">{html.escape(title(n))}</a>' for n in games())
        body = f"""<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>上架前試玩</title>
<style>body{{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;box-sizing:border-box;text-align:center;font:17px/1.6 system-ui,"PingFang TC",sans-serif;background:#f6f1e7;color:#2c2530}}a{{display:block;min-width:260px;padding:16px 24px;border-radius:14px;background:#2c2530;color:#fff;text-decoration:none;font-weight:700}}</style>
<h1>上架前試玩</h1>{links}</html>""".encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        parts = unquote(urlsplit(path).path).split("/", 2)
        name, rel = parts[1], parts[2] if len(parts) > 2 else None
        if name not in games() or any(p.startswith(".") for p in Path(rel or "").parts):
            return NONE
        base = (GAMES / name / "web").resolve()
        if rel is None:
            return str(base)  # 少了結尾斜線：父類別會轉址補上
        target = (base / rel).resolve()
        if not target.is_relative_to(base):
            return NONE
        return str(target) + ("/" if not rel or rel.endswith("/") else "")

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


def title(name):
    m = re.search(r"<title>(.*?)</title>", (GAMES / name / "web" / "index.html").read_text("utf-8"), re.S)
    return html.unescape(m.group(1).strip()) if m else name


class Server(ThreadingHTTPServer):
    request_queue_size = 64


if __name__ == "__main__":
    Server(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
