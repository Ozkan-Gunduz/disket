# Kur -> değiştir -> yedekle -> bambaşka bir profile geri yükle -> aç; ayrıca çevrimdışı açılış ve JIT'ten geri dönüş
import shutil,os
from playwright.sync_api import sync_playwright
ARGS=['--use-gl=swiftshader','--enable-unsafe-swiftshader']; ISO='/home/claude/bw/big/buyuk.iso'; ZIP='/home/claude/bw/yedek.zip'
DIG="""async()=>{const b='/root/key/'+id+'/home/username/.wine';let a='';for(const p of ['/drive_c/OYUN/BIG.DAT','/drive_c/OYUN/TEST.EXE','/drive_c/OYUN/DATA/F0000.DAT','/drive_c/OYUN/DATA/F1199.DAT','/drive_c/OYUN/KARIYER.SAV','/drive_c/OYUN/AYAR.CFG'])a+=[...new Uint8Array(await crypto.subtle.digest('SHA-256',FS.readFile(b+p)))].slice(0,4).map(x=>x.toString(16).padStart(2,'0')).join('')+' ';return a+FS.stat(b+'/drive_c/OYUN/KARIYER.SAV').mtime.toISOString()}"""
def fr(pg,n=1):
    pg.wait_for_timeout(500); pg.locator('#shelf > div > button').nth(n).click()
    while True:
        f=next((x for x in pg.frames if 'play.html' in x.url),None)
        if f: break
        pg.wait_for_timeout(100)
    f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=240000); return f
def close(pg,f): f.evaluate("$('bExit').onclick()"); pg.wait_for_selector('#frame',state='detached',timeout=70000)
with sync_playwright() as p:
    errs=[]
    def ctx(P):
        shutil.rmtree(P,ignore_errors=True); c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=ARGS,viewport={'width':402,'height':758},device_scale_factor=2,accept_downloads=True)
        pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000); return c,pg
    c,pg=ctx('/tmp/profA'); pg.set_input_files('#file',ISO); pg.wait_for_selector('#dlg[open]'); pg.select_option('#fEng','int'); pg.click('#dlg button[value=save]'); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    f=fr(pg); pg.wait_for_timeout(6000); f.evaluate("()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/OYUN/';const u=new Uint8Array(3e6);for(let i=0;i<u.length;i++)u[i]=i*i>>3;FS.writeFile(b+'KARIYER.SAV',u);FS.utime(b+'KARIYER.SAV',1e12,1e12);FS.writeFile(b+'AYAR.CFG','dil=tr')}"); pg.wait_for_timeout(4000); A=f.evaluate(DIG); close(pg,f)
    pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');g.exe='c:/OYUN/TEST.EXE';await Store.saveGame(g)}"); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1'); pg.wait_for_timeout(500)
    pg.locator('.meta button',has_text='Ayarlar').nth(1).click(); pg.click('#fBak'); pg.wait_for_selector('#bakGo:not([hidden])',timeout=120000); print(pg.text_content('#sysT'))
    with pg.expect_download() as d: pg.click('#bakGo')
    d.value.save_as(ZIP); print(d.value.suggested_filename,os.path.getsize(ZIP)>>20,'MB'); pg.wait_for_timeout(500); print(pg.text_content('#msgT')); c.close()
    c,pg=ctx('/tmp/profB'); pg.set_input_files('#file',ZIP); pg.wait_for_function("document.getElementById('msgT').textContent.includes('CD imajını seç')"); pg.set_input_files('#file',[]); pg.set_input_files('#file','/home/claude/bw/big/hiz.iso'); pg.wait_for_function("document.getElementById('msgT').textContent.includes('değil')"); print('yanlis CD:',pg.text_content('#msgT'))
    pg.set_input_files('#file',[]); pg.set_input_files('#file',[ZIP,ISO]); pg.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=120000); print(pg.text_content('#msgT'))
    f=fr(pg); r=f.evaluate("report()"); B=f.evaluate(DIG); print('birebir',A==B,B); print({k:r[k] for k in('program','acilis_sn','eksik_dosya','c_surucusu','hata')}); close(pg,f)
    f=fr(pg); print('ikinci acilis birebir',f.evaluate(DIG)==A,f.evaluate("report().eksik_dosya")); close(pg,f)
    # cevrimdisi
    pg.wait_for_timeout(2000); print('sw',pg.evaluate("async()=>!!(await navigator.serviceWorker.ready).active")); c.set_offline(True); pg.reload(); pg.wait_for_selector('#shelf > div >> nth=1',timeout=15000); f=fr(pg); print('cevrimdisi acilis',f.evaluate("[info.shownAt,info.fatal]")); close(pg,f); c.set_offline(False)
    # hizli motor yarida olurse
    pg.evaluate("async()=>{const g=(await Store.games()).find(x=>x.kind==='iso');g.engine='jit';await Store.saveGame(g);localStorage.setItem('disket-run',JSON.stringify({id:g.id,name:g.name,engine:'jit'}))}"); pg.reload(); pg.wait_for_timeout(1500); print('chrome mesaji:',pg.text_content('#msgT')); print(errs); c.close()
