"""本機預覽用靜態伺服器：只聽 127.0.0.1、擋隱藏目錄、不快取（手機/瀏覽器才不會吃舊檔）。"""
import http.server, sys, os

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def send_head(self):
        parts = self.path.split('?')[0].split('/')
        if any(p.startswith('.') and p not in ('', '.', '..') for p in parts) or (parts[1:2] == ['refs']):
            self.send_error(404)
            return None
        return super().send_head()

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8945
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
