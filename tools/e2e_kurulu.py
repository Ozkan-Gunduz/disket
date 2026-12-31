# Kurulum sırasında dosya silme yarışı + sayfa ölümü + kurulan programı ana ekrandan seçip açma
import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof7'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/buyuk.iso'); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def fr():
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    pg.locator('#shelf > div > button').nth(1).click(); f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&typeof Drive!=='undefined'&&Drive.mounts.size>1",timeout=60000)
    # kayit surerken gecici dosya yarat/sil (InstallShield davranisi)
    f.evaluate("""()=>{let i=0;setInterval(()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/';try{FS.writeFile(b+'T'+(i++)+'.TMP',new Uint8Array(20000));if(i>2)FS.unlink(b+'T'+(i-3)+'.TMP')}catch(e){}},15)}""")
    f.wait_for_function("()=>info.shownAt||info.fatal",timeout=240000); pg.wait_for_timeout(9000); r=f.evaluate("report()"); print({k:r[k] for k in('acilis_sn','c_surucusu','uyanik','arka_plan','hata')})
    pg.reload(); pg.wait_for_selector('#dlg[open]',timeout=15000); print(pg.text_content('#msgT')); print(pg.evaluate("[...document.querySelectorAll('#fExe option')].map(o=>o.textContent)"),pg.evaluate("document.getElementById('fExe').value")); pg.screenshot(path='/home/claude/bw/kurulu.png')
    pg.click('#dlg button[value=save]'); pg.wait_for_timeout(600); pg.locator('#shelf > div > button').nth(1).click(); f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=100000); pg.wait_for_timeout(2000); r=f.evaluate("report()"); print({k:r[k] for k in('program','acilis_sn','eksik_dosya','c_surucusu','hata')})
    # kayip paket: oyun yine acilmali
    f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000); print('silinen paket',pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');const k=await Store.keys('c-'+g.id+'-');await Store.removeFile(k[0]);return k.length}"))
    pg.locator('#shelf > div > button').nth(1).click(); f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&typeof Drive!=='undefined'&&Drive.mounts.size>1&&typeof FS!=='undefined'",timeout=60000); pg.wait_for_timeout(9000); r=f.evaluate("report()"); print({k:r[k] for k in('acilis_sn','eksik_dosya','hata')}); print(errs[:5]); c.close()
