#!/usr/bin/env python3
"""play.js içindeki Jit.flag adresi yalnızca bu motor dosyası için geçerli. Motor güncellenirse adres yeniden bulunmalı:
wasm-dis ile boxedwine.wasm açılır, boxedwine_wasm_jit_compilation_paused çağrısından sonraki i32.store8'in sabit adresi alınır.
Jit.top (sbrk sınırı): emscripten_resize_heap'i çağıran sbrk işlevinin okuduğu i32.load sabit adresi.
Rest (651284 / 494612): runSlice içindeki zamanlayıcı listesi; '(i64.const 8999)' karşılaştırmasının yanındaki i32.load adresi.
İş parçacığı +32 = cpu, cpu +112 = eip."""
import hashlib, pathlib, re
S = pathlib.Path(__file__).resolve().parent.parent / 'site'
OZET = '3fd9c2592300aa2cddd36b083475b43f104060b253b8c02694772ac24ba8cc4f'
h = hashlib.sha256((S / 'engine/jit/boxedwine.wasm').read_bytes()).hexdigest()
assert h == OZET, 'motor değişmiş, Jit.flag adresini yeniden bul: ' + h
assert re.search(r'flag: 624532, top: 543816', (S / 'play.js').read_text()); print('adres gecerli')
assert hashlib.sha256((S / 'engine/int/boxedwine.wasm').read_bytes()).hexdigest() == 'adc44242e18b2f03874597df20d6a9d7e84bbc0c2312ea4ef66d8355bf9a93f0', 'güvenli motor değişmiş'
assert '494612 : 651284' in (S / 'play.js').read_text()
