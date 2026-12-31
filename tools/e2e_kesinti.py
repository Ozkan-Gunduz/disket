# Kurulumun ortasında sayfa ölürse kayıt tutarlı kalmalı
import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof6'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/buyuk.iso'); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def run():
        pg.wait_for_timeout(800)
        if pg.locator('#dlg[open]').count(): pg.click('#dlg button[value=cancel]')
        pg.locator('#shelf > div > button').nth(1).click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    for ms in (24000,31000,27500):
        f=run(); pg.wait_for_timeout(ms); print('kesmeden once',f.evaluate("[report().c_surucusu,info.fatal]")); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1'); pg.wait_for_timeout(600)
    f=run(); pg.wait_for_timeout(15000)
    print('sonra',f.evaluate("""()=>{let n=0,bad=0;const t=new Uint8Array(1);Drive.walk('/root/key/'+id,(x,q)=>{n++;try{const s=FS.open(q,'r');if(x.usedBytes)FS.read(s,t,0,1,x.usedBytes-1);FS.close(s)}catch(e){bad++}});return {dosya:n,okunamayan:bad,hata:info.fatal,acildi:info.shownAt}}""")); print(f.evaluate("info.fatal"))
    pg.reload(); pg.wait_for_selector('.disk'); pg.wait_for_timeout(500); pg.evaluate("document.getElementById('msg').hidden=true"); pg.screenshot(path='/home/claude/bw/home4.png',full_page=True); c.close()
