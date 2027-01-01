import shutil
from playwright.sync_api import sync_playwright
shutil.rmtree('/tmp/pm',ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/pm',executable_path='/usr/bin/google-chrome',viewport={'width':402,'height':758},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'); pg=c.new_page(); pg.goto('http://127.0.0.1:8124/index.html'); pg.wait_for_selector('.disk'); pg.wait_for_timeout(500)
    E={'sure_sn':9,'arka_plan':'0 kez'}; U={'sure_sn':1500,'arka_plan':'2 kez'}; A={'sure_sn':40,'arka_plan':'1 kez (şu an arka planda)'}
    # (ad, rapor, beklenen motor, beklenen sınır, başta sıfırla)
    for ad,rep,bek,snr,bas in (('ilk kesinti',E,'jit',0,1),('uzun oynandi sayaci sifirlar',U,'jit',0,0),('yeniden ilk',None,'jit',0,0),('ikinci: az bellek',E,'jit',4000,0),('az bellekle ilk',E,'jit',4000,0),('az bellekle ikinci: guvenli',None,'int',4000,0),('arka planda kapandi',A,'jit',0,1),('uzun oturum kesildi',U,'jit',0,0)):
        pg.evaluate("async ([r,b])=>{const g=(await Store.games())[0];if(b){g.engine='jit';g.jit=0;await Store.saveGame(g)}localStorage.setItem('disket-run',JSON.stringify({id:g.id,name:g.name,engine:g.engine,...(r?{report:r}:{})}))}",[rep,bas]); pg.reload(); pg.wait_for_timeout(1300); e=pg.evaluate("async()=>{const g=(await Store.games())[0];return [g.engine,g.jit||0,document.getElementById('msgT').textContent]}"); print('TAMAM' if e[:2]==[bek,snr] and e[2] else 'HATA',ad,e)
    pg.evaluate("async()=>{const g=(await Store.games())[0];g.engine='int';await Store.saveGame(g);localStorage.setItem('disket-run',JSON.stringify({id:g.id,name:g.name,engine:'int',report:{sure_sn:700,arka_plan:'1 kez (şu an arka planda)'}}))}"); pg.reload(); pg.wait_for_timeout(1300); print('guvenli arka plan:',pg.evaluate("document.getElementById('msgT').textContent")); pg.click('text=Rapor'); t=pg.evaluate("document.getElementById('repT').textContent"); print('TAMAM' if t.count('===')==6 else 'HATA','uc rapor'); print(t[:160])
    c.close()
