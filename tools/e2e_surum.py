"""0.9 -> 0.11 -> yeni sürüm güncellemesi, telefondaki kötü durumla: sayfa tazelenmiş, betikler hâlâ 10 dakikalık önbellekte. Karışmamalı.
Kullanım: e2e_surum.py <eski site klasörü> [<ara site klasörü>]"""
import sys, shutil, threading, functools, http.server, os
from playwright.sync_api import sync_playwright
YENI = os.path.join(os.path.dirname(__file__), '..', 'site'); kok = [None]; istek = []
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p): self.directory = kok[0]; return super().translate_path(p)
    def end_headers(self): self.send_header('Cache-Control', 'max-age=600' if '.js' in self.path else 'max-age=0'); super().end_headers()
    def send_head(self): del self.headers['If-Modified-Since']; return super().send_head()  # tarihe göre 304 verme
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8133), H); threading.Thread(target=s.serve_forever, daemon=True).start()
shutil.rmtree('/tmp/psurum', ignore_errors=True); hata = 0
def bak(g):
    return g.evaluate("""()=>({etiket:[...document.querySelectorAll('.disk')].every(d=>d.querySelector('.label')||false), kart:document.querySelectorAll('.disk,.cd').length, app:[...document.scripts].map(x=>x.src.split('/').pop()).pop()})""")
with sync_playwright() as p:
    c = p.chromium.launch_persistent_context('/tmp/psurum', executable_path='/usr/bin/google-chrome', viewport={'width': 402, 'height': 758}); g = c.new_page()
    for ad in sys.argv[1:] + [YENI]:
        kok[0] = os.path.abspath(ad)
        for k in range(2):
            (g.reload if istek else lambda: g.goto('http://127.0.0.1:8133/'))(); istek.append(1); g.wait_for_selector('#shelf > div'); g.wait_for_timeout(2500); print(os.path.basename(kok[0]), k + 1, bak(g))
    r = bak(g); assert r['etiket'] and '?v=' in r['app'], r
    g.screenshot(path='/tmp/surum.png')
    # çevrimdışı açılış
    s.shutdown(); s.server_close(); g.goto('http://127.0.0.1:8133/'); g.wait_for_selector('#shelf > div'); print('cevrimdisi', bak(g)); c.close()
