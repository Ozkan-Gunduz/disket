import sys,time,json
from playwright.sync_api import sync_playwright
out='/home/claude/bw/e2e'; W,H=(852,393)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':393,'height':852},device_scale_factor=2,has_touch=True,is_mobile=True)
    pg=c.new_page(); logs=[]
    pg.on('console',lambda m:logs.append(m.text)); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
    pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.wait_for_timeout(800); pg.screenshot(path=out+'-home.png',full_page=True)
    pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000); print('wine kaydedildi')
    pg.set_viewport_size({'width':W,'height':H}); pg.click('.disk'); t=time.time()
    f=None
    while not f: f=next((x for x in pg.frames if 'play.html' in x.url),None); pg.wait_for_timeout(100)
    pg.wait_for_timeout(4000); pg.screenshot(path=out+'-wait.png')
    f.wait_for_function("()=>typeof info!=='undefined' && (info.shownAt||info.fatal)",timeout=150000); print('pencere',round(time.time()-t,1),'sn'); pg.wait_for_timeout(6000)
    pg.screenshot(path=out+'-game.png')
    print(f.evaluate("()=>JSON.stringify(report(),null,1)"))
    r=f.evaluate("()=>{const r=canvas.getBoundingClientRect();return [r.left,r.top,r.width,r.height,canvas.width,canvas.height]}"); print(r)
    pg.touchscreen.tap(r[0]+r[2]*560/r[4], r[1]+r[3]*200/r[5]); pg.wait_for_timeout(700)
    f.evaluate("()=>{type('A');type('ş');type('1')}"); pg.wait_for_timeout(1500); pg.screenshot(path=out+'-input.png')
    f.evaluate("()=>document.getElementById('bMode').click()"); pg.wait_for_timeout(500); pg.screenshot(path=out+'-pad.png')
    pg.set_viewport_size({'width':393,'height':852}); pg.wait_for_timeout(800); pg.screenshot(path=out+'-port.png')
    pg.tap('iframe#frame') if False else None
    f.click('#bMenu'); pg.wait_for_timeout(400); f.click('#bScan'); pg.wait_for_timeout(500); pg.screenshot(path=out+'-menu.png'); f.click('#pClose')
    f.click('#bExit'); pg.wait_for_selector('#frame',state='detached',timeout=15000); print('kapandı')
    print('\n'.join(l[:180] for l in logs if 'ERR' in l or 'rror' in l)[:3000])
