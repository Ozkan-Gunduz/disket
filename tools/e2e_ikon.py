import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof14'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:'Simge' in m.text and errs.append(m.text)); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    def ekle(yol): 
        n=pg.locator('#shelf > div').count(); pg.set_input_files('#file',[]); pg.set_input_files('#file',yol); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("n=>document.querySelectorAll('#shelf > div').length==n+1",arg=n,timeout=60000); pg.wait_for_timeout(700)
    ekle('/home/claude/bw/big/top.iso'); ekle('/home/claude/bw/big/TOP.EXE'); print('zip simgesi',pg.locator('.disk .ico').count())
    def fr(n=1):
        pg.wait_for_timeout(400); pg.locator('#shelf > div > button').nth(n).click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: break
            pg.wait_for_timeout(100)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=120000); return f
    def close(f): f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=60000); pg.wait_for_timeout(600)
    f=fr(); pg.wait_for_timeout(5000); close(f)
    S="async a=>{const g=(await Store.games()).find(x=>x.kind==='iso');Object.assign(g,a);await Store.saveGame(g)}"
    pg.evaluate(S,{'exe':'c:/Program Files/Menajer 2001/menajer.exe','name':'Menajer 2001'}); pg.reload(); pg.wait_for_selector('.cd .big',timeout=8000); g=pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');return [g.tint,g.icon.length,g.iconFor]}"); print('kurulu simge',g); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/bw/kutu1.png')
    f=fr(); pg.wait_for_timeout(4000); f.click('#bMenu'); f.click('#bCover'); pg.wait_for_timeout(1500); print(f.text_content('#bCover')); f.click('#pClose'); close(f); print('kapak',pg.locator('.cd .shot').count()); pg.screenshot(path='/home/claude/bw/kutu2.png')
    # DirectDraw yollari: kapak alinabiliyor mu (otomatik)
    for gfx in ('cnc','','gdi'):
        pg.evaluate(S,{'exe':'c:/Program Files/Menajer 2001/ddr.exe','gfx':gfx,'cover':'','coverMine':False,'cncUsed':True}); pg.reload(); pg.wait_for_selector('.cd'); f=fr(); pg.wait_for_timeout(7000); print('ddraw',gfx or 'webgl',f.evaluate("async()=>{const s=await grab();return ['kapak '+(s?s.length:'YOK')]}")); f.evaluate("async()=>{cover.img=await grab();cover.mine=true}"); close(f); pg.screenshot(path='/home/claude/bw/kutu-'+(gfx or 'webgl')+'.png')
    print(errs); c.close()
