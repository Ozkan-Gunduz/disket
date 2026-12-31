# 0.5'in bıraktığı bozuk kurulum: paketlerin çoğu kayıp, bazı dosyalar 0 bayt
import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof10'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758},device_scale_factor=2)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/buyuk.iso'); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def fr():
        pg.wait_for_timeout(500); pg.locator('#shelf > div > button').nth(1).click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    def close(f): f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000)
    DIG="""async()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/OYUN';let a='';for(const p of ['/BIG.DAT','/TEST.EXE','/DATA/F0000.DAT','/DATA/F0600.DAT','/DATA/F1199.DAT'])a+=[...new Uint8Array(await crypto.subtle.digest('SHA-256',FS.readFile(b+p)))].slice(0,4).map(x=>x.toString(16).padStart(2,'0')).join('')+' ';return a}"""
    R="(({acilis_sn,eksik_dosya,onarilan,c_surucusu,hata})=>({acilis_sn,eksik_dosya,onarilan,c_surucusu,hata}))(report())"
    f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=240000); pg.wait_for_timeout(9000); print('kurulu   ',f.evaluate(DIG)); 
    f.evaluate("()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/OYUN/DATA/';for(let i=600;i<650;i++)FS.writeFile(b+'F0'+i+'.DAT',new Uint8Array(0))}"); close(f)
    print(pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');g.exe='c:/OYUN/TEST.EXE';await Store.saveGame(g);const k=await Store.keys('c-'+g.id+'-');for(const x of k)await Store.removeFile(x);return 'silinen paket '+k.length}")); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1')
    f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=120000); pg.wait_for_timeout(7000); print('onarildi ',f.evaluate(DIG),f.evaluate(R)); close(f)
    f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=120000); print('sonraki  ',f.evaluate(DIG),f.evaluate(R)); close(f)
    pg.wait_for_timeout(500); pg.locator('.meta button',has_text='Ayarlar').nth(1).click(); pg.wait_for_selector('#dlg[open]'); pg.click('#fRes0'); print(pg.text_content('#fRes0')); pg.click('#fRes0'); pg.wait_for_timeout(1500); print(pg.text_content('#msgT'),pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');return [g.exe,await Store.usage('c-'+g.id+'-'),(await Store.installed(g.id)).length]}"))
    # hic pencere acmayan program
    pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');g.exe='c:/YOK/YOK.EXE';await Store.saveGame(g)}"); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1'); f=fr(); f.wait_for_function("()=>typeof info!=='undefined'&&info.fatal",timeout=170000); print(f.evaluate("[info.shownAt,secs(),info.fatal,$('wp')&&$('wp').textContent]")); print(f.evaluate("reportText()")[-900:]); print(errs[:4]); c.close()
