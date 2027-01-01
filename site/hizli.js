// Hazır paket oynatıcısı: telefonun işlemcisi için derlenmiş bir oyunu, emülatör olmadan çalıştırır.
// Paketin içindeki program ve dosyalar kullanıcının kendisinindir; bu sitede yalnızca oynatıcı durur.
(async () => {
const $ = i => document.getElementById(i), id = new URLSearchParams(location.search).get('id') || '', cv = $('ekran'), g2 = cv.getContext('2d', { alpha: false });
const gun = [], t0 = performance.now(), yaz = s => { gun.push(((performance.now() - t0) / 1000).toFixed(1) + ' ' + s); if (gun.length > 400) gun.splice(50, 100); };
const orta = (b, p, d) => { $('orta').hidden = !b; if (!b) return; $('oT').textContent = b; $('oP').textContent = p || ''; $('oA').hidden = !d; $('oB').hidden = false; if (d) { $('oA').textContent = d[0]; $('oA').onclick = d[1]; } };
const eve = async () => { await kaydet(); location.replace('./'); };
const not = (t, ms = 1800) => { $('not').textContent = t; $('not').hidden = false; clearTimeout(not.z); not.z = setTimeout(() => $('not').hidden = true, ms); };
$('oB').onclick = eve; window.onerror = m => yaz('SAYFA: ' + m);

/* ---------- Oyunun yazdığı dosyalar (kayıtlar, ayarlar) ---------- */
const KOK = '/ev'; let FSx = null, bekleyen = 0, yazilan = new Map(), sira = Promise.resolve();
const depo = new Promise((ok, no) => { const r = indexedDB.open('paket-' + id, 1); r.onupgradeneeded = () => r.result.createObjectStore('dosya'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
depo.catch(() => {});
const islem = async (kip, f) => { const d = await depo; return new Promise((ok, no) => { const t = d.transaction('dosya', kip), q = f(t.objectStore('dosya')); t.oncomplete = () => ok(q && q.result); t.onabort = t.onerror = () => no(t.error || new Error('yazılamadı')); }); };
function gez(d, f) { for (const n of FSx.readdir(d)) { if (n === '.' || n === '..') continue; const p = d + '/' + n, k = FSx.lookupPath(p).node; if (FSx.isDir(k.mode)) gez(p, f); else if (FSx.isFile(k.mode)) f(p, k); } }
const kaydet = () => sira = sira.then(async () => {
  if (!FSx) return; const simdi = new Map(), yeni = [], sil = [];
  gez(KOK, (p, k) => { if (/\.(log|tmp)$/i.test(p)) return; const m = k.usedBytes + ':' + (+k.mtime || +k.timestamp); simdi.set(p, m); if (yazilan.get(p) !== m) yeni.push([p, k.contents && k.usedBytes ? Uint8Array.from(k.contents.subarray ? k.contents.subarray(0, k.usedBytes) : k.contents) : new Uint8Array(0), +k.mtime || Date.now()]); });
  for (const p of yazilan.keys()) if (!simdi.has(p)) sil.push(p);
  if (!yeni.length && !sil.length) return;
  await islem('readwrite', s => { for (const [p, u, z] of yeni) s.put({ u, z }, p); for (const p of sil) s.delete(p); });
  yazilan = simdi; const sav = yeni.filter(x => /\.sav$/i.test(x[0])); if (sav.length) not('Kayıt telefona yazıldı');
}).catch(e => { yaz('KAYIT HATASI ' + e.message); not('Kayıt telefona yazılamadı: ' + e.message, 6000); });
const degisti = () => { clearTimeout(bekleyen); bekleyen = setTimeout(kaydet, 400); };
document.addEventListener('visibilitychange', () => { if (document.hidden) kaydet(); else uyanik(); }); addEventListener('pagehide', kaydet);

/* ---------- Ekran ---------- */
let D = 0, H = null, son = 0, im = null, kare = 0, bitti = false;
function ciz() {
  if (bitti) return; requestAnimationFrame(ciz);
  const b = Atomics.load(H, D + 7); if (b) { bitti = true; yaz('oyun kapandı ' + b); kaydet().then(() => b === 2 ? location.reload() : orta('Oyun kapandı', 'Kayıtların telefonda duruyor.', ['Yeniden aç', () => location.reload()])); return; }
  const k = Atomics.load(H, D + 2); if (k === son) return; son = k; kare++;
  const a = Atomics.load(H, D + 3) >>> 0, w = H[D + 4], h = H[D + 5];
  if (!im || im.width !== w || im.height !== h) { im = g2.createImageData(w, h); cv.width = w; cv.height = h; yer(); orta(''); yaz('ilk görüntü ' + w + 'x' + h); }
  im.data.set(Module.HEAPU8.subarray(a, a + w * h * 4)); g2.putImageData(im, 0, 0);
}
function yer() {
  const css = getComputedStyle(document.documentElement), v = window.visualViewport, W = innerWidth, Y = Math.round(v ? v.height : innerHeight), o = cv.width / cv.height, yan = $('yan'), e = guvenli();
  const yatay = W > innerHeight; let w, h, x, y;
  if (yatay) { h = Math.min(Y, (W - e.l - e.r) / o); w = h * o; const bos = W - w; x = bos - e.r >= 96 + e.l ? Math.max(96 + e.l, bos / 2) : Math.max(0, bos - e.r); y = (Y - h) / 2; yan.style.cssText = 'flex-direction:column;left:' + (e.l + 4) + 'px;top:8px;width:84px'; for (const b of yan.children) b.style.padding = '0 4px'; }
  else { w = W; h = w / o; x = 0; y = e.t + 60; yan.style.cssText = 'left:8px;right:8px;top:' + (e.t + 8) + 'px'; }
  cv.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
}
function guvenli() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(d); const s = getComputedStyle(d), r = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, l: parseFloat(s.paddingLeft) || 0 }; d.remove(); return r; }
addEventListener('resize', yer); addEventListener('orientationchange', () => setTimeout(yer, 300)); window.visualViewport && visualViewport.addEventListener('resize', yer);

/* ---------- Dokunma ve klavye ---------- */
function olay(t, a = 0, b = 0, c = 0) { if (!D) return; const n = Atomics.load(H, D), p = D + 8 + (n & 255) * 4; H[p] = t; H[p + 1] = a; H[p + 2] = b; H[p + 3] = c; Atomics.store(H, D, n + 1); Atomics.notify(H, D); }
const nok = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(cv.width - 1, Math.round((e.clientX - r.left) * cv.width / r.width))), Math.max(0, Math.min(cv.height - 1, Math.round((e.clientY - r.top) * cv.height / r.height)))]; };
const par = new Map(); let sag = false, bas = null, tek = 0;
const bastir = () => { if (bas && !bas.g) { bas.g = true; olay(2, ...bas.p, bas.d); } };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} par.set(e.pointerId, e.clientY);
  if (par.size === 2) { if (bas && !bas.g) { clearTimeout(bas.z); bas = null; } tek = 0; return; }   // iki parmak: kaydırma
  if (par.size > 2) return;
  const p = nok(e); bas = { i: e.pointerId, p, d: sag || e.button === 2 ? 3 : 1, g: false }; olay(1, ...p); bas.z = setTimeout(bastir, 45);
  if (sag) { sag = false; $('bSag').classList.remove('on'); }
});
cv.addEventListener('pointermove', e => {
  if (par.size >= 2 && par.has(e.pointerId)) { const f = e.clientY - par.get(e.pointerId); par.set(e.pointerId, e.clientY); tek += f; while (Math.abs(tek) > 22) { olay(4, tek > 0 ? 1 : -1); tek -= Math.sign(tek) * 22; } return; }
  if (!bas) { if (e.pointerType === 'mouse') olay(1, ...nok(e)); return; }
  if (bas.i === e.pointerId) { bas.p = nok(e); olay(1, ...bas.p); }
});
const kalk = e => { par.delete(e.pointerId); if (!bas || bas.i !== e.pointerId) return; clearTimeout(bas.z); bastir(); olay(3, ...bas.p, bas.d); bas = null; };
cv.addEventListener('pointerup', kalk); cv.addEventListener('pointercancel', kalk); cv.addEventListener('wheel', e => { e.preventDefault(); olay(4, e.deltaY < 0 ? 1 : -1); }, { passive: false });
for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'dblclick']) cv.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
$('bSag').onclick = () => { sag = !sag; $('bSag').classList.toggle('on', sag); };
const tus = { Enter: 13, Backspace: 8, Tab: 9, Escape: 27, Delete: 127, ArrowRight: 0x4000004f, ArrowLeft: 0x40000050, ArrowDown: 0x40000051, ArrowUp: 0x40000052 }, vur = k => { olay(5, k); olay(6, k); };
// Oyun her turda tek tuş okuyor; hızlı yazılanlar ve otomatik tamamlama sıraya girer
const sirada = []; let akan = 0; const yazdir = o => { sirada.push(o); if (!akan) akan = setInterval(() => { const x = sirada.shift(); if (!x) { clearInterval(akan); akan = 0; } else x[0] === 7 ? olay(...x) : vur(x[0]); }, 70); };
const kb = $('kb'); $('bKb').onclick = () => document.activeElement === kb ? kb.blur() : kb.focus();
kb.onfocus = () => $('bKb').classList.add('on'); kb.onblur = () => $('bKb').classList.remove('on');
kb.addEventListener('input', () => { const v = kb.value; if (v.length < 2) yazdir([8]); else for (const c of v.slice(2)) yazdir([7, c.codePointAt(0)]); kb.value = '  '; kb.setSelectionRange(2, 2); });
addEventListener('keydown', e => {
  if (!$('panel').hidden || !$('orta').hidden) return; const k = tus[e.key]; const ekran = e.target === kb;
  if (ekran && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Unidentified')) return;
  if (k) { olay(5, k); e.preventDefault(); } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) { olay(5, e.key.toLowerCase().codePointAt(0)); olay(7, e.key.codePointAt(0)); e.preventDefault(); }
});
addEventListener('keyup', e => { const k = tus[e.key] || (e.key.length === 1 && e.target !== kb ? e.key.toLowerCase().codePointAt(0) : 0); if (k) olay(6, k); });

/* ---------- Menü ---------- */
let oyun = null; const sn = () => (performance.now() - t0) / 1000;
const ayarYolu = () => { let p = null; gez(KOK, x => { if (/\/settings\.txt$/.test(x)) p = x; }); return p; };
function rapor() {
  const u = D ? Atomics.load(H, D + 6) / 1000 : 0, s = Math.max(1, sn());
  return ['Disket hızlı paket, sürüm 0.20', 'Paket: ' + (oyun ? oyun.name + ' ' + (oyun.surum || '') : id), navigator.userAgent, 'Ekran ' + innerWidth + 'x' + innerHeight + ', oyun ' + cv.width + 'x' + cv.height, 'Süre ' + Math.round(s) + ' sn, yük %' + Math.max(0, Math.round(100 - u / s * 100)) + ', ' + kare + ' kare', '', ...gun.slice(-60)].join('\n');
}
$('bMenu').onclick = () => { $('panel').hidden = false; kb.blur(); const k = []; gez(KOK, (p, n) => { if (/\.sav$/i.test(p)) k.push(p.split('/').pop() + ' (' + (n.usedBytes / 1048576).toFixed(1) + ' MB)'); }); $('kL').textContent = k.length ? k.join(', ') : 'Henüz kayıtlı oyun yok.'; $('rapor').textContent = rapor(); const y = ayarYolu(), m = y && /^\s*display\s*=\s*(\w+)/m.exec(FSx.readFile(y, { encoding: 'utf8' })); for (const b of document.querySelectorAll('[data-g]')) b.classList.toggle('on', !!m && m[1] === b.dataset.g); };
$('pK').onclick = () => $('panel').hidden = true;
for (const b of document.querySelectorAll('[data-g]')) b.onclick = async () => { const y = ayarYolu(); if (!y) return not('Ayar dosyası bulunamadı'); const s = FSx.readFile(y, { encoding: 'utf8' }), r = /^(\s*display\s*=\s*)\w+/m; FSx.writeFile(y, r.test(s) ? s.replace(r, '$1' + b.dataset.g) : s + '\ndisplay = ' + b.dataset.g + '\n'); await kaydet(); for (const x of document.querySelectorAll('[data-g]')) x.classList.toggle('on', x === b); not('Oyunu kaydedip yeniden açınca geçerli olacak', 3000); };
$('rK').onclick = async () => { try { await navigator.clipboard.writeText(rapor()); not('Rapor kopyalandı'); } catch { const r = document.createRange(); r.selectNodeContents($('rapor')); getSelection().removeAllRanges(); getSelection().addRange(r); not('Seçili metni kopyala'); } };
$('kDis').onclick = async () => {
  const f = []; gez(KOK, (p, n) => { if (/\.(sav|tct|trn|txt|cfg)$/i.test(p)) f.push(new File([FSx.readFile(p)], p.slice(KOK.length + 1))); }); if (!f.length) return not('Aktarılacak dosya yok');
  const z = new File([await Disk.zipMake(f)], (oyun.name + ' kayitlar.zip').replace(/[^\p{L}\p{N} ._-]+/gu, '-'), { type: 'application/zip' });
  try { if (navigator.canShare && navigator.canShare({ files: [z] })) return await navigator.share({ files: [z] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(z); a.download = z.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('kIc').onclick = () => { $('kF').value = ''; $('kF').click(); };
$('kF').onchange = async e => {
  let n = 0; const koy = (ad, u) => { const t = ad.replace(/\\/g, '/').split('/').pop(); if (!/\.(sav|tct|trn)$/i.test(t)) return; FSx.writeFile((ayarYolu() || KOK + '/' + oyun.paket.kayit + '/x').replace(/[^/]+$/, '') + t, u); n++; };
  try { for (const f of e.target.files) { if (/\.zip$/i.test(f.name)) for (const x of await Disk.zipList(f)) { if (/\.(sav|tct|trn)$/i.test(x.name)) koy(x.name, new Uint8Array(await new Response(await Disk.zipStream(f, x)).arrayBuffer())); } else koy(f.name, new Uint8Array(await f.arrayBuffer())); } await kaydet(); not(n ? n + ' dosya eklendi' : 'Uygun kayıt dosyası bulunamadı', 3000); } catch (x) { not('Eklenemedi: ' + x.message, 5000); }
};
$('bKapat').onclick = () => { if ($('bKapat').textContent === 'Kapat') { $('bKapat').textContent = 'Emin misin?'; not('Kaydetmediysen ilerlemen gider. Çıkmak için bir daha bas.', 3000); setTimeout(() => $('bKapat').textContent = 'Kapat', 3000); } else eve(); };
let kilit = null; async function uyanik() { try { if (!document.hidden && navigator.wakeLock) kilit = await navigator.wakeLock.request('screen'); } catch {} }
addEventListener('pointerup', () => { if (!kilit || kilit.released) uyanik(); });

/* ---------- Açılış ---------- */
try {
  yer(); oyun = await Store.game(id); if (!oyun || oyun.kind !== 'paket') throw new Error('Bu paket telefonda bulunamadı. Kütüphaneden yeniden ekle.');
  $('oP').textContent = oyun.name; document.title = oyun.name;
  if (!crossOriginIsolated) { // sayfa, ilk açılışta hizmet işçisinden geçmemiş olabilir
    const k = 'hizli-deneme', n = +(sessionStorage.getItem(k) || 0); if (n < 2 && 'serviceWorker' in navigator) { sessionStorage.setItem(k, n + 1); await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; await new Promise(r => setTimeout(r, 500)); location.reload(); return; }
    throw new Error('Tarayıcı bu sayfaya paylaşımlı bellek vermedi. Disket\'i Safari\'de ya da Ana Ekran\'dan açıp yeniden dene.');
  }
  sessionStorage.removeItem('hizli-deneme');
  const P = oyun.paket, js = await Store.file(id + '-js'), wasm = await Store.file(id + '-wasm'); if (!js || !wasm) throw new Error('Paketin program dosyası eksik. Paketi yeniden ekle.');
  for (let i = 0; i < P.kat.length; i++) if (!await Store.has(id + '-d' + P.kat[i])) throw new Error('Paketin oyun dosyaları eksik. Paketi yeniden ekle.');
  const jsU = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })), waU = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })), eski = new Map();
  for (const [p, v] of await islem('readonly', s => { const k = s.getAllKeys(), d = s.getAll(); return { get result() { return k.result.map((x, i) => [x, d.result[i]]); } }; })) eski.set(p, v);
  // Dosyalar normalde OPFS'ten parça parça okunur; OPFS yoksa bellekteki kopyaları verilir
  const yerler = []; for (const k of P.kat) yerler.push(await Store.backend() === 'opfs' ? 'disket/' + id + '-d' + k : URL.createObjectURL(await Store.file(id + '-d' + k)));
  const liste = []; P.liste.forEach(x => liste.push([x[0], x[1], x[2], P.kat.indexOf(x[3])]));
  window.Module = {
    mainScriptUrlOrBlob: jsU, locateFile: f => f.endsWith('.wasm') ? waU : f, print: yaz, printErr: yaz,
    ortam: Object.assign({}, P.ortam, { OYUN_PAKET: yerler.join(',') }),
    hazirla(FS) {
      FSx = FS; for (const [p, , n] of liste) { const t = '/oyun/' + p; FS.mkdirTree(t.slice(0, t.lastIndexOf('/'))); FS.writeFile(t, ''); FS.lookupPath(t).node.usedBytes = n; }
      FS.writeFile('/paket.json', JSON.stringify(liste));
      const koy = (p, u, z) => { FS.mkdirTree(p.slice(0, p.lastIndexOf('/'))); FS.writeFile(p, u); const k = FS.lookupPath(p).node; if (z) { k.mtime = z; k.ctime = z; } return k; };
      for (const [p, v] of eski) { const k = koy(p, v.u, v.z); yazilan.set(p, k.usedBytes + ':' + +k.mtime); }
      for (const [p, s] of Object.entries(P.ilk || {})) if (!eski.has(KOK + '/' + p)) koy(KOK + '/' + p, s);
      for (const f of ['close', 'unlink', 'rename']) { const o = FS[f]; FS[f] = function (x, ...a) { const yazma = f !== 'close' || (x && (x.flags & 3) && String(x.path).startsWith(KOK)), r = o.call(FS, x, ...a); if (yazma) degisti(); return r; }; }
    },
    onRuntimeInitialized() { H = Module.HEAP32; D = Module._web_durum() >> 2; yaz('motor hazır'); requestAnimationFrame(ciz); },
    onAbort: w => { bitti = true; orta('Oyun durdu', String(w), ['Yeniden aç', () => location.reload()]); }
  };
  addEventListener('error', e => { if (/RuntimeError|memory|unreachable/i.test(e.message || '')) { bitti = true; kaydet(); orta('Oyun durdu', 'Son kaydın telefonda duruyor. ' + e.message, ['Yeniden aç', () => location.reload()]); } });
  const s = document.createElement('script'); s.src = jsU; s.onerror = () => orta('Oyun açılamadı', 'Paketin programı yüklenemedi.'); document.head.append(s);
  setTimeout(() => { if (!son && !bitti) { const h = gun.slice(-3).join(' | '); orta('Açılış uzun sürdü', h || 'Oyundan ses çıkmadı.', ['Yeniden dene', () => location.reload()]); } }, 45000);
  window.hizli = { yazdir, rapor, gun, olay, kaydet, D: () => D };
} catch (e) { yaz(e.message); orta('Oyun açılamadı', e.message); }
})();
