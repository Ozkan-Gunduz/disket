import shutil
from playwright.sync_api import sync_playwright
shutil.rmtree('/tmp/pm',ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/pm',executable_path='/usr/bin/google-chrome',viewport={'width':402,'height':758},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'); pg=c.new_page(); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.wait_for_timeout(500)
    for ad,rep,bek in (('ilk kesinti',{'sure_sn':9,'arka_plan':'0 kez'},'jit'),('ust uste ikinci',None,'int'),('yeniden ilk',None,'jit'),('uzun oynandi sayaci sifirlar',{'sure_sn':1500,'arka_plan':'2 kez'},'jit'),('sonra kesinti',{'sure_sn':9,'arka_plan':'0 kez'},'jit'),('uzun oynandi',{'sure_sn':1500,'arka_plan':'2 kez'},'jit'),('arka planda kapandi',{'sure_sn':40,'arka_plan':'1 kez (şu an arka planda)'},'jit')):
        pg.evaluate("async r=>{const g=(await Store.games())[0];g.engine='jit';await Store.saveGame(g);localStorage.setItem('disket-run',JSON.stringify({id:g.id,name:g.name,engine:'jit',...(r?{report:r}:{})}))}",rep); pg.reload(); pg.wait_for_timeout(1300); e=pg.evaluate("async()=>(await Store.games())[0].engine"); print('TAMAM' if e==bek else 'HATA',ad,e)
    c.close()
