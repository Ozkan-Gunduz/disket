import subprocess,shutil
from playwright.sync_api import sync_playwright
# eski surumun veritabani: v1, blobs icinde Blob
shutil.rmtree('/tmp/prof4',ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/prof4',executable_path='/usr/bin/google-chrome',viewport={'width':402,'height':758},has_touch=True,is_mobile=True,device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:'OPFS' in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:8124/licenses/index.html')
    pg.evaluate("""()=>new Promise((ok,no)=>{const r=indexedDB.open('disket',1);r.onupgradeneeded=()=>{r.result.createObjectStore('games',{keyPath:'id'});r.result.createObjectStore('blobs')};r.onsuccess=()=>{const t=r.result.transaction(['games','blobs'],'readwrite');t.objectStore('games').put({id:'gx',name:'FA FM 2000',kind:'iso',size:9,added:1,exes:[],exe:'e:/a.exe'});t.objectStore('blobs').put(new Blob(['x']),'gx');t.objectStore('blobs').put(new Blob(['y']),'wine');t.oncomplete=()=>{r.result.close();localStorage.setItem('disket-demo','1');localStorage.setItem('disket-run',JSON.stringify({id:'gx',name:'FA FM 2000'}));ok()}}})""")
    pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_timeout(2500); print(pg.text_content('#msgT')); print(pg.evaluate("[...document.querySelectorAll('.disk b')].map(b=>b.textContent)"),'depo',pg.evaluate("Store.backend()"),'sys gizli',pg.evaluate("document.getElementById('sys').hidden")); pg.screenshot(path='/home/claude/bw/mig.png'); print(errs); c.close()
