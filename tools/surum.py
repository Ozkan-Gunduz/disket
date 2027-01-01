#!/usr/bin/env python3
"""Sürüm numarasını her yere yazar: python3 tools/surum.py 0.12  (numarasız çağrılırsa yalnızca denetler)
Sayfa ile kodun ayrı sürümlerden gelmemesi için bütün betikler ?v=<sürüm> ile çağrılır."""
import re, sys, pathlib
S = pathlib.Path(__file__).resolve().parent.parent / 'site'
KURAL = {'sw.js': [r"(const V = 'disket-)([\d.]+)(')"], 'index.html': [r'(<script src="[a-z]+\.js\?v=)([\d.]+)(")'], 'play.html': [r'(<script src="[a-z]+\.js\?v=)([\d.]+)(")'],
         'hizli.html': [r'(<script src="[a-z]+\.js\?v=)([\d.]+)(")'], 'hizli.js': [r"(hızlı paket, sürüm )([\d.]+)(')"],
         'app.js': [r"('play\.html\?v=)([\d.]+)(#)"], 'store.js': [r"('opfs-worker\.js\?v=)([\d.]+)(')"]}
gor = set()
for ad, ks in KURAL.items():
    t = (S / ad).read_text()
    for k in ks:
        assert re.search(k, t), ad + ': sürüm yeri bulunamadı'
        if len(sys.argv) > 1: t = re.sub(k, lambda m: m[1] + sys.argv[1] + m[3], t)
        gor |= {m[1] for m in re.findall(k, t)}
    if len(sys.argv) > 1: (S / ad).write_text(t)
    if ad.endswith('.html'): assert not re.search(r'<script src="[^"?]+"', t), ad + ': sürümsüz betik var'
assert len(gor) == 1, gor
print(gor.pop())
