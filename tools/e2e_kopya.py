# Kurulu oyunu kopyala -> yalnız kopyaya yama yükle -> orijinal değişmedi mi, ikisi de açılıyor mu
import shutil,zipfile
from playwright.sync_api import sync_playwright
P='/tmp/profK'; shutil.rmtree(P,ignore_errors=True); ISO='/home/claude/bw/big/buyuk.iso'
with zipfile.ZipFile('/tmp/yama.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('Ekim 2026/F0000.DAT',b'YENI'*5000); z.writestr('Ekim 2026/f1199.dat',b'kucuk'); z.writestr('Ekim 2026/alt/YENI.CFG',b'x=1'); z.writestr('__MACOSX/._F0000.DAT',b'cop')
H="""async k=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/OYUN/';const o={};for(const p of ['DATA/F0000.DAT','DATA/F1199.DAT','BIG.DAT','TEST.EXE','KARIYER.SAV','DATA/alt/YENI.CFG'])try{const u=FS.readFile(b+p);o[p]=u.length+':'+[...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].slice(0,4).map(x=>x.toString(16)).join('')}catch{o[p]='-'}return o}"""
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758}); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.goto('http://127.0.0.1:8124/'); g.wait_for_selector('.disk'); g.click('#sysGo'); g.wait_for_selector('#sys',state='hidden',timeout=60000)
    def ac(n):
        g.wait_for_timeout(600); g.locator('#shelf > div > button').nth(n).click()
        while not (f:=next((x for x in g.frames if 'play.html' in x.url),None)): g.wait_for_timeout(100)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=240000); return f
    def kapat(f): f.evaluate("$('bExit').onclick()"); g.wait_for_selector('#frame',state='detached',timeout=70000); g.wait_for_timeout(500)
    g.set_input_files('#file',ISO); g.wait_for_selector('#dlg[open]'); g.click('#dlg button[value=save]'); g.wait_for_function("document.querySelectorAll('#shelf > div').length==2",timeout=60000)
    f=ac(1); g.wait_for_timeout(6000); f.evaluate("()=>FS.writeFile('/root/key/'+id+'/home/username/.wine/drive_c/OYUN/KARIYER.SAV',new Uint8Array(3e6).map((_,i)=>i*i>>3))"); g.wait_for_timeout(4000); A=f.evaluate(H); kapat(f)
    g.evaluate("async()=>{const x=(await Store.games()).find(x=>x.kind==='iso');x.exe='c:/OYUN/TEST.EXE';x.gfx='cnc';await Store.saveGame(x)}"); g.reload(); g.wait_for_timeout(1500)
    g.locator('.meta button',has_text='Ayarlar').nth(1).click(); print('orijinalde yama gizli',g.is_hidden('#fPatch')); g.click('#fCopy'); g.wait_for_function("document.querySelectorAll('#shelf > div').length==3",timeout=120000); g.wait_for_timeout(800); print(g.text_content('#msgT'))
    i=g.evaluate("[...document.querySelectorAll('#shelf > div')].findIndex(x=>x.textContent.includes('kopya'))"); g.locator('.meta button',has_text='Ayarlar').nth(i).click(); g.fill('#fName','Oyun 26-27'); g.click('#dlg button[value=save]'); g.wait_for_timeout(600)
    i=g.evaluate("[...document.querySelectorAll('#shelf > div')].findIndex(x=>x.textContent.includes('26-27'))"); g.locator('.meta button',has_text='Ayarlar').nth(i).click(); g.wait_for_selector('#fPatch:visible'); g.set_input_files('#yama','/tmp/yama.zip') if False else None
    with g.expect_file_chooser() as fc: g.click('#fPatch')
    fc.value.set_files('/tmp/yama.zip'); g.wait_for_function("document.getElementById('msgT').textContent.includes('yazıldı')||document.getElementById('msgT').textContent.includes('yapılamadı')",timeout=60000); print(g.text_content('#msgT'))
    o=1 if i==2 else 2; f=ac(i); B=f.evaluate(H); r=f.evaluate('report()'); kapat(f); f=ac(o); C=f.evaluate(H); r2=f.evaluate('report()'); kapat(f); f=ac(i); D=f.evaluate(H); kapat(f)
    print('orijinal ayni',A==C,r2['eksik_dosya'],r2['hata']); print('kopya',B,r['eksik_dosya'],r['hata'],r['acilis_sn']); print('kopya ikinci acilis ayni',B==D)
    g.evaluate("async()=>{const x=(await Store.games()).find(x=>x.copy);await Store.remove(x)}"); g.reload(); g.wait_for_timeout(1000); f=ac(1); print('kopya silinince orijinal',f.evaluate(H)==A); kapat(f); print(er); c.close()
