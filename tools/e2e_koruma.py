import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof12'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/cokme.iso'); pg.wait_for_selector('#dlg[open]'); print('korumasiz uyari gizli:',pg.is_hidden('#fProt')); pg.click('#dlg button[value=cancel]')
    pg.set_input_files('#file',[]); pg.set_input_files('#file','/home/claude/bw/big/koruma.iso'); pg.wait_for_selector('#dlg[open]'); print(pg.text_content('#fProt')); pg.screenshot(path='/home/claude/bw/koruma1.png'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def fr():
        pg.wait_for_timeout(500); pg.locator('#shelf > div > button').nth(1).click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=100000); pg.wait_for_timeout(5000); f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=60000)
    # onceki surumde eklenmis oyun gibi: prot alani yok, kurulu dosyadan anlasilmali
    pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');delete g.prot;g.exe='c:/OYUN/oyund.exe';await Store.saveGame(g)}"); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1')
    f=fr(); f.wait_for_selector('#crash:not([hidden])',timeout=100000); print(f.text_content('#cText'),'| ayar dugmesi gizli:',f.is_hidden('#cTune')); pg.screenshot(path='/home/claude/bw/koruma2.png'); print(errs); c.close()
