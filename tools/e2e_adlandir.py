# InstallShield/Inno/Wise davranışı: geçici adla yaz, yeniden adlandır; klasörü taşı; yazarken açık tut; sayfa ansızın kapansın
import shutil
from playwright.sync_api import sync_playwright
P='/tmp/prof13'; shutil.rmtree(P,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(P,executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'],viewport={'width':402,'height':758})
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.click('#sysGo'); pg.wait_for_selector('#sys',state='hidden',timeout=60000)
    def fr():
        pg.locator('#shelf > div > button').first.click()
        while True:
            f=next((x for x in pg.frames if 'play.html' in x.url),None)
            if f: break
            pg.wait_for_timeout(100)
        f.wait_for_function("()=>typeof info!=='undefined'&&(info.shownAt||info.fatal)",timeout=100000); return f
    f=fr(); f.evaluate("""async()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/Program Files/',w=ms=>new Promise(r=>setTimeout(r,ms)),d=n=>new Uint8Array(n).fill(n%251);
      FS.mkdirTree(b+'CM/Data');FS.writeFile(b+'CM/_is1.tmp',d(2000000));FS.rename(b+'CM/_is1.tmp',b+'CM/hemen.exe');FS.utime(b+'CM/hemen.exe',1e12,1e12);
      FS.writeFile(b+'CM/_is2.tmp',d(1500000));await w(7000);FS.rename(b+'CM/_is2.tmp',b+'CM/sonra.exe');FS.utime(b+'CM/sonra.exe',1e12,1e12);
      const s=FS.open(b+'CM/acik.exe','w');FS.write(s,d(900000),0,900000);await w(7000);FS.write(s,d(100000),0,100000);FS.close(s);
      for(let i=0;i<30;i++){FS.writeFile(b+'CM/_is.tmp',d(50000+i));FS.rename(b+'CM/_is.tmp',b+'CM/Data/dosya'+i+'.dat');await w(120)}
      FS.mkdirTree(b+'GECICI/ic');FS.writeFile(b+'GECICI/ic/klasor.exe',d(300000));await w(6000);FS.rename(b+'GECICI',b+'KALICI');
      FS.writeFile(b+'CM/unins.exe',d(70000));FS.writeFile(b+'CM/yeni.exe',d(60000));FS.unlink(b+'CM/unins.exe');FS.rename(b+'CM/yeni.exe',b+'CM/unins.exe')}"""); pg.wait_for_timeout(6500)
    print('hata:',f.evaluate("info.fatal")); pg.reload(); pg.wait_for_selector('.disk'); pg.wait_for_timeout(1000); print(pg.evaluate("Store.installed('gdemo')"))
    if pg.locator('#dlg[open]').count(): pg.click('#dlg button[value=cancel]')
    f=fr(); print(f.evaluate("""()=>{const b='/root/key/'+id+'/home/username/.wine/drive_c/Program Files/',o={};const c=(p,n,v)=>{try{const u=FS.readFile(b+p);o[p]=u.length===n&&u[0]===v&&u[n-1]===v}catch(e){o[p]='YOK'}};c('CM/hemen.exe',2000000,2000000%251);c('CM/sonra.exe',1500000,1500000%251);c('KALICI/ic/klasor.exe',300000,300000%251);c('CM/unins.exe',60000,60000%251);try{o.acik=FS.stat(b+'CM/acik.exe').size}catch(e){o.acik='YOK'};let k=0;for(let i=0;i<30;i++)try{const u=FS.readFile(b+'CM/Data/dosya'+i+'.dat');if(u.length===50000+i&&u[9]===(50000+i)%251)k++}catch(e){};o.data=k+'/30';o.artik=FS.readdir(b+'CM').join(' ');return o}""")); print(errs); c.close()
