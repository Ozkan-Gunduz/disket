import time,sys,shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof5'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':852,'height':393},has_touch=True,is_mobile=True)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:m.type in('error','warning') and errs.append(m.text[:200]))
    pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    pg.set_input_files('#file','/home/claude/bw/big/buyuk.iso'); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    def run():
        pg.locator('#shelf > div > button').nth(1).click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: return f
            pg.wait_for_timeout(100)
    DIG="""async()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/OYUN';const h=async p=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',FS.readFile(p)))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');return [await h(b+'/BIG.DAT'),await h(b+'/DATA/F0000.DAT'),await h(b+'/DATA/F1199.DAT'),FS.readdir(b+'/DATA').length]}"""
    f=run(); t=time.time(); 
    f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=240000); print('kurulum',round(time.time()-t),'sn'); 
    for k in range(3): pg.wait_for_timeout(6000); print(f.evaluate("report().c_surucusu"),'|',f.evaluate("info.fatal"))
    print(f.evaluate(DIG)); print(f.evaluate("async()=>[(await Store.keys('c-'+id+'-')).length,[...Drive.mounts.keys()]]")); print(errs[:8])
    t=time.time(); f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000); print('kapanma',round(time.time()-t,1)); pg.wait_for_timeout(500); print(pg.evaluate("[...document.querySelectorAll('#shelf small, #disk li')].map(x=>x.textContent)"))
    pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');g.exe='c:/OYUN/TEST.EXE';await Store.saveGame(g)}"); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1'); 
    f=run(); f.wait_for_function("()=>typeof Drive!=='undefined'&&Drive.mounts.size>0&&typeof FS!=='undefined'&&info.shownAt",timeout=120000); print('ikinci',f.evaluate("report().c_surucusu"),f.evaluate(DIG),f.evaluate("info.fatal"))
    # degisiklik: buyuk dosyaya yaz, kapat, tekrar ac
    f.evaluate("()=>{const p='/root/key/'+id+'/home/username/.wine/drive_c/OYUN/BIG.DAT';const s=FS.open(p,'r+');FS.write(s,new Uint8Array([1,2,3,4]),0,4,1000000);FS.close(s);FS.unlink('/root/key/'+id+'/home/username/.wine/drive_c/OYUN/DATA/F0000.DAT')}")
    f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000)
    f=run(); f.wait_for_function("()=>typeof info!=='undefined'&&info.shownAt",timeout=120000); print('ucuncu',f.evaluate("()=>{const p='/root/key/'+id+'/home/username/.wine/drive_c/OYUN/';const s=FS.open(p+'BIG.DAT','r'),u=new Uint8Array(6);FS.read(s,u,0,6,999999);let g=false;try{FS.stat(p+'DATA/F0000.DAT')}catch(e){g=true}return [...u,FS.stat(p+'BIG.DAT').size,'silinmis:'+g]}")); print(f.evaluate("async()=>(await Store.keys('c-'+id+'-')).length"))
    f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000)
    # yalnizca kuruluma dusur
    pg.locator('.meta button',has_text='Ayarlar').nth(1).click(); print(pg.text_content('#fCd')); pg.click('#fCd'); pg.click('#fCd'); pg.wait_for_timeout(800); print(pg.evaluate("[...document.querySelectorAll('#shelf small, #disk li')].map(x=>x.textContent)"))
    f=run(); f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=120000); pg.wait_for_timeout(4000); print('cdsiz',f.evaluate("[info.shownAt,info.fatal]")); pg.screenshot(path='/home/claude/bw/nocd.png'); f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000)
    pg.set_viewport_size({'width':402,'height':758}); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/bw/home3.png',full_page=True)
    pg.locator('.meta button',has_text='Ayarlar').nth(1).click(); pg.click('#fDel'); pg.click('#fDel'); pg.wait_for_timeout(1500); print('silince',pg.evaluate("async()=>[(await Store.keys('')).length,(await indexedDB.databases()).map(d=>d.name)]"))
    c.close()
