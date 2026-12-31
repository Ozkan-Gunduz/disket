import time
from playwright.sync_api import sync_playwright
D='/home/claude/bw/iso/'
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/prof3',executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':852,'height':393},has_touch=True,is_mobile=True)
    pg=c.new_page(); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    for fs in (['floppy.img'],['junk.img'],['PLM.ccd']):
        pg.evaluate("document.getElementById('msgT').textContent=''"); pg.set_input_files('#file',[D+f for f in fs]); pg.wait_for_function("document.getElementById('msgT').textContent"); print(fs,pg.text_content('#msgT'))
    for fs in (['deneme.iso'],['PLM.ccd','PLM.img','PLM.sub'],['xa.bin'],['sub.mdf']):
        n=pg.locator('#shelf > div > button').count(); pg.set_input_files('#file',[D+f for f in fs]); pg.wait_for_selector('#dlg[open]',timeout=15000); print(fs,pg.evaluate("[...document.querySelectorAll('#fExe option')].map(o=>o.value)")); pg.click('#dlg button[value=save]'); pg.wait_for_function("n=>document.querySelectorAll('#shelf > div').length==n+1",arg=n,timeout=60000)
        pg.locator('#shelf > div > button').nth(n).click(); f=None
        while not f: f=next((x for x in pg.frames if 'play.html' in x.url),None); pg.wait_for_timeout(100)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=120000); pg.wait_for_timeout(9000)
        r=f.evaluate("report()"); f.evaluate("$('bScan').onclick()"); print({k:r[k] for k in('acilis_sn','cd_duzeni','dosya_okuma','hata')},f.evaluate("[...document.querySelectorAll('#prog button')].map(b=>b.textContent)"))
        # kurulan dosya birebir ayni mi
        print('birebir',f.evaluate("async()=>{const u=FS.readFile('/root/key/'+id+'/home/username/.wine/drive_c/OYUN/TEST.EXE');const h=await crypto.subtle.digest('SHA-256',u);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}"))
        pg.screenshot(path='/home/claude/bw/img.png'); f.click('#bExit'); pg.wait_for_selector('#frame',state='detached',timeout=20000)
    c.close()
