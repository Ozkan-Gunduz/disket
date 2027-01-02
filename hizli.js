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
document.addEventListener('visibilitychange', () => { if (document.hidden) { birak(); kaydet(); } else { uyanik(); yaz('geri dönüldü'); donus(); } }); addEventListener('pagehide', kaydet);

/* ---------- Ekran ---------- */
let D = 0, H = null, son = 0, im = null, kare = 0, bitti = false;
function ciz() {
  if (bitti) return; requestAnimationFrame(ciz);
  const b = Atomics.load(H, D + 7); if (b) { bitti = true; yaz('oyun kapandı ' + b); kaydet().then(() => b === 2 ? location.reload() : orta('Oyun kapandı', 'Kayıtların telefonda duruyor.', ['Yeniden aç', () => location.reload()])); return; }
  menuBak(); const k = Atomics.load(H, D + 2); if (k === son || !k) return; son = k; kare++;
  const a = Atomics.load(H, D + 3) >>> 0, w = H[D + 4], h = H[D + 5];
  if (!im || im.width !== w || im.height !== h) { im = g2.createImageData(w, h); cv.width = w; cv.height = h; yer(); orta(''); yaz('ilk görüntü ' + w + 'x' + h); }
  im.data.set(Module.HEAPU8.subarray(a, a + w * h * 4)); g2.putImageData(im, 0, 0);
}
// iPhone başka uygulamadan dönünce ya da döndürülünce boyutu geç, bazen hiç haber vermeden değiştiriyor: ekran gerçekten ölçülür ve arada bir bakılır
let olcu = ''; const olcer = document.createElement('div'); olcer.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'; document.body.append(olcer);
const boyut = () => { const r = olcer.getBoundingClientRect(); return [Math.round(r.width) || innerWidth, Math.round(r.height) || innerHeight]; };
const olcuAl = () => { const e = guvenli(), v = window.visualViewport; return [...boyut(), e.t, e.l, e.r, document.activeElement === $('kb') && v ? Math.round(v.height) : 0].join(); };
setInterval(() => { if (!document.hidden && !bas && !iki && olcuAl() !== olcu) { yaz('ekran ' + olcuAl()); yer(); } }, 400);
function donus() { if (document.hidden) return; birak(); im = null; son = -1; for (const t of [0, 150, 500, 1200]) setTimeout(() => { yer(); son = -1; }, t); }   // tuvalin içeriği arka planda silinmiş olabilir
addEventListener('pageshow', donus);
function yer() {
  scrollTo(0, 0); birak(); const [W, tam] = boyut(), v = window.visualViewport, yazi = document.activeElement === $('kb'), Y = yazi && v ? Math.round(v.height) : tam, o = cv.width / cv.height, e = guvenli(), A = $('yanA'), B = $('yanB'), yatay = W > tam; let w, h, x, y; olcu = olcuAl();
  if (yatay) {
    const sol = Math.max(e.l, 4), sagB = Math.max(e.r, 4), g = 78; h = Math.min(Y, (W - sol - sagB - g - 6) / o); w = h * o; y = (Y - h) / 2;
    const iki = W - sol - sagB - w >= 2 * (g + 6); x = iki ? Math.max(sol + g + 6, Math.min((W - w) / 2, W - sagB - g - 6 - w)) : W - sagB - w;
    A.style.cssText = `flex-direction:column;left:${Math.max(sol, x - g - 8)}px;top:${iki ? y + 6 : 4}px;width:${g}px`;
    B.style.cssText = iki ? `flex-direction:column;left:${x + w + 8}px;top:${y + 6}px;width:${g}px` : `flex-direction:column;left:${Math.max(sol, x - g - 8)}px;top:112px;width:${g}px`;
  } else {
    w = W; h = w / o; x = 0; y = e.t + 60; A.style.cssText = `left:8px;right:8px;top:${e.t + 8}px`; B.style.cssText = `left:8px;right:8px;top:${y + h + 12}px`;
  }
  cv.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; listeYer();
}
function guvenli() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(d); const s = getComputedStyle(d), r = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, l: parseFloat(s.paddingLeft) || 0 }; d.remove(); return r; }
addEventListener('resize', yer); addEventListener('orientationchange', () => { birak(); setTimeout(yer, 300); setTimeout(yer, 900); }); window.visualViewport && visualViewport.addEventListener('resize', yer);

/* ---------- Dokunma ve klavye ---------- */
function olay(t, a = 0, b = 0, c = 0) { if (!D) return; const n = Atomics.load(H, D), p = D + 8 + (n & 255) * 4; H[p] = t; H[p + 1] = a; H[p + 2] = b; H[p + 3] = c; Atomics.store(H, D, n + 1); Atomics.notify(H, D); }
const nok = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(cv.width - 1, Math.round((e.clientX - r.left) * cv.width / r.width))), Math.max(0, Math.min(cv.height - 1, Math.round((e.clientY - r.top) * cv.height / r.height)))]; };
// Dokunma: kısa dokunuş tık, basılı tutunca büyüteçle nişan, hemen çekince sürükleme, iki parmak kaydırma ya da sağ tık.
// iPhone ekran dönerken parmağın kalktığını bildirmeyebiliyor; ilk parmak her değdiğinde eski kalıntılar silinir.
const par = new Map(); let sag = 0, bas = null, iki = null, M = 0, yeniMotor = false, motorS = 0;
const acik = () => M && H[M + 1] > 0;
function birak() { if (bas) { clearTimeout(bas.z); if (bas.m === 'surukle') olay(3, ...bas.p, bas.d); } bas = iki = null; par.clear(); $('lup').hidden = true; }
function tikla(p, d) { olay(1, ...p); if (yeniMotor && !acik()) { olay(8, ...p, d); setTimeout(() => olay(10), 70); } else { olay(2, ...p, d); setTimeout(() => olay(3, ...p, d), 70); } }
function sagAyar(n) { sag = n; $('bSag').classList.toggle('on', n > 0); $('bSag').textContent = n === 2 ? 'Sağ kilitli' : 'Sağ tık'; }
function basla() { bas.m = 'surukle'; motorS >= 4 ? olay(13, ...bas.ilk, bas.d === 3 ? 3 : 17) : olay(2, ...bas.ilk, bas.d); }
// Parmakla liste kaydırma: satır satır, bırakınca yavaşlayarak durur
const kL = () => M + 4 + 90 * 16; let kayArt = 0, kayRaf = 0;
function listeler() { const o = []; if (motorS >= 4) for (let i = 0, n = Math.min(12, H[kL()] || 0); i < n; i++) { const p = kL() + 1 + i * 8; o.push({ x1: H[p], y1: H[p + 1], x2: H[p + 2], y2: H[p + 3], ilk: H[p + 4], son: H[p + 5], gor: H[p + 6], a: H[p + 7] }); } return o; }
const listeBul = p => listeler().find(l => p[0] >= l.x1 && p[0] <= l.x2 && p[1] >= l.y1 && p[1] <= l.y2);
function kayEkle(l, px) { const r = cv.getBoundingClientRect(), satir = Math.max(8, (l.y2 - l.y1) / Math.max(1, l.gor) * r.height / cv.height); kayArt += px / satir; const n = Math.trunc(kayArt); if (n) { kayArt -= n; olay(14, l.a, n); } }
function kayDur() { cancelAnimationFrame(kayRaf); kayArt = 0; }
function kayBirak(l, hiz) { let t = performance.now(); const adim = s => { const dt = Math.min(50, s - t); t = s; hiz *= Math.exp(-dt / 420); if (Math.abs(hiz) < .03 || acik()) return; kayEkle(l, hiz * dt); kayRaf = requestAnimationFrame(adim); }; kayRaf = requestAnimationFrame(adim); }
function buyut(e) {
  const l = $('lup'), x = l.getContext('2d'), [a, b] = bas.p, r = cv.getBoundingClientRect(), k = 2.1 * r.width / cv.width, gw = 180 / k, gh = 120 / k;
  l.hidden = false; l.style.width = '180px'; l.style.height = '120px'; x.fillStyle = '#000'; x.fillRect(0, 0, 360, 240); x.drawImage(cv, a - gw / 2, b - gh / 2, gw, gh, 0, 0, 360, 240);
  x.strokeStyle = '#f2c230'; x.lineWidth = 3; x.beginPath(); x.moveTo(180, 102); x.lineTo(180, 138); x.moveTo(162, 120); x.lineTo(198, 120); x.stroke();
  const ust = e.clientY - 165; l.style.left = Math.max(4, Math.min(innerWidth - 184, ust < 4 ? (e.clientX > innerWidth / 2 ? e.clientX - 235 : e.clientX + 55) : e.clientX - 90)) + 'px'; l.style.top = Math.max(4, ust < 4 ? e.clientY - 40 : ust) + 'px';
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (e.isPrimary) birak(); try { cv.setPointerCapture(e.pointerId); } catch {} par.set(e.pointerId, e.clientY);
  if (par.size === 2) { const p = bas && bas.p; if (bas) { clearTimeout(bas.z); if (bas.m === 'surukle') olay(3, ...bas.p, bas.d); bas = null; $('lup').hidden = true; } iki = { p, t: performance.now(), tek: 0, yol: 0 }; return; }
  if (par.size > 2) return;
  const p = nok(e), d = sag || e.button === 2 ? 3 : 1; if (sag === 1) sagAyar(0); kayDur(); olay(1, ...p);
  if (e.pointerType === 'mouse') { bas = { i: e.pointerId, p, d, m: 'surukle' }; olay(2, ...p, d); return; }
  bas = { i: e.pointerId, p, ilk: p, x: e.clientX, y: e.clientY, d, m: 'bekle' }; bas.z = setTimeout(() => { if (!bas) return; if (d === 3 && !acik()) basla(); else bas.m = 'nisan'; buyut(e); }, 280);
});
cv.addEventListener('pointermove', e => {
  if (iki) { if (!par.has(e.pointerId)) return; const f = e.clientY - par.get(e.pointerId); par.set(e.pointerId, e.clientY); iki.yol += Math.abs(f); const l2 = iki.p && listeBul(iki.p); if (l2) { kayEkle(l2, -f); return; } iki.tek += f; while (Math.abs(iki.tek) > 22) { olay(4, iki.tek > 0 ? 1 : -1); iki.tek -= Math.sign(iki.tek) * 22; } return; }
  if (!bas) { if (e.pointerType === 'mouse') olay(1, ...nok(e)); return; }
  if (bas.i !== e.pointerId) return; bas.p = nok(e);
  if (bas.m === 'bekle' && Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 10) { clearTimeout(bas.z); if (acik()) bas.m = 'nisan'; else if (bas.d === 1 && (bas.l = listeBul(bas.ilk)) && Math.abs(e.clientY - bas.y) > Math.abs(e.clientX - bas.x)) { bas.m = 'kaydir'; bas.sy = bas.y; bas.hiz = 0; bas.zt = performance.now(); } else basla(); }
  if (bas.m === 'kaydir') { const t = performance.now(), f = bas.sy - e.clientY; bas.sy = e.clientY; kayEkle(bas.l, f); bas.hiz = .7 * bas.hiz + .3 * f / Math.max(4, t - bas.zt); bas.zt = t; return; }
  if (bas.m !== 'bekle') olay(1, ...bas.p); if (bas.m === 'nisan' || (bas.m === 'surukle' && bas.d === 3 && e.pointerType !== 'mouse')) buyut(e);
});
const kalk = e => {
  par.delete(e.pointerId); const iptal = e.type !== 'pointerup';
  if (iki) { if (!par.size) { if (!iptal && iki.p && iki.yol < 14 && performance.now() - iki.t < 450) tikla(iki.p, 3); iki = null; } return; }
  if (!bas || bas.i !== e.pointerId) return; const b = bas; bas = null; clearTimeout(b.z); $('lup').hidden = true;
  if (b.m === 'surukle') olay(3, ...b.p, b.d); else if (b.m === 'kaydir') { if (!iptal && performance.now() - b.zt < 90) kayBirak(b.l, b.hiz); } else if (!iptal) tikla(b.p, b.d);
};
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, kalk);
cv.addEventListener('wheel', e => { e.preventDefault(); olay(4, e.deltaY < 0 ? 1 : -1); }, { passive: false });
for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'dblclick']) cv.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault()); addEventListener('blur', birak);
$('bSag').onclick = () => { sagAyar((sag + 1) % 3); if (sag === 1) not('Dokun ya da sürükle. Kilitlemek için bir daha bas', 1800); else if (sag === 2) not('Sağ tuş kilitli. Kapatmak için bir daha bas', 2200); };
let cevapsiz = 0; $('bIs').onclick = () => { if (!yeniMotor) return not('Bunun için paketin yeni motoru gerekiyor', 3000); olay(9); setTimeout(() => olay(10), 70); setTimeout(() => { if (H[M + 3] !== cevapsiz) { cevapsiz = H[M + 3]; not('Bu ekranda sağ üstte düğme yok'); } }, 350); };

/* ---------- Oyunun açılır menüleri, büyük liste olarak ---------- */
let mSur = 0, alan = 0, buyukListe = localStorage.getItem('hizli-liste') !== '0'; const coz = new TextDecoder('windows-1252');
function listeYer() { const l = $('liste'), r = cv.getBoundingClientRect(), [gW, gH] = boyut(); l.style.cssText = gW > gH ? `left:${r.left}px;width:${r.width}px;top:6px;max-height:${gH - 12}px` : `left:8px;right:8px;top:${r.top}px;max-height:${gH - r.top - 16}px`; }
function menuBak() {
  if (!M) return; const s = Atomics.load(H, M); if (s === mSur) return; mSur = s; const n = H[M + 1], l = $('liste'); $('bKb').style.outline = H[M + 2] ? '2px solid #f2c230' : '';
  if (!n || !buyukListe) { alan = 0; l.hidden = true; return; }
  const g = new Map(); for (let i = 0; i < n; i++) { const p = M + 4 + i * 16, u = Module.HEAPU8.slice((p + 3) * 4, (p + 16) * 4), yazi = coz.decode(u.subarray(0, u.indexOf(0) < 0 ? 52 : u.indexOf(0))).replace(/\s+/g, ' ').trim(), a = H[p + 2] >> 8; if (!yazi) continue; if (!g.has(a)) g.set(a, []); g.get(a).push([yazi, H[p], H[p + 1], H[p + 2] & 1]); }
  alan = g.size; if (!g.size) { l.hidden = true; return; }
  const ust = document.createElement('div'), ad = document.createElement('span'), x = document.createElement('button'); ust.className = 'ust'; ad.textContent = 'Seç'; x.textContent = 'Vazgeç'; x.onclick = () => { olay(11); setTimeout(() => olay(10), 70); }; ust.append(ad, x);
  l.replaceChildren(ust, ...[...g.values()].reverse().map(k => { const d = document.createElement('div'); for (const [yazi, a, b, ac] of k) { const t = document.createElement('button'); t.textContent = yazi; t.disabled = !ac; t.onclick = () => { const once = g.size; t.style.background = '#f2c230'; t.style.color = '#1b1b16'; olay(1, a, b); setTimeout(() => { if (alan > once) return; /* alt menü açıldı */ olay(2, a, b, 1); setTimeout(() => olay(3, a, b, 1), 70); }, 380); }; d.append(t); } return d; }));
  for (const k of listeler()) if (g.has(k.a)) { const d = document.createElement('div'); for (const [yazi, yon, var_] of [['▲ Öncekiler', -1, k.ilk > 0], ['▼ Devamı', 1, k.ilk < k.son]]) { const t = document.createElement('button'); t.textContent = yazi; t.disabled = !var_; t.onclick = () => olay(14, k.a, yon * Math.max(1, k.gor - 1)); d.append(t); } l.append(d); }
  l.hidden = false; l.scrollTop = 0; listeYer();
}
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
  return ['Disket hızlı paket, sürüm 0.22', 'Paket: ' + (oyun ? oyun.name + ' ' + (oyun.surum || '') : id), navigator.userAgent, 'Ekran ' + innerWidth + 'x' + innerHeight + ', oyun ' + cv.width + 'x' + cv.height, 'Süre ' + Math.round(s) + ' sn, yük %' + Math.max(0, Math.round(100 - u / s * 100)) + ', ' + kare + ' kare', '', ...gun.slice(-60)].join('\n');
}
$('bMenu').onclick = () => { $('panel').hidden = false; kb.blur(); const k = []; gez(KOK, (p, n) => { if (/\.sav$/i.test(p)) k.push(p.split('/').pop() + ' (' + (n.usedBytes / 1048576).toFixed(1) + ' MB)'); }); $('kL').textContent = k.length ? k.join(', ') : 'Henüz kayıtlı oyun yok.'; $('rapor').textContent = rapor(); const y = ayarYolu(), m = y && /^\s*display\s*=\s*(\w+)/m.exec(FSx.readFile(y, { encoding: 'utf8' })); for (const b of document.querySelectorAll('[data-g]')) b.classList.toggle('on', !!m && m[1] === b.dataset.g); };
$('mB').classList.toggle('on', buyukListe); $('mB').onclick = () => { buyukListe = !buyukListe; localStorage.setItem('hizli-liste', buyukListe ? '1' : '0'); $('mB').classList.toggle('on', buyukListe); mSur = -1; };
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
    onRuntimeInitialized() { H = Module.HEAP32; D = Module._web_durum() >> 2; if (Module._web_menu) { M = Module._web_menu() >> 2; yeniMotor = true; } if (Module._web_surum) motorS = Module._web_surum(); yaz('motor hazır'); requestAnimationFrame(ciz); },
    onAbort: w => { bitti = true; orta('Oyun durdu', String(w), ['Yeniden aç', () => location.reload()]); }
  };
  addEventListener('error', e => { if (/RuntimeError|memory|unreachable/i.test(e.message || '')) { bitti = true; kaydet(); orta('Oyun durdu', 'Son kaydın telefonda duruyor. ' + e.message, ['Yeniden aç', () => location.reload()]); } });
  const s = document.createElement('script'); s.src = jsU; s.onerror = () => orta('Oyun açılamadı', 'Paketin programı yüklenemedi.'); document.head.append(s);
  setTimeout(() => { if (!son && !bitti) { const h = gun.slice(-3).join(' | '); orta('Açılış uzun sürdü', h || 'Oyundan ses çıkmadı.', ['Yeniden dene', () => location.reload()]); } }, 45000);
  window.hizli = { yazdir, rapor, gun, olay, kaydet, D: () => D };
} catch (e) { yaz(e.message); orta('Oyun açılamadı', e.message); }
})();
