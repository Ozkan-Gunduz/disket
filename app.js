{
const $ = i => document.getElementById(i);
const COLORS = [['#23292b', '#f2c230'], ['#c8371f', '#23292b'], ['#2b4f9e', '#c8371f'], ['#e9e4d0', '#0a7c7c'], ['#5a3a7a', '#f2c230'], ['#3b7a3f', '#23292b']];
const mb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : Math.round(n / 1048576) + ' MB';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let games = [], ready = false, busy = false;
// WebKit'te JIT, WebAssembly derlerken çok bellek harcıyor; iPhone'da yorumlayıcı daha güvenli ve daha hızlı açılıyor
const ENGINE = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent) ? 'int' : 'jit';

const say = t => { $('msgT').textContent = t; $('msg').hidden = !t; if (t) scrollTo({ top: 0, behavior: 'smooth' }); };
$('msgX').onclick = () => say('');

/* ---------- Kütüphane ---------- */
// Kurulmamış oyun diskettir; kurulunca kendi simgesi ve son ekranıyla CD kutusuna dönüşür
const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; };
const pic = (src, cls) => { const x = el('img', cls); x.src = src; x.alt = ''; x.decoding = 'async'; return x; };
function card(g, i) {
  const boxed = g.kind === 'iso' && /^c:/i.test(g.exe), [c, l] = COLORS[(g.color ?? i) % COLORS.length], d = el('button', boxed ? 'cd' : 'disk'), size = el('small', '', g.kind === 'paket' ? 'Hızlı paket' : boxed ? 'Kurulu' : (g.kind === 'iso' ? 'CD, ' : '') + mb(g.size));
  d.style.setProperty('--c', c); d.style.setProperty('--l', l); if (g.tint) d.style.setProperty('--t', g.tint);
  if (boxed) {
    const art = el('span', 'art'); if (g.cover) art.append(pic(g.cover, 'shot')); else if (g.icon) art.append(pic(g.icon, 'big'));
    const strip = el('span', 'strip'), t = el('span'); if (g.icon && g.cover) strip.append(pic(g.icon, 'ico')); t.append(el('b', '', g.name), size); strip.append(t); d.append(art, strip);
    Store.usage('c-' + g.id + '-').then(u => { if (u) size.textContent = 'Kurulu, ' + mb(u); });
  } else { const s = el('span', 'label'); if (g.icon) s.append(pic(g.icon, 'ico')); s.append(el('b', '', g.name), size); d.append(s); }
  d.setAttribute('aria-label', g.name + ' oyununu aç'); d.onclick = () => play(g);
  const row = el('div', 'meta'), e = el('button', '', 'Ayarlar'); e.setAttribute('aria-label', g.name + ' ayarları'); e.onclick = () => edit(g); row.append(e);
  if (g.report) { const r = el('button', '', 'Rapor'); r.setAttribute('aria-label', g.name + ' test raporu'); r.onclick = () => showReport(g.name, reports(g)); row.append(r); }
  const box = el('div'); box.append(d, row); return box;
}
let looking = false;
async function icons() { // simgeleri arka planda, program değiştikçe yeniden okur
  if (looking || busy) return; looking = true;
  try {
    for (const g of [...games]) {
      if (g.kind === 'paket' || g.iconFor === g.exe) continue; const r = await Ikon.of(g), cur = await Store.game(g.id); if (!cur || cur.exe !== g.exe) continue;
      Object.assign(cur, r, { iconFor: g.exe }); await Store.saveGame(cur); const k = games.findIndex(x => x.id === g.id); if (k < 0) continue; games[k] = cur; const old = $('shelf').children[k]; if (old) old.replaceWith(card(cur, k));
    }
  } catch (x) { console.log('Simge: ' + x.message); } looking = false;
}
async function draw() {
  games = (await Store.games()).sort((a, b) => a.added - b.added);
  $('shelf').replaceChildren(...games.map(card)); icons();
  const parts = [['Windows ortamı', await Store.usage('wine')]]; for (const g of games) parts.push([g.name, await Store.usage(g.id) + await Store.usage('c-' + g.id + '-')]);
  $('disk').replaceChildren(...parts.map(([n, b]) => { const l = document.createElement('li'), v = document.createElement('b'); l.textContent = n; v.textContent = b ? mb(b) : 'yok'; l.append(v); return l; })); $('wDel').hidden = !parts[0][1];
  let keep = false; try { keep = await navigator.storage.persisted(); } catch {}
  const born = ls.get('disket-born') || Date.now(); ls.set('disket-born', born);
  $('keep').textContent = (keep ? 'Bu depo kalıcı işaretli, iOS kendiliğinden silmez.' : 'Bu depo geçici sayılıyor; iOS yer açmak için silebilir.') + ' Kayıtlar ' + new Date(born).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) + ' tarihinden beri duruyor.';
}

/* ---------- Windows ortamı ---------- */
const bar = p => { $('meter').hidden = p === null; $('meter').firstElementChild.style.width = (p || 0) * 100 + '%'; };
const why = x => /quota/i.test(x.name + x.message) ? 'cihazda yeterli yer yok' : x.message;
async function system() {
  ready = await Store.has('wine'); $('sys').hidden = ready; $('sysB').hidden = false; bar(null);
  const when = ls.get('disket-wine');
  if (ready && !when) ls.set('disket-wine', Date.now());
  if (!ready) $('sysT').textContent = when ? 'Windows ortamı ' + new Date(when).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) + ' tarihinde kaydedilmişti ama iOS onu silmiş. Yeniden indir ya da paketi Dosyalar\'dan yükle.' : 'Oyunları çalıştırmak için Wine paketi gerekiyor (92 MB). İndir ya da Dosyalar\'da sakladığın paketi yükle.';
}
$('sysGo').onclick = async () => {
  $('sysB').hidden = true; say('');
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const m = await (await fetch('system/manifest.json')).json(), out = await Store.writer('wine'); let got = 0;
    for (const p of m.parts) {
      const r = await fetch('system/' + p); if (!r.ok) throw new Error(p + ' (' + r.status + ')');
      const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; await out.write(value); got += value.length; bar(got / m.size); $('sysT').textContent = 'İndiriliyor: ' + mb(got) + ' / ' + mb(m.size); }
    }
    if (got !== m.size) throw new Error('eksik indirme'); await out.close(); await system();
  } catch (e) { say('Windows ortamı indirilemedi: ' + why(e) + '. Yeniden dene.'); await system(); }
};
$('sysPick').onclick = () => { $('sysFile').value = ''; $('sysFile').click(); };
$('sysFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  say(''); $('sysB').hidden = true; $('sysT').textContent = 'Paket kaydediliyor';
  try {
    const l = await Disk.zipList(f), inner = l.find(x => /TinyCore.*Wine.*\.zip$/i.test(x.name));
    if (!inner && !l.some(x => x.name.startsWith('opt/wine/'))) throw new Error('bu dosyada Wine paketi yok');
    if (inner) { const out = await Store.writer('wine'), rd = (await Disk.zipStream(f, inner)).getReader(); let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; await out.write(value); got += value.length; bar(got / inner.size); } await out.close(); }
    else await Store.putFile('wine', f, (a, b) => bar(a / b));
    await system();
  } catch (x) { await system(); say('Paket yüklenemedi: ' + why(x)); }
};

/* ---------- Oyun ekleme ---------- */
// Seçim, kopyalama bitene kadar temizlenmez: iOS geçici dosyayı silebilir
$('add').onclick = () => { if (busy) return say('Önceki oyun hâlâ kaydediliyor.'); $('file').value = ''; $('file').click(); };
$('file').onchange = e => { const f = [...e.target.files]; if (f.length) add(f); };

let pending = null; // CD imajını bekleyen yedek
async function restore(p, iso) {
  busy = true; $('sys').hidden = false; $('sysB').hidden = true; scrollTo({ top: 0 });
  try {
    if (p.head.iso && await Yedek.mark(iso) !== p.head.iso) throw new Error('bu, yedeğin alındığı CD imajı değil');
    const g = await Yedek.restore(p.zip, p.list, p.head, iso, (t, x) => { bar(x); $('sysT').textContent = p.head.game.name + ' geri yükleniyor: ' + t; }); say(g.name + ' yedekten geri yüklendi.');
  } catch (x) { say('Yedek geri yüklenemedi: ' + why(x)); }
  pending = null; busy = false; await system(); draw();
}
async function backup(g, plain) { // plain: geri yükleme yedeği yerine düz oyun klasörü
  if (busy) return say('Önceki işlem hâlâ sürüyor.');
  busy = true; $('sys').hidden = false; $('sysB').hidden = true; scrollTo({ top: 0 }); say(''); let ok = false;
  try {
    const zip = await Yedek[plain ? 'folder' : 'make'](g, (a, b) => { bar(a / b); $('sysT').textContent = g.name + (plain ? ' klasörü hazırlanıyor: ' : ' yedekleniyor: ') + a + ' / ' + b + ' dosya'; });
    const file = g.name.replace(/[^\p{L}\p{N} ._-]+/gu, '-') + (plain ? ' klasoru.zip' : ' yedek.zip'), d = window.claude && window.claude.use ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 15000, null))]) : null;
    $('sysT').textContent = (plain ? 'Oyun klasörü hazır: ' : 'Yedek hazır: ') + mb(zip.size) + '. Dosyalar\'a kaydet.'; bar(null);
    // Kaydetme penceresi dokunuş istediği için ayrı düğmeyle açılır
    const b = $('bakGo'); b.hidden = false;
    await new Promise(end => { b.onclick = async () => {
      try {
        if (d) await d.save({ filename: file, data: zip });
        else { const f = new File([zip], file, { type: 'application/zip' }); let sent = false; if (navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) try { await navigator.share({ files: [f] }); sent = true; } catch (x) { if (x.name === 'AbortError') throw x; /* büyük dosyada paylaşım olmazsa indirmeyi dene */ } if (!sent) { const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } }
        ok = true;
      } catch (x) { if (x.code !== 'declined' && x.name !== 'AbortError') say((plain ? 'Klasör' : 'Yedek') + ' kaydedilemedi: ' + (x.code || x.message)); }
      end();
    }; });
    b.hidden = true;
  } catch (x) { say((plain ? 'Klasör hazırlanamadı: ' : 'Yedek alınamadı: ') + why(x)); }
  busy = false; await system(); if (ok && plain) say('Oyun klasörü kaydedildi. Bu ZIP Disket yedeği değildir; oyunu bilgisayara ya da başka bir uygulamaya taşımak içindir.'); else if (ok) say('Yedek kaydedildi. Geri yüklemek için "Oyun ekle" ile yedeği' + (g.kind === 'iso' && !g.noCd ? ' ve CD imajını birlikte' : '') + ' seç.');
}
// Hazır paket: telefonun işlemcisi için derlenmiş program + oyun dosyaları. Dosyalar açılıp tek parça saklanır, oyun gerekeni oradan okur.
// Aynı kimlikli paketin yenisi eskisinin yerine geçer; içinde oyun dosyası yoksa yalnızca program yenilenir. Kayıtlara dokunulmaz.
async function paket(z, list) {
  busy = true; $('sys').hidden = false; $('sysB').hidden = true; scrollTo({ top: 0 }); let m = '';
  try {
    const ac = async n => { const f = list.find(x => x.name === n); return f && new Response(await Disk.zipStream(z, f)).blob(); }, P = JSON.parse(await (await ac('paket.json')).text());
    if (P.tur !== 'disket-paket' || !/^[a-z0-9-]{1,40}$/.test(P.kimlik || '')) throw new Error('bu paket tanınmıyor');
    const id = 'p-' + P.kimlik, old = await Store.game(id), dosya = list.filter(f => f.name.startsWith('oyun/')), js = await ac('motor/cm.js'), wasm = await ac('motor/cm.wasm'), kat = P.katman || 'ana';
    if (!old && (!js || !wasm || !dosya.length)) throw new Error('bu bir ek paket; önce oyunun ana paketini ekle');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const g = old || { id, kind: 'paket', added: Date.now(), color: games.length, exes: [], exe: '', size: 0, paket: { kat: [], liste: [] } }, k = g.paket;
    if (dosya.length) {
      const out = await Store.writer(id + '-d' + kat), yeni = []; let yer = 0; const top = dosya.reduce((a, f) => a + f.size, 0);
      for (const f of dosya) { const bas = yer, rd = (await Disk.zipStream(z, f)).getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; await out.write(value); yer += value.length; bar(yer / top); } if (yer - bas !== f.size) throw new Error(f.name + ' eksik açıldı'); yeni.push([f.name.slice(5), bas, f.size, kat]); $('sysT').textContent = (P.ad || g.name) + ' kaydediliyor: ' + mb(yer) + ' / ' + mb(top); }
      await out.close(); const ad = new Set(yeni.map(x => x[0].toLowerCase()));
      k.liste = k.liste.filter(x => x[3] !== kat && !ad.has(x[0].toLowerCase())).concat(yeni); if (!k.kat.includes(kat)) k.kat.push(kat);
    }
    if (js) await Store.putFile(id + '-js', js); if (wasm) await Store.putFile(id + '-wasm', wasm);
    if (js) { Object.assign(k, { ortam: P.ortam || {}, ilk: P.ilk || {}, kayit: P.kayit || '' }); g.surum = P.surum || ''; }
    if (!old) g.name = P.ad || 'Paket'; await Store.saveGame(g); m = (P.ad || g.name) + (old ? ' güncellendi. Kayıtların duruyor.' : ' hazır. Açmak için üstüne dokun.');
  } catch (x) { m = 'Paket eklenemedi: ' + why(x); }
  busy = false; await system(); await draw(); say(m);
}
async function add(files) {
  say('');
  try {
    if (pending) { const iso = files.find(f => /\.(iso|img|bin|mdf)$/i.test(f.name)); if (iso) return restore(pending, iso); pending = null; }
    for (const z of files.filter(f => /\.zip$/i.test(f.name))) {
      const list = await Disk.zipList(z); if (list.some(f => f.name === 'paket.json')) return paket(z, list);
      const head = await Yedek.read(z, list); if (!head) continue;
      const p = { zip: z, list, head }, iso = files.find(f => /\.(iso|img|bin|mdf)$/i.test(f.name));
      if (head.iso && !iso) { pending = p; return say(head.game.name + ' yedeği okundu. Şimdi yeniden "Oyun ekle"ye basıp aynı oyunun CD imajını seç.'); }
      return restore(p, iso);
    }
    const isCd = f => /\.(iso|img|bin|mdf)$/i.test(f.name), hasExe = files.some(f => /\.(exe|bat)$/i.test(f.name));
    // IMG ile birlikte CCD, SUB, CUE veya MDS seçilmişse asıl imaj en büyük olandır
    const image = !hasExe && files.filter(isCd).sort((a, b) => b.size - a.size)[0];
    let blob = image || files[0], kind = 'zip', list, cd; const name = blob.name.replace(/\.[^.]+$/, '');
    if (image) { kind = 'iso'; cd = await Disk.cdLayout(blob); list = await Disk.isoList(blob, cd); }
    else if (files.length === 1 && /\.zip$/i.test(blob.name)) list = await Disk.zipList(blob);
    else if (hasExe) { blob = await Disk.zipMake(files); list = files.map(f => ({ name: f.name, size: f.size })); }
    else throw new Error('ZIP, EXE veya CD imajı (ISO, IMG, BIN, MDF) seç. CUE, CCD ve SUB tek başına yetmez; RAR ve 7z desteklenmiyor.');
    if (kind === 'zip' && list.some(f => f.flags & 1)) throw new Error('Parolalı ZIP açılamıyor.');
    if (kind === 'zip' && list.some(f => f.method !== undefined && f.method !== 0 && f.method !== 8)) throw new Error('Bu ZIP desteklenmeyen bir sıkıştırma kullanıyor. Yeniden standart ZIP yap.');
    const progs = Disk.programs(list, kind).slice(0, 60); if (!progs.length) throw new Error('İçinde çalıştırılacak bir EXE bulunamadı.');
    const root = kind === 'iso' ? 'e:/' : 'c:/files/';
    const g = { id: 'g' + Date.now().toString(36), name: name.replace(/[_-]+/g, ' ').trim() || 'Oyun', kind, cd, prot: Disk.protection(list.map(f => f.name)), size: blob.size, added: Date.now(), color: games.length, exes: progs.map(p => root + p.name), exe: root + progs[0].name, controls: 'mouse', res: '800x600', win: 'win98', bpp: '', gfx: '', engine: ENGINE };
    edit(g, blob);
  } catch (x) { say(x.message); }
}
let editing, patching = null; const PATCH = 'Bu kopyaya yama yükle (ZIP ya da EXE)';
async function edit(g, blob) {
  const pk = g.kind === 'paket'; for (const x of $('dlg').querySelectorAll('label,details,.ince,#fCd,#fRes0,#fBak,#fDir,#fCopy,#fPatch,#fTune')) x.classList.toggle('pk', pk && !x.querySelector('#fName'));
  const inst = blob ? [] : await Store.installed(g.id).catch(() => []);
  editing = { g, blob }; $('dT').textContent = blob ? 'Yeni oyun' : 'Ayarlar'; $('fDel').hidden = !!blob;
  const prot = g.prot || (blob ? '' : await Store.installedProtection(g.id).catch(() => ''));
  $('fProt').hidden = !prot; $('fProt').textContent = prot ? 'Bu oyunda ' + prot + ' CD koruması var. Kurulum tamamlansa bile oyun büyük ihtimalle açılmaz. Disket korumayı atlatmaz.' : '';
  $('fName').value = g.name; const all = [...new Set([g.exe, ...inst, ...g.exes])];
  $('fExe').replaceChildren(...all.map(x => { const o = document.createElement('option'); o.value = x; o.textContent = (inst.includes(x) ? (Disk.tool(x) ? 'Araç: ' : 'Kurulu: ') : x.startsWith('e:/') ? 'CD: ' : '') + x.replace('c:/files/', '').replace(/\//g, '\\'); return o; })); $('fExe').value = g.exe;
  for (const [i, k] of [['fCtl', 'controls'], ['fRes', 'res'], ['fWin', 'win'], ['fBpp', 'bpp'], ['fGfx', 'gfx'], ['fEng', 'engine'], ['fFps', 'fps'], ['fPil', 'pil']]) $(i).value = g[k] || '';
  $('fGfx').onchange = () => { $('fFpsL').hidden = $('fGfx').value !== 'cnc'; }; $('fGfx').onchange();
  $('fCd').hidden = !!blob || g.kind !== 'iso' || g.noCd || !/^c:/i.test(g.exe); $('fCd').textContent = 'CD imajını sil (' + mb(g.size) + ')'; $('fBak').hidden = !!blob; $('fDir').hidden = !!blob || !Yedek.folderOf(g); $('fCopy').hidden = !!blob; $('fPatch').hidden = !!blob || !g.copy || !Yedek.folderOf(g); $('fPatch').textContent = PATCH; $('fTune').hidden = !!blob || !(inst.length || /^c:/.test(g.exe)); $('fRes0').hidden = !!blob || !inst.length || !!g.noCd; $('fRes0').textContent = 'C: sürücüsünü sıfırla, baştan kur'; $('fDel').textContent = 'Sil'; $('dlg').returnValue = ''; $('dlg').showModal();
}
$('dlg').addEventListener('close', async () => {
  if ($('dlg').returnValue !== 'save') return;
  const { g, blob } = editing; Object.assign(g, { name: $('fName').value.trim() || g.name, exe: $('fExe').value, controls: $('fCtl').value, res: $('fRes').value, win: $('fWin').value, bpp: $('fBpp').value, gfx: $('fGfx').value, engine: $('fEng').value, jit: $('fEng').value === g.engine ? g.jit : 0, fps: $('fFps').value, pil: $('fPil').value });
  try {
    if (blob) {
      busy = true; $('sys').hidden = false; $('sysB').hidden = true; scrollTo({ top: 0 });
      await Store.putFile(g.id, blob, (a, b) => { bar(a / b); $('sysT').textContent = g.name + ' telefona kaydediliyor: ' + mb(a) + ' / ' + mb(b); });
    }
    await Store.saveGame(g);
  } catch (x) { if (blob) await Store.removeFile(g.id).catch(() => {}); say('Oyun kaydedilemedi: ' + why(x)); }
  busy = false; await system(); draw();
});
$('fCd').onclick = async () => { const g = editing.g; if (!$('fCd').textContent.startsWith('Emin')) { $('fCd').textContent = 'Emin misin? Oyun çalışırken CD isterse açılmaz'; return; } await Store.removeFile(g.id); g.noCd = true; await Store.saveGame(g); $('dlg').close('x'); draw(); };
$('fRes0').onclick = async () => { const g = editing.g; if (!$('fRes0').textContent.startsWith('Emin')) { $('fRes0').textContent = 'Emin misin? Kurulum ve oyun kayıtları silinir'; return; } await Store.resetDrive(g); const cd = g.exes.find(x => /^e:/.test(x)); if (cd) g.exe = cd; await Store.saveGame(g); $('dlg').close('x'); draw(); say('C: sürücüsü boşaltıldı. Oyunu açınca kurulum baştan başlar.'); };
$('wDel').onclick = async () => { if ($('wDel').textContent === 'Windows ortamını sil') { $('wDel').textContent = 'Eminim, sil (oyunlar kalır)'; return; } await Store.removeFile('wine'); ls.set('disket-wine', null); $('wDel').textContent = 'Windows ortamını sil'; await system(); draw(); };
const work = async (title, fn) => { if (busy) return say('Önceki işlem hâlâ sürüyor.'); busy = true; $('sys').hidden = false; $('sysB').hidden = true; scrollTo({ top: 0 }); say(''); let m = ''; try { m = await fn((t, x) => { bar(x); $('sysT').textContent = title + ': ' + t; }); } catch (x) { m = title + ' yapılamadı: ' + why(x); } busy = false; await system(); await draw(); say(m); };
$('fCopy').onclick = () => { const g = editing.g; $('dlg').close('x'); work('Kopyalama', async step => { const n = await Yedek.clone(g, g.name + ' kopya', step); return n.name + ' hazır, kendi kurulumu ve kayıtları var. ' + g.name + ' aynen duruyor. Adını Ayarlar\'dan değiştirebilirsin.'; }); };
$('fPatch').onclick = () => { patching = editing.g; $('yama').value = ''; $('yama').click(); };
$('yama').onchange = async () => {
  const g = patching, files = [...$('yama').files]; if (!g || !files.length) return; $('dlg').close('x');
  work('Yama', async step => {
    let list, open; const zip = files.length === 1 && /\.zip$/i.test(files[0].name) ? files[0] : null;
    if (files.some(f => /\.(rar|7z)$/i.test(f.name))) throw new Error('RAR ve 7z açılamıyor. Dosyaları Dosyalar uygulamasında ya da bilgisayarda açıp ZIP yap');
    if (zip) { list = await Disk.zipList(zip); if (list.some(f => f.flags & 1)) throw new Error('parolalı ZIP açılamıyor'); open = async f => new Response(await Disk.zipStream(zip, f)).blob(); } else { list = files; open = async f => f; }
    const pl = await Yedek.plan(g, list), exe = pl.items.filter(x => /\.exe$/i.test(x.rel) && !x.old);
    await Yedek.patch(g, pl, open, x => step('dosyalar yazılıyor', x));
    const where = pl.dir || 'oyun klasörü';
    // Topluluk veritabanları resmî 3.9.68 yamasını ister; o sürümün programı tam bu boyuttadır
    const cm = pl.by.get('cm0102.exe'), size = cm && (cm[1].ref ? cm[1].ref.size : 0), old = cm && size !== 7192576 && !pl.items.some(x => /(^|\/)cm0102\.exe$/i.test(x.rel)) && pl.items.some(x => /(^|\/)(euro|player_setup)\.cfg$/i.test(x.rel)) ? ' Dikkat: bu kopyadaki CM 3.9.68 sürümü görünmüyor; güncel kadrolar için önce resmî 3.9.68 yamasını bu kopyaya kur.' : '';
    return g.name + ': ' + pl.total + ' dosya ' + where + ' içine yazıldı, ' + pl.hit + ' tanesi eskisinin yerine geçti.' + (exe.length ? ' Yama programı (' + exe[0].rel.split('/').pop() + ') için Ayarlar > Program listesinden onu seçip bir kez çalıştır, sonra oyunun kendi programına dön.' : pl.hit ? '' : ' Hiçbir dosya eskisiyle eşleşmedi, doğru yama olduğundan emin ol.') + old;
  });
};
$('fDir').onclick = () => { const g = editing.g; $('dlg').close('x'); backup(g, true); };
$('fBak').onclick = () => { const g = editing.g; $('dlg').close('x'); backup(g); };
$('fTune').onclick = () => { const g = editing.g; g.exe = $('fExe').value; $('dlg').close('x'); tune(g); };
$('fDel').onclick = async () => { if ($('fDel').textContent === 'Sil') { $('fDel').textContent = 'Kayıtlarla birlikte sil'; return; } await Store.remove(editing.g); $('dlg').close('x'); draw(); };

/* ---------- Oynatma ---------- */
// Kapanan oturumun 512 MB'lık belleğini tarayıcı hemen bırakmıyor; yenisi üstüne binerse iOS sayfayı kapatıyor.
// Belleğin gerçekten bırakıldığını izler, gerekirse çöp toplayıcıyı küçük ayırmalarla dürter.
let freed = Promise.resolve();
const gone = new Map(), watch = 'FinalizationRegistry' in window ? new FinalizationRegistry(k => { const f = gone.get(k); gone.delete(k); f && f(); }) : null;
async function dropFrame() {
  const f = frame, key = Math.random(); frame = null; document.body.style.overflow = ''; if (!f) return;
  let buf = null; try { const w = f.contentWindow; buf = w.HEAPU8 ? w.HEAPU8.buffer : w.Module && w.Module.HEAPU8 && w.Module.HEAPU8.buffer; } catch {}
  let done = !(watch && buf); if (!done) { gone.set(key, () => { done = true; }); watch.register(buf, key); } buf = null;
  const blank = new Promise(ok => { f.onload = ok; setTimeout(ok, 1500); }); f.style.display = 'none'; f.src = 'about:blank';
  freed = (async () => {
    await blank; f.remove();
    for (let i = 0; i < 40 && !done; i++) { for (let j = 0; j < 4; j++) new Uint8Array(16777216)[0] = 1; await new Promise(r => setTimeout(r, 150)); }
    ls.set('disket-bellek', done ? 'boşaldı' : 'boşaldığı doğrulanamadı');
  })();
  return freed;
}
let frame = null, now = null, tuning = null, wantTune = null, onExit = null, onEvent = null;
function open_(g, hash) {
  now = g; ls.set('disket-run', { id: g.id, name: g.name, engine: g.engine, at: Date.now() });
  frame = document.createElement('iframe'); frame.id = 'frame'; frame.allow = 'autoplay; fullscreen; screen-wake-lock; clipboard-write'; frame.src = 'play.html?v=0.21#' + hash; frame.title = g.name;
  document.body.append(frame); document.body.style.overflow = 'hidden'; frame.focus();
}
async function play(g) { if (g.kind === 'paket') { location.href = 'hizli.html?id=' + encodeURIComponent(g.id); return; } if (!ready) { say('Önce Windows ortamını indir.'); return; } if (frame || opening) return; opening = true; const t = setTimeout(() => say('Önceki oyunun belleği boşaltılıyor, ' + g.name + ' birazdan açılacak.'), 300); await freed; clearTimeout(t); say(''); opening = false; if (!frame) open_(g, g.id); }
let opening = false;
addEventListener('message', async e => {
  if (!frame || e.source !== frame.contentWindow || !e.data || !e.data.disket) return;
  const d = e.data;
  if (d.disket === 'beat') ls.set('disket-run', { id: now.id, name: now.name, engine: now.engine, at: Date.now(), report: d.report });
  if (d.disket === 'tune') wantTune = now.id;
  if (d.disket === 'exit') {
    ls.set('disket-run', null); ls.set('disket-kesinti-' + now.id, null); dropFrame();
    if (onExit) return onExit();
    const g = await Store.game(now.id); keep(g, d.report); if (d.cover) { g.cover = d.cover; g.coverMine = !!d.mine || g.coverMine; } await Store.saveGame(g); await draw();
    if (wantTune) { wantTune = null; tune(g); }
    return;
  }
  onEvent && onEvent(d);
});

/* ---------- Uygun ayarı bulma ---------- */
async function tune(g) {
  if (!ready || tuning) return;
  if (!/^c:\//i.test(g.exe)) return say('Önce Ayarlar\'dan kurulu programı seç, sonra yeniden dene.');
  const prot = g.prot || await Store.installedProtection(g.id).catch(() => ''); if (prot) return say(g.name + ' ' + prot + ' CD koruması kullanıyor. Çökme bundan kaynaklanıyor, ekran ayarları çözmez.');
  const base = { exe: g.exe, res: g.res, engine: g.engine, win: 'win98', bpp: '', gfx: '' }, short = x => x.split('/').pop();
  const plans = [['16 bit renk', { bpp: '16' }], ['Uyumlu DirectDraw', { gfx: 'cnc' }], ['16 bit, yazılım grafik', { bpp: '16', gfx: 'gdi' }], ['32 bit, yazılım grafik', { gfx: 'gdi' }], ['Uyumlu DirectDraw, 16 bit', { gfx: 'cnc', bpp: '16' }], ['Windows XP, 16 bit', { win: 'winxp', bpp: '16' }], ['Windows 95, 16 bit', { win: 'win95', bpp: '16' }]].map(([n, s]) => ({ n, set: { ...base, ...s } }));
  const dir = g.exe.replace(/[^/]*$/, ''), twin = (await Store.installed(g.id).catch(() => [])).filter(x => x !== g.exe && x.replace(/[^/]*$/, '') === dir && !/unins|setup|dx|readme|register|ereg|help/i.test(short(x))).slice(0, 3);
  for (const x of twin) plans.push({ n: short(x) + ', 16 bit', set: { ...base, exe: x, bpp: '16' } }, { n: short(x) + ', uyumlu DirectDraw', set: { ...base, exe: x, gfx: 'cnc' } });
  plans.push({ n: 'ayrıntılı iz', trace: true, set: { ...base, bpp: '16' } });
  const out = [], bar = $('tune'); let stop = false, won = null; tuning = true;
  const close = () => new Promise(ok => { const t = setTimeout(() => { if (frame) { dropFrame(); ls.set('disket-run', null); } onExit = null; ok(); }, 20000); onExit = () => { clearTimeout(t); onExit = null; ok(); }; frame.contentWindow.postMessage({ disketCmd: 'close' }, '*'); });
  const text = () => new Promise(ok => { onEvent = d => d.disket === 'text' && ok(d.text); frame.contentWindow.postMessage({ disketCmd: 'text' }, '*'); setTimeout(() => ok(''), 4000); });
  bar.hidden = false;
  for (let i = 0; i < plans.length && !stop && !won; i++) {
    const p = plans[i]; $('tuneT').textContent = 'Deneme ' + (i + 1) + ' / ' + plans.length + ': ' + p.n; $('tuneY').hidden = $('tuneN').hidden = true;
    if (p.set.gfx === 'cnc') { g.cncUsed = true; await Store.saveGame(g); }
    await freed; ls.set('disket-try', { trace: !!p.trace, set: p.set });
    const result = await new Promise(ok => {
      const late = setTimeout(() => ok('pencere açılmadı'), p.trace ? 240000 : 100000);
      const done = r => { clearTimeout(late); ok(r); };
      onEvent = d => {
        if (d.disket === 'shown') { clearTimeout(late); setTimeout(() => { $('tuneT').textContent = p.n + ': oyun düzgün görünüyor mu?'; $('tuneY').hidden = $('tuneN').hidden = false; }, 9000); }
        if (d.disket === 'crash') setTimeout(() => done('çöktü'), i === 0 || p.trace ? 14000 : 2500);
      };
      $('tuneY').onclick = () => done('çalıştı'); $('tuneN').onclick = () => done('düzgün değil'); $('tuneX').onclick = () => { stop = true; done('durduruldu'); };
      open_(g, g.id + '~');
    });
    const t = await text(); out.push('=== ' + p.n + ': ' + result + ' ===\n' + (result === 'çalıştı' ? '' : i === 0 || p.trace ? t : (/^cokme: .*$/m.exec(t) || [''])[0]));
    if (result === 'çalıştı') won = p; await close(); onEvent = null;
  }
  bar.hidden = true; tuning = null; ls.set('disket-try', null);
  const cur = await Store.game(g.id); if (won) Object.assign(cur, won.set); cur.tune = out.join('\n\n'); await Store.saveGame(cur); await draw();
  if (won) say('Bulundu: ' + won.n + '. Ayar kaydedildi, oyunu artık normal açabilirsin.');
  else { say('Denenen ayarlarla düzgün açılmadı. Raporu kopyalayıp gönder.'); showReport(cur.name + ' ayar denemeleri', cur.tune); }
}

// Son üç oturumun raporu durur; kısa bir deneme, asıl bakılacak oturumu silmesin
function keep(g, r) { const d = new Date(); g.reports = [{ zaman: d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), ...r }, ...(g.reports || (g.report ? [g.report] : []))].slice(0, 3); g.report = r; }
const lines = r => Object.entries(r).map(([k, v]) => k + ': ' + v).join('\n');
function reports(g) { const a = g.reports || [g.report]; return a.length < 2 ? lines(a[0]) : a.map((r, i) => '=== ' + (i ? i + ' önceki oturum' : 'Son oturum') + ' ===\n' + lines(r)).join('\n\n'); }
function showReport(name, r) { $('repH').textContent = name; $('repT').textContent = typeof r === 'string' ? r : Object.entries(r).map(([k, v]) => k + ': ' + v).join('\n'); $('repC').textContent = 'Kopyala'; $('rep').showModal(); }
$('repC').onclick = async () => { try { await navigator.clipboard.writeText($('repH').textContent + '\n' + $('repT').textContent); $('repC').textContent = 'Kopyalandı'; } catch { const r = document.createRange(); r.selectNodeContents($('repT')); getSelection().removeAllRanges(); getSelection().addRange(r); $('repC').textContent = 'Metin seçildi, elle kopyala'; } };

// Kendi adresinde açıldıysa ana ekrana eklenebilir ve çevrimdışı çalışır
if (parent === window && (location.protocol === 'https:' || /^(localhost|127\.)/.test(location.hostname)) && !/claude/.test(location.hostname)) {
  for (const [rel, href] of [['manifest', 'manifest.webmanifest'], ['apple-touch-icon', 'icon-180.png']]) { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.append(l); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

(async () => {
  try {
    if (!('DecompressionStream' in window) || typeof WebAssembly.JSTag === 'undefined') say('Tarayıcın eski olabilir. Disket için Safari 18.4 veya üstü gerekiyor.');
    const old = await Store.dropOld(); if (old.old) { ls.set('disket-demo', null); say('Önceki sürümün kaydettiği dosyalar iOS\'ta okunamıyordu, onları kaldırdım. Windows ortamını' + (old.lost ? ' ve oyununu' : '') + ' bir kez daha ekle.'); }
    // İlk açılışta bizim yazdığımız telifsiz test programını rafa koy
    if (!ls.get('disket-demo') && !(await Store.games()).length) {
      const r = await fetch('demo/kontrol-testi.zip');
      if (r.ok) { const b = await r.blob(); await Store.putFile('gdemo', b); await Store.saveGame({ id: 'gdemo', name: 'Kontrol Testi', kind: 'zip', size: b.size, added: 0, color: 0, exes: ['c:/files/TEST.EXE'], exe: 'c:/files/TEST.EXE', controls: 'mouse', res: '640x480', win: 'win98', bpp: '', gfx: '', engine: ENGINE }); ls.set('disket-demo', 1); }
    }
    await system(); await draw();
    const c = ls.get('disket-run'); ls.set('disket-run', null);
    if (c && !old.old && c.report && /şu an/.test(c.report.arka_plan || '') && !/^e:/.test(c.report.program || '')) { ls.set('disket-kesinti-' + c.id, null); const g = await Store.game(c.id);
      if (g) { keep(g, { durum: 'Arka plandayken kapandı.', ...c.report }); await Store.saveGame(g); await draw(); }
      say(c.name + ' sen başka uygulamadayken kapandı; iOS bunu yer açmak için yapar. Oyun içinde en son kaydettiğin yerden sürdürebilirsin.'); }
    else if (c && !old.old && c.engine === 'jit' && ENGINE === 'int') { const g = await Store.game(c.id); const r = c.report || {}, early = !r.sure_sn || (r.sure_sn < 600 && !/şu an/.test(r.arka_plan || '')); // uzun oynanmış ya da arka planda kapanmışsa çökme değil, uygulamadan çıkılmış demektir
      const n = early ? 1 + (+ls.get('disket-kesinti-' + c.id) || 0) : 0; ls.set('disket-kesinti-' + c.id, n || null);
      // Tek bir kesinti uygulamayı elle kapatmak da olabilir; motor ancak üst üste ikincide değişir
      if (g && g.engine === 'jit' && n === 1) { keep(g, { durum: 'Hızlı motorla oturum erken kesildi, motor değiştirilmedi.', ...(c.report || {}) }); await Store.saveGame(g); await draw(); say(g.name + ' geçen sefer erken kapandı. Motor Hızlı kaldı; bir kez daha olursa daha az bellekle deneyeceğim.'); }
      else if (g && g.engine === 'jit' && early && g.jit !== 4000) { ls.set('disket-kesinti-' + c.id, null); g.jit = 4000; keep(g, { durum: 'Hızlı motor iki kez kesildi, daha az bellekle denenecek.', ...(c.report || {}) }); await Store.saveGame(g); await draw(); say(g.name + ' yine erken kapandı. Motor Hızlı kaldı ama artık daha az bellek kullanacak; yeniden dene.'); }
      else if (g && !early) { keep(g, { durum: 'Oturum kapanmadan kesildi.', ...(c.report || {}) }); await Store.saveGame(g); await draw(); say(g.name + ' yarıda kesildi. Oyun içinde en son kaydettiğin yerden sürdürebilirsin.'); }
      else if (g && g.engine === 'jit' && early) { ls.set('disket-kesinti-' + c.id, null); g.engine = 'int'; keep(g, { durum: 'JIT motoruyla oturum kesildi, güvenli motora dönüldü.', ...(c.report || {}) }); await Store.saveGame(g); await draw(); say(g.name + ' az bellekli Hızlı motorla da üst üste kesildi. Güvenli motora döndüm, oyun yavaşlar; Ayarlar > Motor bölümünden yine Hızlı yapabilirsin. Kayıtların duruyor.'); } }
    else if (c && !old.old) { const r = { durum: 'Oturum kapanmadan kesildi.', ...(c.report || {}) }; const g = await Store.game(c.id); if (g) { keep(g, r); await Store.saveGame(g); await draw(); } const inst = g ? await Store.installed(g.id).catch(() => []) : [];
      if (inst.length && /^e:/.test(g.exe)) { say(c.name + ' kapandı ama kurulan dosyalar duruyor. Çalışacak programı aşağıdan seçip oyunu dene.'); await edit(g); $('fExe').value = inst[0]; }
      else say(c.name + ' yarıda kesildi. Ayrıntı oyunun raporunda.'); }
  } catch (x) { say('Cihaz depolaması açılamadı: ' + x.message + '. Özel sekmede olmadığından emin ol.'); }
})();
}
