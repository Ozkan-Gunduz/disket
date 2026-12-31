# Kurulum programları dosyayı yeniden yazıp tarihini eski hâline getirir; içerik yine de kaybolmamalı
import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof9'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758})
    pg=c.new_page(); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    def fr():
        pg.locator('#shelf > div > button').first.click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: break
            pg.wait_for_timeout(100)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=100000); return f
    f=fr(); pg.evaluate("1")
    B="'/root/key/'+id+'/home/username/.wine/drive_c/OYUN/'"
    f.evaluate("""()=>{const b=%s;FS.mkdirTree(b);window.T=915148800000;window.yaz=(ad,n,v)=>{FS.writeFile(b+ad,new Uint8Array(n).fill(v));FS.utime(b+ad,T,T)};for(let i=0;i<20;i++)yaz('BUYUK'+i,50000,1);for(let i=0;i<20;i++)yaz('KUCUK'+i,900,1)}"""%B)
    pg.wait_for_timeout(7000)
    f.evaluate("()=>{for(let i=0;i<20;i++){yaz('BUYUK'+i,60000,2);yaz('KUCUK'+i,900,2)}}"); pg.wait_for_timeout(7000)
    f.evaluate("()=>{const b=%s;for(let i=0;i<5;i++)FS.lookupPath(b+'BUYUK'+i).node.reload();yaz('YENI',9000,3)}"%B); pg.wait_for_timeout(8000)
    pg.reload(); pg.wait_for_selector('.disk'); pg.wait_for_timeout(1000)
    if pg.locator('#dlg[open]').count(): pg.click('#dlg button[value=cancel]')
    f=fr(); print(f.evaluate("""()=>{const b=%s;let bb=0,kk=0;for(let i=0;i<20;i++){const x=FS.readFile(b+'BUYUK'+i),y=FS.readFile(b+'KUCUK'+i);if(x.length===60000&&x.every(v=>v===2))bb++;if(y.length===900&&y.every(v=>v===2))kk++}return {eksik:info.lost||0,buyuk_dogru:bb+'/20',kucuk_dogru:kk+'/20',hata:info.fatal}}"""%B)); c.close()
