# Çöken oyun -> "Uygun ayarı bul" -> çalışan ayar kaydedilir; ayrıca iz sürme
import shutil,sys,time
from playwright.sync_api import sync_playwright
P='/tmp/prof11'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/cokme.iso'); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def fr():
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    pg.locator('#shelf > div > button').nth(1).click(); f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=100000); pg.wait_for_timeout(5000); f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=60000)
    print(pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');const i=await Store.installed(g.id);g.exe=i[0];await Store.saveGame(g);return i}")); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1'); pg.wait_for_timeout(500)
    pg.locator('#shelf > div > button').nth(1).click(); f=fr(); f.wait_for_selector('#crash:not([hidden])',timeout=100000); pg.wait_for_timeout(12000); pg.screenshot(path='/home/claude/bw/cokme1.png'); t=f.evaluate('reportText()'); print(t[t.index('hata:'):][:200]); print(t[t.index('Launching'):][:3800]); print(errs)
    if len(sys.argv)>1: pg.evaluate("localStorage.setItem('test','1')")
    t0=time.time(); f.click('#cTune'); pg.wait_for_selector('#tune:not([hidden])',timeout=60000); pg.wait_for_selector('#tuneY:not([hidden])',timeout=200000); print(round(time.time()-t0),'sn',pg.text_content('#tuneT')); pg.screenshot(path='/home/claude/bw/cokme2.png')
    if len(sys.argv)==1:
        pg.click('#tuneY'); pg.wait_for_selector('#frame',state='detached',timeout=60000); pg.wait_for_timeout(800); print(pg.text_content('#msgT'),pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');return [g.exe,g.bpp,g.gfx,g.win]}"))
    else: # hepsini reddet, iz surmeye kadar git
        while pg.locator('#tune:not([hidden])').count():
            if pg.locator('#tuneN:not([hidden])').count(): print(' ',pg.text_content('#tuneT')); pg.click('#tuneN')
            pg.wait_for_timeout(1000)
            if time.time()-t0>480: break
        r=pg.text_content('#repT'); print(len(r)); print('\n'.join(l for l in r.split('\n') if l.startswith('===') )); print(r[-3000:])
    print(errs); c.close()
