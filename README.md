# Disket

Kendi eski Windows oyunlarını iPhone'da ve tarayıcıda çalıştıran deneysel oynatıcı. Boxedwine 26R2 (WebAssembly) ve Wine 11.0 üzerine kurulu. Lisans: GPLv2+.

## Çalıştırma

    cd site && python3 -m http.server 8124

http://127.0.0.1:8124 adresini aç. iPhone için HTTPS gerekir; `site/` klasörü olduğu gibi statik bir sunucuya konabilir (en büyük dosya 24 MiB).

## Yapı

- `site/index.html`, `app.js`: kütüphane, içe aktarma, raporlar
- `site/store.js`: IndexedDB, ZIP ve ISO 9660/Joliet okuyucu
- `site/play.html`, `play.js`: motoru başlatma, tembel dosya bağlama, dokunmatik fare, klavye
- `site/engine/`: Boxedwine (jit ve int). Kabuk dosyası `tools/patch-shell.py` ile yamalı
- `site/system/`: Wine dosya sistemi, parçalı. `cat wine.zip.00*` özgün paketi verir
- `demo-src/`: Kontrol Testi, telifsiz Win32 programı

## Yayın

`gh-pages` dalı `site/` klasörünün aynısıdır ve GitHub Pages ile yayınlanır. Sürüm çıkarırken `sw.js` içindeki `V` değerini artır.

Sunucu yalnızca uygulamayı ve ilk açılışta Wine paketini gönderir. Oyunlar, kurulumlar ve kayıtlar cihazda kalır; sonrasında uygulama çevrimdışı çalışır.

## Lisans

Disket: GPLv2+. Boxedwine, Wine ve diğer bileşenlerin lisansları `site/licenses/` içindedir. Depoda oyun yoktur ve CD korumasını atlatan bir özellik bulunmaz.

## Test

`tools/e2e.py` ve `tools/e2e_iso.py` Playwright ile uçtan uca çalışır. İkincisi yerelde üretilmiş bir deneme ISO'su bekler.
