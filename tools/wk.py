"""WebKit (WebKitGTK) üzerinde uçtan uca deneme. Kullanım: xvfb-run python3 wk.py <imaj> [int|jit]"""
import sys,time,json
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.common.by import By
o=Options(); o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation')
import subprocess; P=subprocess.Popen(['/usr/bin/WebKitWebDriver','--port=4567']); time.sleep(2)
d=webdriver.Remote('http://127.0.0.1:4567',options=o); d.set_script_timeout(120)
from selenium.webdriver.remote.file_detector import UselessFileDetector; d.file_detector=UselessFileDetector()
J=d.execute_script
def wait(js,t,what):
    s=time.time()
    while time.time()-s<t:
        v=J('return '+js)
        if v: print(what,round(time.time()-s,1),'sn',v if v is not True else ''); return v
        time.sleep(.5)
    print(what,'ZAMAN ASIMI'); return None
try:
    d.set_window_size(900,520); d.get('http://127.0.0.1:8124/index.html'); print(J('return navigator.userAgent'))
    print('JSTag',J('return typeof WebAssembly.JSTag'),'opfs',J('return !!(navigator.storage&&navigator.storage.getDirectory)'))
    wait("document.querySelectorAll('#shelf > div').length",10,'raf'); J("document.getElementById('sysGo').click()")
    wait("document.getElementById('sys').hidden||document.getElementById('msgT').textContent",90,'wine'); print('msg',J("return document.getElementById('msgT').textContent"))
    n=0
    if sys.argv[1]!='-':
        J("document.getElementById('file').hidden=false"); d.find_element(By.ID,'file').send_keys(sys.argv[1])
        wait("document.getElementById('dlg').open||document.getElementById('msgT').textContent",30,'pencere/diyalog'); print('msg',J("return document.getElementById('msgT').textContent"))
        if len(sys.argv)>2: J("document.getElementById('fEng').value='%s'"%sys.argv[2])
        J("document.querySelector('#dlg button[value=save]').click()"); wait("document.querySelectorAll('#shelf > div').length==2||document.getElementById('msgT').textContent",120,'kayit'); print('msg',J("return document.getElementById('msgT').textContent")); n=1
    J("document.querySelectorAll('#shelf > div > button')[%d].click()"%n); time.sleep(3)
    d.switch_to.frame(d.find_element(By.ID,'frame'))
    wait("typeof info!=='undefined'&&(info.shownAt||info.fatal)",150,'acilis'); time.sleep(10)
    print(J("return JSON.stringify(report(),null,1)")); print(J("return logs.slice(-12).join('\\n')")); d.save_screenshot('/home/claude/bw/wk.png')
    J("$('bScan').onclick()"); print(J("return [...document.querySelectorAll('#prog button')].map(b=>b.textContent)"))
finally:
    d.quit(); P.terminate()
