import time,sys
from playwright.sync_api import sync_playwright
def fr(pg):
    while True:
        f=next((x for x in pg.frames if 'play.html' in x.url),None)
        if f: return f
        pg.wait_for_timeout(100)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/prof',executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':852,'height':393},has_touch=True,is_mobile=True,device_scale_factor=2)
    pg=c.new_page(); logs=[]; pg.on('console',lambda m:logs.append(m.text)); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
    pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/iso/deneme.iso'); pg.wait_for_selector('#dlg[open]'); print(pg.evaluate("[...document.querySelectorAll('#fExe option')].map(o=>o.value)")); pg.screenshot(path='/home/claude/bw/iso-dlg.png')
    pg.select_option('#fCtl','keys'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2")
    def run(n,wait=12000):
        t=time.time(); pg.locator('#shelf > div > button').nth(n).click(); f=fr(pg)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=200000); print('pencere',round(time.time()-t,1)); pg.wait_for_timeout(wait); return f
    f=run(1); pg.screenshot(path='/home/claude/bw/iso-1.png'); r=f.evaluate("report()"); print({k:r[k] for k in ('program','wasm_bellek_mb','dosya_okuma','ses','hata')}, 'js heap MB',pg.evaluate("performance.memory.usedJSHeapSize>>20"))
    f.click('#bMenu'); f.click('#bScan'); pg.wait_for_timeout(500); print(f.evaluate("[...document.querySelectorAll('#prog button')].map(b=>b.textContent)"))
    if f.locator('#prog button').count(): f.locator('#prog button').first.click(); pg.wait_for_timeout(300)
    f.click('#pClose'); f.click('#bExit'); pg.wait_for_selector('#frame',state='detached',timeout=15000)
    f=run(1,4000); pg.screenshot(path='/home/claude/bw/iso-2.png'); r=f.evaluate("report()"); print({k:r[k] for k in ('program','acilis_sn','ses','hata')}); f.click('#bExit'); pg.wait_for_selector('#frame',state='detached',timeout=15000)
    # yorumlayıcı motor
    pg.locator('.meta button').first.click(); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_timeout(400)
    f=run(0,6000); pg.screenshot(path='/home/claude/bw/int.png'); r=f.evaluate("report()"); print({k:r[k] for k in ('motor','acilis_sn','wasm_bellek_mb','ses','hata')}); print(f.evaluate("Object.keys(Module).filter(k=>/SDL|udio/.test(k))"))
    print('\n'.join(l[:200] for l in logs if 'ERR' in l or 'Unable' in l)[:2500]); c.close()
