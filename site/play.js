const $ = i => document.getElementById(i), id = decodeURIComponent(location.hash.slice(1)).replace(/~$/, '');
const t0Wall = Date.now(), t0 = performance.now(), logs = [], info = { shownAt: 0, fatal: '' };
const ls = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const trial = /~$/.test(location.hash) ? ls('disket-try') : null, trace = !!(trial && trial.trace), trail = [];
const tell = (type, data) => parent !== window && parent.postMessage({ disket: type, ...data }, '*');
const secs = () => Math.round((performance.now() - t0) / 1000);

/* ---------- Günlük ---------- */
for (const k of ['log', 'warn', 'error']) {
  const o = console[k].bind(console);
  console[k] = (...a) => {
    const s = a.map(String).join(' '); o(...a);
    if (/^Showing Window/m.test(s)) shown();
    if (/compiledBlocks=(\d+)/.test(s)) { info.blocks = +RegExp.$1; progress(); }
    if (/avg=(\d+).*max=(\d+)/.test(s) && /MIPS/.test(s)) { info.mips = +RegExp.$1; info.mipsMax = +RegExp.$2; }
    if (/abort|out of memory|RangeError|Exception thrown|CompileError/i.test(s)) info.fatal = s.slice(0, 300);
    if (!/\[MIPS\]/.test(s)) info.moved = Date.now();
    if (trace && !info.crash && /:(trace|warn|fixme|err):/.test(s)) { trail.push(s.slice(0, 260)); if (trail.length > 140) trail.shift(); if (/:(trace|warn):/.test(s)) return; }
    if (!info.crash && /Unhandled (page fault|exception|illegal|division|stack|privileged)|starting debugger/i.test(s)) crashed(s);
    logs.push(secs() + 's ' + s.slice(0, 220)); if (logs.length > 120) logs.splice(0, 40);
  };
}
function progress() { if (!info.shownAt) $('wb') && $('wb').style.setProperty('--p', Math.min(95, 8 + secs() * 3) + '%'); }
function shown() {
  if (info.shownAt) return;
  info.shownAt = secs(); tell('shown', {}); $('wb') && $('wb').style.setProperty('--p', '100%');
  setTimeout(() => $('wait') && $('wait').remove(), 400);
}
// Oyun çöktü: hata yerindeki makine kodunu ve DLL listesini rapora ekle, kullanıcıya seçenek sun
function crashed(line) {
  info.crash = line.slice(0, 200); info.crashAt = secs();
  const m = /at address (?:0x)?([0-9A-F]{8})/i.exec(line); if (m) try { info.code = peek(parseInt(m[1], 16)); } catch (e) { info.code = 'okunamadı: ' + (e.message || e.name); }
  tell('crash', {});
  if (!trial) setTimeout(async () => {
    const prot = game.prot || await Store.installedProtection(id).catch(() => '');
    if (prot) { info.fatal ||= prot + ' CD koruması'; $('cText').textContent = 'Bu oyunda ' + prot + ' CD koruması var ve çökme oradan geliyor. Ekran ayarları çözmez, Disket korumayı atlatmaz.'; $('cTune').hidden = true; }
    $('crash').hidden = false;
  }, 1500);
}
function peek(va) {
  const m = /^c:\/(.*)$/i.exec(game.exe); if (!m) return 'CD programı';
  const u = FS.readFile('/root/key/' + id + '/home/username/.wine/drive_c/' + m[1]), d = new DataView(u.buffer, u.byteOffset, u.length), pe = d.getUint32(60, true), base = d.getUint32(pe + 52, true), n = d.getUint16(pe + 6, true), sec = pe + 24 + d.getUint16(pe + 20, true);
  const off = rva => { for (let i = 0; i < n; i++) { const s = sec + i * 40, a = d.getUint32(s + 12, true), z = Math.max(d.getUint32(s + 8, true), d.getUint32(s + 16, true)); if (rva >= a && rva < a + z) return d.getUint32(s + 20, true) + rva - a; } return -1; };
  const text = o => { let t = ''; while (o > 0 && u[o] && t.length < 60) t += String.fromCharCode(u[o++]); return t; }, dll = [];
  for (let p = off(d.getUint32(pe + 128, true)); p > 0 && d.getUint32(p + 12, true) && dll.length < 40; p += 20) dll.push(text(off(d.getUint32(p + 12, true))));
  const at = off(va - base), hex = at < 0 ? 'exe dışında' : [...u.slice(Math.max(0, at - 512), at + 128)].map(x => x.toString(16).padStart(2, '0')).join('');
  return 'boyut ' + u.length + ', taban ' + base.toString(16) + ', DLL: ' + dll.join(' ') + '\n512 bayt öncesinden: ' + hex;
}
function fail(m) { info.fatal ||= m; if ($('wait')) { $('wt').textContent = 'Açılamadı'; $('wp').textContent = m; $('wb') && $('wb').remove(); } }

/* ---------- Dosyaları belleğe almadan bağlama ---------- */
const CHUNK = 262144;
// Son okunan parçaları tutan ortak önbellek (en çok 128 MB)
const Cache = { map: new Map(), bytes: 0,
  take(k) { const c = this.map.get(k); if (c) { this.map.delete(k); this.map.set(k, c); } return c; },
  put(k, c) { this.map.set(k, c); this.bytes += c.length; for (const [o, v] of this.map) { if (this.bytes <= 134217728) break; this.map.delete(o); this.bytes -= v.length; } }
};
let readers = 0;
// Bir Blob'u parça parça okuyan işlev üretir
function reader(blob, cd, size, warm) {
  const me = ++readers + ':', raw = cd && cd.stride !== 2048;
  // Az önce bellekteyken diske taşınan dosya büyük ihtimalle yine okunacak; baytları hazırken önbelleğe konur
  if (warm && size <= 16777216) for (let p = 0; p < size; p += CHUNK) Cache.put(me + p / CHUNK, warm.slice(p, Math.min(size, p + CHUNK)));
  return i => {
    let c = Cache.take(me + i); if (c) { info.hits = (info.hits || 0) + 1; return c; }
    const from = i * CHUNK, to = Math.min(size, from + CHUNK);
    // Ham imajda aynı sektörleri başlıklarıyla okuyup ayıkla
    c = raw ? Disk.cook(readSync(blob, from / 2048 * cd.stride, to / 2048 * cd.stride), cd) : readSync(blob, from, to);
    info.moved = Date.now(); info.reads = (info.reads || 0) + 1; Cache.put(me + i, c); return c;
  };
}
function copyOut(get, size, buf, off, len, pos) {
  const n = Math.max(0, Math.min(len, size - pos));
  for (let d = 0; d < n;) { const p = pos + d, i = Math.floor(p / CHUNK), q = p - i * CHUNK, c = get(i), k = Math.min(n - d, c.length - q); buf.set(c.subarray(q, q + k), off + d); d += k; }
  return n;
}

/* ---------- C: sürücüsünü bellekten diske taşıma ----------
   Motor, kurulan her dosyayı bellekte tutar. Kurulum büyüyünce iOS sayfayı kapatır.
   Burada 4 KB üstü dosyalar toplu paketler hâlinde diske yazılıp bellekten atılır, gerektikçe geri okunur. */
const Drive = {
  BIG: 4096, mounts: new Map(), changed: Date.now(),
  walk(mp, fn) {
    const go = (n, p) => { for (const [k, c] of Object.entries(n.contents)) { const q = p + '/' + k; if (FS.isDir(c.mode)) go(c, q); else if (FS.isFile(c.mode)) fn(c, q); } };
    go(FS.lookupPath(mp).node, mp);
  },
  stamp: n => +new Date(n.mtime),
  writing: n => FS.streams.some(s => s && s.node === n && (s.flags & 3)),
  smart(node) { // dosyanın işlevlerini bir kez sarar; açık akışlar da aynı nesneyi kullanır
    if (node.smart) return; node.smart = true;
    const o = { ...node.stream_ops }, load = () => {
      if (!node.away) return;
      const u = new Uint8Array(node.usedBytes), a = node.away; for (let p = 0; p < u.length; p += CHUNK) u.set(a.get(p / CHUNK), p);
      node.contents = u; node.away = null; node.ref = null;
    };
    node.reload = load;
    node.stream_ops.read = (st, b, off, len, pos) => node.away ? copyOut(node.away.get, node.usedBytes, b, off, len, pos) : o.read(st, b, off, len, pos);
    node.stream_ops.write = (...x) => { load(); return o.write(...x); };
    node.stream_ops.mmap = (...x) => { load(); return o.mmap(...x); };
    const set = node.node_ops.setattr; node.node_ops = { ...node.node_ops, setattr: (n, a) => { if (a.size !== undefined) load(); return set(n, a); } };
  },
  evict(node, blob, ref) { this.smart(node); node.away = { get: reader(blob.slice(ref.off, ref.off + ref.size), null, ref.size, node.contents.length >= ref.size && secs() > 20 ? node.contents : null) }; node.ref = ref; node.contents = new Uint8Array(0); node.usedBytes = ref.size; },
  async store(mp, all) { // değişmiş dosyaları tek pakette diske yazar
    const list = []; let total = 0;
    this.walk(mp, n => { if (!n.away && n.usedBytes >= this.BIG && (all || !this.writing(n))) list.push(n); });
    if (!list.length) return;
    const key = 'c-' + id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), w = await Store.writer(key), done = [];
    for (const n of list) {
      const at = this.stamp(n), size = n.usedBytes, off = total; let p = 0;
      if (n.away || size < this.BIG) continue;
      for (; p < size && !n.away && this.stamp(n) === at; p += 1048576) { const c = n.contents.slice(p, Math.min(size, p + 1048576)); await w.write(c); total += c.length; }
      if (total - off === size) done.push([n, at, { key, off, size }]);
    }
    await w.close(); const f = await Store.file(key);
    for (const [n, at, ref] of done) if (!n.away && this.stamp(n) === at && n.usedBytes === ref.size) this.evict(n, f, ref);
  },
  saved: new Map(), // sürücü -> veritabanındaki kayıtların kullandığı paketler
  async tidy() { // kullanılmayan paketleri siler, çoğu boşa çıkanları yeniden paketlenmek üzere geri açar
    // Veritabanı hâlâ gösteriyorsa paket silinmez; yarıda kesilen oturum eski hâline dönebilsin
    const kept = new Set([...this.saved.values()].flatMap(x => [...x])), live = new Map(); for (const mp of this.mounts.keys()) this.walk(mp, n => { if (n.ref) { const l = live.get(n.ref.key) || { b: 0, nodes: [] }; l.b += n.ref.size; l.nodes.push(n); live.set(n.ref.key, l); } });
    for (const k of await Store.keys('c-' + id + '-')) {
      const l = live.get(k); if (!l) { if (!kept.has(k)) await Store.removeFile(k); continue; }
      if (l.b < 33554432 && l.b * 2 < await Store.usage(k)) for (const n of l.nodes) { n.reload(); n.mtime = this.stamp(n) + 1; } // tarih değişmezse yeni yeri kaydedilmez
    }
  },
  usage() { let n = 0, b = 0, ram = 0; for (const mp of this.mounts.keys()) this.walk(mp, x => { n++; b += x.usedBytes; if (!x.away) ram += x.contents.length; }); return { n, mb: Math.round(b / 1048576), ram: Math.round(ram / 1048576) }; }
};


// Dosyayı siler ve motorun "bu dosya silindi" kaydından da çıkarır; böylece paketteki özgün hâli görünür
function dropFile(path) {
  if (/\.reg$/i.test(path)) info.regLost = true;
  try { FS.unlink(path); } catch {}
  const root = '/root/key/' + id, list = root + '/wine.zip.deleted';
  try { const t = FS.readFile(list, { encoding: 'utf8' }), k = t.split('\n').filter(x => x.trim() !== path.slice(root.length)).join('\n'); if (k !== t) FS.writeFile(list, k); } catch {}
}
// Kayıt defteri eksikse ya da kaybolduktan sonra yarım yeniden oluştuysa üç dosyası birlikte varsayılana döner
function checkRegistry(lost) {
  const w = '/root/key/' + id + '/home/username/.wine/'; let bad = lost.some(l => /\/\.wine\/[^/]+\.reg$/i.test(l.path));
  try { bad ||= FS.stat(w + 'system.reg').size < 900000; } catch {}
  if (bad) for (const f of ['system.reg', 'user.reg', 'userdef.reg']) dropFile(w + f);
}
// Kaybolan kurulum dosyalarını CD'deki aynı adlı dosyadan geri koyar
async function repair(lost) {
  const cd = Disket.blobs['disc.iso']; let left = lost;
  if (cd) {
    const files = await Disk.isoList(cd, game.cd || { stride: 2048, skip: 0 }), by = new Map();
    for (const f of files) { const k = f.name.split('/').pop().toLowerCase(); by.has(k) ? by.get(k).push(f) : by.set(k, [f]); }
    const tail = (a, b) => { const x = a.toLowerCase().split('/').reverse(), y = b.toLowerCase().split('/').reverse(); let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i; };
    left = [];
    for (const l of lost) {
      const c = (by.get(l.path.split('/').pop().toLowerCase()) || []).filter(f => f.size && (!l.size || f.size === l.size)).sort((a, b) => tail(b.name, l.path) - tail(a.name, l.path));
      if (!c.length) { left.push(l); continue; }
      // Klasör ayırt etmiyorsa aynı adlıların en büyüğünü al (DirectX DLL'leri ve dil kopyaları)
      const best = tail(c[0].name, l.path); c.sort((a, b) => (tail(b.name, l.path) === best) - (tail(a.name, l.path) === best) || b.size - a.size);
      const v = await Disk.sectors(cd, game.cd || { stride: 2048, skip: 0 }, c[0].lba, c[0].size); l.n.contents = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); l.n.usedBytes = v.byteLength; info.fixed = (info.fixed || 0) + 1;
      if ($('wp')) $('wp').textContent = 'Eksik dosyalar CD\'den onarılıyor: ' + info.fixed + ' / ' + lost.length;
    }
  }
  // Onarılamayan dosyayı boş bırakmak yerine kaldır: Windows'a ait olanların yerine paketteki özgün hâli gelir
  for (const l of left) if (l.size || /\.reg$/i.test(l.path)) dropFile(l.path);
  info.lost = left.filter(l => l.size).length; info.empty = left.filter(l => !l.size).length; info.lostNames = left.slice(0, 12).map(l => l.path.split('/drive_c/').pop());
}
const Disket = window.Disket = {
  params: '', blobs: {}, layout: {}, lazy: null, mounted: new Set(),
  mount(name) {
    const blob = this.blobs[name];
    if (!blob) return false;
    if (this.mounted.has(name)) return true;
    this.mounted.add(name);
    if (!this.lazy) { FS.createDataFile('/', name, this.full[name], true, true); const nd = FS.lookupPath('/' + name).node; nd.contents = this.full[name]; delete this.full[name]; return true; }
    const node = FS.createFile('/', name, null, true, false), cd = this.layout[name], raw = cd && cd.stride !== 2048, size = raw ? Math.floor(blob.size / cd.stride) * 2048 : blob.size;
    node.contents = new Uint8Array(0); Object.defineProperty(node, 'usedBytes', { get: () => size, set() {} });
    const get = reader(blob, cd, size);
    node.stream_ops = { ...node.stream_ops,
      read: (st, buf, off, len, pos) => copyOut(get, size, buf, off, len, pos),
      write() { throw new FS.ErrnoError(63); },
      mmap() { throw new FS.ErrnoError(43); }
    };
    return true;
  },
  hookStorage(IDBFS) {
    const txt = e => e.message || e.name && e.name + ' ' + (e.errno || '') || String(e);
    const D = Drive, sync = IDBFS.syncfs, load = IDBFS.loadLocalEntry, put = IDBFS.storeLocalEntry, local = IDBFS.getLocalSet, remote = IDBFS.getRemoteSet, push = IDBFS.storeRemoteEntry;
    // known: veritabanında gerçekten ne olduğu. Yol -> { timestamp, sig, key }
    // Karşılaştırma tarihe değil imzaya bakar: kurulum programları dosyayı yeniden yazıp eski tarihini geri koyar.
    const known = new Map(); let skip = new Set(), sent = {}, active = null;
    const sig = n => {
      if (!FS.isFile(n.mode)) return 'd';
      if (n.away && n.ref) return n.ref.key + ':' + n.ref.off;
      let h = 2166136261; const c = n.contents, e = n.usedBytes; for (let i = 0; i < e; i++) h = Math.imul(h ^ c[i], 16777619); return e + '#' + (h >>> 0);
    };
    const keysOf = set => { const k = new Set(); for (const e of Object.values(set || {})) if (e.key) k.add(e.key); return k; };
    IDBFS.getLocalSet = (m, cb) => local(m, (e, s) => {
      if (e || active !== m) return cb(e, s);
      sent = {}; const k = known.get(m.mountpoint);
      for (const p of Object.keys(s.entries)) {
        if (skip.has(p)) { delete s.entries[p]; continue; }
        const n = FS.lookupPath(p).node, g = sig(n); sent[p] = { timestamp: s.entries[p].timestamp, sig: g, key: n.away && n.ref ? n.ref.key : null };
        if (k && k[p] && k[p].sig !== g) k[p].stale = true;
      }
      cb(null, s);
    });
    IDBFS.getRemoteSet = (m, cb) => {
      const k = known.get(m.mountpoint);
      if (!k || active !== m) return remote(m, (e, s) => { if (s && active === m) for (const p of skip) delete s.entries[p]; cb(e, s); });
      IDBFS.getDB(m.mountpoint, (e, db) => {
        if (e) return cb(e);
        const entries = {}; for (const [p, v] of Object.entries(k)) if (!v.stale && !skip.has(p)) entries[p] = { timestamp: v.timestamp };
        // İçeriği değişmiş ya da silinmiş satırlar: yerelde varsa yeniden yazılır, yoksa silinir
        for (const [p, v] of Object.entries(k)) if (v.stale && !skip.has(p) && !sent[p]) entries[p] = { timestamp: v.timestamp };
        cb(null, { type: 'remote', db, entries });
      });
    };
    IDBFS.loadLocalEntry = (path, cb) => {
      let n; try { n = FS.lookupPath(path, { follow: false }).node; } catch (e) { delete sent[path]; return cb(null, null); } // kayıt sırasında silinmiş geçici dosya
      if (sent[path]) sent[path] = { timestamp: new Date(n.mtime), sig: FS.isLink(n.mode) ? 'd' : sig(n), key: n.away && n.ref ? n.ref.key : null };
      return n.ref && n.away ? cb(null, { timestamp: new Date(n.mtime), mode: n.mode, ref: n.ref }) : load(path, cb);
    };
    IDBFS.storeRemoteEntry = (st, path, e, cb) => e ? push(st, path, e, cb) : IDBFS.removeRemoteEntry(st, path, cb);
    const waiting = []; let rows = [];
    IDBFS.storeLocalEntry = (path, e, cb) => { rows.push(path); if (!e.ref) return put(path, e, cb); put(path, { ...e, contents: new Uint8Array(0) }, err => { if (!err) waiting.push([FS.lookupPath(path).node, e, path]); cb(err); }); };
    const one = (m, populate) => new Promise((ok, no) => sync(m, populate, e => e ? no(e) : ok()));
    IDBFS.syncfs = (m, populate, cb) => (async () => {
      if (!populate) return D.save(m, false);
      D.mounts.set(m.mountpoint, m); rows = []; await one(m, true); const inDb = rows; const packs = new Map(), lost = [];
      for (const [n, e, path] of waiting.splice(0)) {
        let f = packs.get(e.ref.key); if (f === undefined) { f = await Store.file(e.ref.key).catch(() => null); packs.set(e.ref.key, f || 0); }
        if (!f || f.size < e.ref.off + e.ref.size) { lost.push({ n, path, size: e.ref.size }); n.usedBytes = 0; continue; }
        D.evict(n, f, e.ref); n.mtime = +new Date(e.timestamp);
      }
      // Önceki sürümün boş bıraktığı dosyalar da kayıp sayılır
      if (m.mountpoint.startsWith('/root/')) D.walk(m.mountpoint, (n, p) => { if (!n.usedBytes && !n.away && (/\/\.wine\/[^/]+\.reg$/i.test(p) || (/\/drive_c\//.test(p) && !/\/drive_c\/(windows|users|ProgramData)\//i.test(p))) && !lost.some(x => x.n === n)) lost.push({ n, path: p, size: 0 }); });
      if (lost.length) await repair(lost);
      if (m.mountpoint.startsWith('/root/')) checkRegistry(lost);
      const k = {}; D.walk(m.mountpoint, (n, p) => { if (!lost.some(x => x.n === n) && (n.away || n.usedBytes < D.BIG)) k[p] = { timestamp: new Date(n.mtime), sig: sig(n), key: n.ref ? n.ref.key : null }; });
      for (const p of inDb) if (!k[p]) { let dir = false; try { dir = FS.isDir(FS.stat(p).mode); } catch {} k[p] = dir ? { timestamp: FS.stat(p).mtime, sig: 'd' } : { timestamp: new Date(0), sig: '', stale: true }; }
      if (Disket.bat && m.mountpoint.startsWith('/root/')) { const c = m.mountpoint + '/home/username/.wine/drive_c'; FS.mkdirTree(c); FS.writeFile(c + '/disket.bat', Disket.bat); if (game.gfx === 'cnc' && game.fps) FS.writeFile(c + '/disket-dd.ini', ddrawIni(+game.fps)); }
      known.set(m.mountpoint, k); D.saved.set(m.mountpoint, keysOf(k)); // onarılanlar listede yok, ilk kayıtta yazılır
    })().then(() => cb(null), e => { info.fatal ||= 'Kayıt: ' + txt(e); cb(e); });
    // Kayıtlar sıraya girer; aynı anda iki kayıt çalışmaz
    let chain = Promise.resolve();
    D.save = (m, all) => chain = chain.catch(() => {}).then(async () => {
      await D.store(m.mountpoint, all);
      skip = new Set(); if (!all) D.walk(m.mountpoint, (n, p) => { if (!n.away && n.usedBytes >= D.BIG) skip.add(p); });
      const old = known.get(m.mountpoint), refs = new Set(D.saved.get(m.mountpoint)); D.walk(m.mountpoint, n => n.ref && refs.add(n.ref.key)); D.saved.set(m.mountpoint, refs);
      active = m;
      try { await one(m, false); }
      catch (e) { known.delete(m.mountpoint); throw e; } // hangi satırların yazıldığı belirsiz: eski ve yeni paketler korunur
      finally { active = null; }
      const full = !!old, now = { ...sent }; for (const p of skip) if (old && old[p]) now[p] = { ...old[p], stale: false };
      known.set(m.mountpoint, now); info.savedAt = Date.now();
      // Liste veritabanından okunduysa atlanan dosyaların eski paketi bilinmiyor; o turda paket silme
      if (full || !skip.size) D.saved.set(m.mountpoint, keysOf(now));
      skip = new Set(); await D.tidy();
    });
    // Her dosyada değil, yazma durulunca (en geç 5 saniyede bir) kaydet
    IDBFS.queuePersist = m => {
      D.changed = Date.now(); m.first ||= Date.now(); clearTimeout(m.timer);
      m.timer = setTimeout(() => { m.first = 0; D.save(m, false).catch(e => { info.fatal ||= 'Kayıt: ' + txt(e); }); }, Math.max(0, Math.min(2000, m.first + 5000 - Date.now())));
    };
  },
  async flush() { try { MainLoop.pause(); } catch {} for (const m of Drive.mounts.values()) { clearTimeout(m.timer); await Drive.save(m, true); } },
  async prepare() {
    this.lazy = true; let total = 0;
    for (const [k, b] of Object.entries(this.blobs)) {
      total += b.size;
      try { readSync(b, 0, Math.min(b.size, 4096)); readSync(b, Math.max(0, b.size - 4096), b.size); }
      catch (e) { this.lazy = false; info.lazyErr = k + ': ' + String(e.message || e).slice(0, 80); }
    }
    if (this.lazy) return;
    if (total > 300 * 1048576) throw new Error('Kayıtlı dosya parça parça okunamıyor (' + info.lazyErr + '). Raporu kopyalayıp gönder.');
    this.full = {};
    for (const k in this.blobs) { const u = new Uint8Array(await this.blobs[k].arrayBuffer()), cd = this.layout[k]; this.full[k] = cd && cd.stride !== 2048 ? Disk.cook(u, cd) : u; }
  }
};

/* ---------- Tuşlar ---------- */
const SC = { Escape: 41, Enter: 40, Space: 44, Tab: 43, Backspace: 42, ControlLeft: 224, ShiftLeft: 225, AltLeft: 226, ArrowRight: 79, ArrowLeft: 80, ArrowDown: 81, ArrowUp: 82, Insert: 73, Home: 74, PageUp: 75, Delete: 76, End: 77, PageDown: 78, Minus: 45, Equal: 46, BracketLeft: 47, BracketRight: 48, Backslash: 49, Semicolon: 51, Quote: 52, Backquote: 53, Comma: 54, Period: 55, Slash: 56, Digit0: 39 };
const KC = { Escape: 27, Enter: 13, Space: 32, Tab: 9, Backspace: 8, ControlLeft: 17, ShiftLeft: 16, AltLeft: 18, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46, Insert: 45, Home: 36, End: 35, PageUp: 33, PageDown: 34 };
for (let i = 0; i < 26; i++) { const c = String.fromCharCode(65 + i); SC['Key' + c] = 4 + i; KC['Key' + c] = 97 + i; }
for (let i = 1; i < 10; i++) SC['Digit' + i] = 29 + i;
for (let i = 1; i < 13; i++) { SC['F' + i] = 57 + i; KC['F' + i] = 111 + i; }
const NAMES = { Escape: 'Esc', Enter: 'Enter', Space: 'Boşluk', Tab: 'Tab', ControlLeft: 'Ctrl', ShiftLeft: 'Shift', AltLeft: 'Alt', ArrowUp: '▲', ArrowDown: '▼', ArrowLeft: '◀', ArrowRight: '▶', Delete: 'Del', PageUp: 'PgUp', PageDown: 'PgDn' };
const label = c => NAMES[c] || c.replace(/^Key|^Digit/, '');
const key = (c, down) => window._boxedwineEmscriptenKey && SC[c] && _boxedwineEmscriptenKey(SC[c], KC[c] || 0, down ? 1 : 0);
const tap = (c, shift) => { if (shift) key('ShiftLeft', 1); key(c, 1); setTimeout(() => { key(c, 0); if (shift) key('ShiftLeft', 0); }, 60); };
// Motor her sesli açılışta yeni bir AudioContext ister; iOS bunları dokunuşsuz başlatmaz. Hepsi tek, kilidi açık bağlamı paylaşır.
const RealAudio = window.AudioContext || window.webkitAudioContext; let audio = null;
if (RealAudio) window.AudioContext = function () { if (!audio) { audio = new RealAudio(); audio.close = () => Promise.resolve(); } return audio; };
const wake = () => { if (!RealAudio) return; const a = new AudioContext(); if (a.state !== 'running') a.resume().catch(() => {}); };
addEventListener('touchend', wake, true); addEventListener('pointerup', wake, true);

function hold(b, down, up) {
  let on = false;
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} on = true; b.classList.add('on'); down(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (!on) return; on = false; b.classList.remove('on'); up(); });
}
function keyButton(c, text) { const b = document.createElement('button'); b.textContent = text || label(c); b.setAttribute('aria-label', label(c)); hold(b, () => key(c, 1), () => key(c, 0)); return b; }

// Ekran klavyesi: ABD düzenine çevirir, Türkçe harfleri en yakın karşılığıyla yollar
const TR = { ı: 'i', İ: 'I', ş: 's', Ş: 'S', ğ: 'g', Ğ: 'G', ü: 'u', Ü: 'U', ö: 'o', Ö: 'O', ç: 'c', Ç: 'C', '’': "'", '‘': "'", '“': '"', '”': '"' };
const PLAIN = { ' ': 'Space', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', '`': 'Backquote', ',': 'Comma', '.': 'Period', '/': 'Slash' };
const SHIFT = { '_': 'Minus', '+': 'Equal', '{': 'BracketLeft', '}': 'BracketRight', '|': 'Backslash', ':': 'Semicolon', '"': 'Quote', '~': 'Backquote', '<': 'Comma', '>': 'Period', '?': 'Slash' };
')!@#$%^&*('.split('').forEach((c, i) => SHIFT[c] = 'Digit' + i);
let queue = Promise.resolve();
const send = (c, s) => queue = queue.then(() => { tap(c, s); return new Promise(r => setTimeout(r, 90)); });
function type(ch) {
  ch = TR[ch] || ch;
  if (/[a-z]/.test(ch)) send('Key' + ch.toUpperCase()); else if (/[A-Z]/.test(ch)) send('Key' + ch, true);
  else if (/\d/.test(ch)) send('Digit' + ch); else if (PLAIN[ch]) send(PLAIN[ch]); else if (SHIFT[ch]) send(SHIFT[ch], true);
}
const kb = $('kb');
kb.addEventListener('input', () => { const v = kb.value; if (v.length < 2) send('Backspace'); else for (const c of v.slice(2)) type(c); kb.value = '  '; });
kb.addEventListener('keydown', e => { if (e.key === 'Enter') { send('Enter'); e.preventDefault(); } });
$('bKb').onclick = () => document.activeElement === kb ? kb.blur() : kb.focus({ preventScroll: true });
$('bKb').addEventListener('pointerdown', e => e.preventDefault());
kb.onfocus = () => $('bKb').classList.add('on'); kb.onblur = () => $('bKb').classList.remove('on');

/* ---------- Dokunmatik fare ---------- */
const canvas = $('canvas'), touch = $('touch'), cur = { x: 320, y: 240 };
let mode = 'tap';
const rect = () => canvas.getBoundingClientRect();
const active = () => { const g = $('boxedwine-webgl-canvas-0'); return canvas.width ? canvas : g; };
function moveTo(x, y) {
  const a = active(); cur.x = Math.max(0, Math.min(a.width - 1, x)); cur.y = Math.max(0, Math.min(a.height - 1, y));
  window._boxedwineEmscriptenMouseMove && _boxedwineEmscriptenMouseMove(Math.round(cur.x), Math.round(cur.y), 0); drawCur();
}
const press = (b, d) => window._boxedwineEmscriptenMouseButton && _boxedwineEmscriptenMouseButton(d ? 1 : 0, b, Math.round(cur.x), Math.round(cur.y), 0);
const click = b => { press(b, 1); setTimeout(() => press(b, 0), 70); };
function drawCur() { const c = $('cur'), r = rect(), a = active(); c.style.display = mode === 'pad' ? 'block' : 'none'; c.style.left = r.left + cur.x * r.width / a.width + 'px'; c.style.top = r.top + cur.y * r.height / a.height + 'px'; }
const toGame = e => { const r = rect(), a = active(); return [(e.clientX - r.left) * a.width / r.width, (e.clientY - r.top) * a.height / r.height]; };
const ptr = new Map(); let g = null, lastTap = 0;
touch.addEventListener('pointerdown', e => {
  e.preventDefault(); if (document.activeElement !== kb) canvas.focus({ preventScroll: true });
  try { touch.setPointerCapture(e.pointerId); } catch {}
  ptr.set(e.pointerId, e);
  if (ptr.size === 2 && g && !g.down) { clearTimeout(g.timer); g.two = true; return; }
  if (ptr.size > 1) return;
  g = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: Date.now(), down: false, moved: false };
  const drag = () => { if (g && !g.two && !g.down) { g.down = true; press(0, 1); } };
  if (mode === 'tap') { moveTo(...toGame(e)); g.timer = setTimeout(drag, 180); }
  else if (Date.now() - lastTap < 300) drag(); // iki kez dokun ve tut: sürükle
});
touch.addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id || g.two) return;
  if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return;
  g.moved = true;
  if (mode === 'tap') { if (!g.down) { clearTimeout(g.timer); g.down = true; press(0, 1); } moveTo(...toGame(e)); }
  else { const r = rect(), a = active(), dx = e.clientX - g.x, dy = e.clientY - g.y, k = (1 + Math.min(1.6, Math.hypot(dx, dy) / 9)) * a.width / r.width; moveTo(cur.x + dx * k, cur.y + dy * k); }
  g.x = e.clientX; g.y = e.clientY;
});
function end(e) {
  ptr.delete(e.pointerId); if (!g) return;
  if (g.two) { if (!ptr.size) { click(1); g = null; } return; }
  if (e.pointerId !== g.id) return;
  clearTimeout(g.timer);
  if (g.down) press(0, 0); else if (!g.moved && e.type === 'pointerup') { click(0); lastTap = Date.now(); }
  g = null;
}
touch.addEventListener('pointerup', end); touch.addEventListener('pointercancel', end);
for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'dblclick']) touch.addEventListener(t, e => e.preventDefault(), { passive: false });
$('bMode').onclick = () => { mode = mode === 'tap' ? 'pad' : 'tap'; $('bMode').textContent = mode === 'tap' ? 'Dokun' : 'İmleç'; drawCur(); layout(); };

/* ---------- Yerleşim ---------- */
let game;
function layout() {
  const w = innerWidth, h = innerHeight, land = w > h, s = $('stage').style;
  // Yatayda düğmeler hep oyunun yanında durur, köşelerdeki menülerin üstüne binmez
  if (land) {
    Object.assign(s, { left: 'calc(150px + env(safe-area-inset-left))', right: 'calc(150px + env(safe-area-inset-right))', top: '0', bottom: '0', height: 'auto' });
  } else Object.assign(s, { left: '0', right: '0', top: 'calc(56px + env(safe-area-inset-top))', bottom: 'auto', height: w * 3 / 4 + 'px' });
  requestAnimationFrame(drawCur);
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 300));
function buildPads() {
  const L = $('left'), R = $('right'); L.textContent = R.textContent = '';
  if (game.controls === 'keys') {
    const d = document.createElement('div'); d.className = 'dpad';
    [null, 'ArrowUp', null, 'ArrowLeft', null, 'ArrowRight', null, 'ArrowDown', null].forEach(c => d.append(c ? keyButton(c) : document.createElement('span')));
    L.append(d);
  }
  const a = document.createElement('div'); a.id = 'acts';
  const mb = (t, n) => { const b = document.createElement('button'); b.textContent = t; hold(b, () => press(n, 1), () => press(n, 0)); return b; };
  if (game.controls === 'keys') ['ControlLeft', 'Space', 'AltLeft', 'Enter', 'ShiftLeft', 'Escape'].forEach(c => a.append(keyButton(c)));
  else a.append(mb('Sol', 0), mb('Sağ', 1), keyButton('Escape'), keyButton('Enter'));
  R.append(a);
  $('more').append(...['Escape', 'Enter', 'Tab', 'Space', 'ControlLeft', 'ShiftLeft', 'AltLeft', 'Delete', 'PageUp', 'PageDown', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), 'KeyY', 'KeyN'].map(c => keyButton(c)));
}

/* ---------- Menü ve rapor ---------- */
function report() {
  const m = window.Module, heap = m && m.HEAPU8 || (typeof HEAPU8 !== 'undefined' && HEAPU8);
  let c = null; try { c = Drive.mounts.size ? Drive.usage() : null; } catch {}
  return { oyun: game && game.name, program: game && game.exe, motor: game && (game.engine === 'int' ? 'yorumlayıcı' : 'JIT'), acilis_sn: info.shownAt || 'pencere henüz açılmadı', sure_sn: secs(), uyanik: info.awake, uzun_bekleme_sn: Rest.waits.length ? Rest.waits.join(', ') : '-', islemci_yuku: Rest.from ? '%' + Math.round(100 * Rest.busy / (performance.now() - Rest.from)) : '-', oyun_kodu: Rest.seen ? '%' + Math.round(100 * Rest.own / Rest.seen) + (Rest.blind ? ' (okunamayan ' + Rest.blind + ')' : '') : '-', dinlenme_sn: 'hafif ' + Rest.secs(1) + ', derin ' + Rest.secs(2), hareketli_sn: Object.entries(Rest.why).map(([k, v]) => k + ' ' + v).join(', '), ekran_yenileme: game && game.gfx === 'cnc' ? (game.fps ? 'az (' + game.fps + ')' : 'akıcı') : '-', pil: game && ({ tam: 'tam güç', az: 'en az pil' }[game.pil] || 'tasarruflu'), arka_plan: info.hidden + ' kez' + (document.hidden ? ' (şu an arka planda)' : ''), eksik_dosya: (info.lost || 0) + (info.empty ? ' (+' + info.empty + ' boş)' : ''), onarilan: info.fixed || 0, kayit_defteri: info.regLost ? 'sıfırlandı' : 'tamam', eksik_adlar: (info.lostNames || []).join(', ') || '-', wasm_bellek_mb: heap ? Math.round(heap.length / 1048576) : 0, bellek_dolu_mb: game && game.engine !== 'int' ? Math.round(Jit.used() / 1048576) : '-', bellek_buyume: Jit.grew.length ? Jit.grew.length + ' kez (' + Jit.grew.join(', ') + '. sn)' : 'yok', jit_blok: game && game.engine !== 'int' ? Jit.n + ' / sınır ' + Jit.cap + (Jit.held ? ' (derleme durdu)' : '') + ', ' + Math.round(Jit.bytes / 1048576) + ' MB, ' + Math.round(Jit.ms / 1000) + ' sn derleme' : 0, mips_ort: info.mips || 0, mips_en_yuksek: info.mipsMax || 0, depo: info.depo || '-', c_surucusu: c ? c.n + ' dosya, ' + c.mb + ' MB (bellekte ' + c.ram + ' MB), son yazma ' + Math.round((Date.now() - Drive.changed) / 1000) + ' sn önce, son kayıt ' + (info.savedAt ? Math.round((Date.now() - info.savedAt) / 1000) + ' sn önce' : 'yok') : '-', dosya_okuma: Disket.lazy ? 'parça parça (' + (info.reads || 0) + ' okuma, ' + Math.round((info.readMs || 0) / 1000) + ' sn; önbellekten %' + Math.round(100 * (info.hits || 0) / Math.max(1, (info.hits || 0) + (info.reads || 0))) + ')' : 'tamamı bellekte ' + (info.lazyErr || ''), ses: audio ? audio.state : 'başlamadı', ekran: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio, cd_duzeni: game && game.cd ? game.cd.stride + '/' + game.cd.skip : '-', tarayici: navigator.userAgent, hata: info.fatal || 'yok', cokme: info.crash || 'yok', ayar: game ? [game.bpp || 32, game.gfx || 'webgl', game.win, game.res, ...(game.fps ? [game.fps + ' kare'] : [])].join(' / ') : '-' };
}
const reportText = () => Object.entries(report()).map(([k, v]) => k + ': ' + v).join('\n') + '\n\nSon günlük:\n' + logs.filter(l => !/\[MIPS\]/.test(l)).slice(info.crash ? -70 : -30).join('\n') + (info.code ? '\n\nKod: ' + info.code : '') + (trail.length ? '\n\nİz:\n' + trail.join('\n') : '');
$('bMenu').onclick = () => { $('panel').classList.add('open'); $('rep').textContent = reportText(); };
$('pClose').onclick = () => $('panel').classList.remove('open');
$('bCopy').onclick = async () => { const t = reportText(); $('rep').textContent = t; try { await navigator.clipboard.writeText(t); $('bCopy').textContent = 'Kopyalandı'; } catch { const r = document.createRange(); r.selectNodeContents($('rep')); getSelection().removeAllRanges(); getSelection().addRange(r); $('bCopy').textContent = 'Metin seçildi, elle kopyala'; } };
setInterval(() => tell('beat', { report: { ...report(), onceki_bellek: ls('disket-bellek') || '-', son_gunluk: logs.filter(l => !/\[MIPS\]|JIT batching/.test(l)).slice(-6).join(' | ') } }), 1500);

$('bScan').onclick = () => {
  const base = '/root/key/' + id + '/home/username/.wine/drive_c', out = [];
  const walk = (p, d) => { let l; try { l = FS.readdir(p); } catch { return; } for (const n of l) { if (n[0] === '.' || (d === 0 && /^(windows|webgl)$/i.test(n))) continue; const q = p + '/' + n; let s; try { s = FS.stat(q); } catch { continue; } if (FS.isDir(s.mode)) { if (d < 8) walk(q, d + 1); } else if (/\.exe$/i.test(n)) out.push({ name: q.slice(base.length + 1), size: s.size }); } };
  walk(base, 0);
  const box = $('prog'); box.textContent = '';
  if (!out.length) { box.textContent = 'C: sürücüsünde yeni bir program yok. Önce kurulumu bitir.'; return; }
  for (const f of Disk.programs(out, 'zip')) { const b = document.createElement('button'); b.textContent = f.name.replace(/\//g, '\\'); b.onclick = async () => { game.exe = 'c:/' + f.name; await Store.saveGame(game); for (const x of box.children) x.classList.toggle('on', x === b); tell('changed'); b.textContent = f.name.replace(/\//g, '\\') + ' — bir sonraki açılışta bu çalışacak'; }; box.append(b); }
};
$('bExit').onclick = () => {
  $('bExit').textContent = 'Kaydediliyor'; let done = false;
  const go = () => { if (!done) { done = true; tell('exit', { report: report(), cover: cover.img, mine: cover.mine }); if (parent === window) location.href = 'index.html'; } };
  Disket.flush().then(go, go); setTimeout(go, 60000);
};

// Program pencere açmadan durduysa sonsuza kadar bekletme
let idle = 0;
setInterval(() => { idle = !info.shownAt && secs() > 45 && Date.now() - (info.moved || t0Wall) > 45000 ? idle + 1 : 0; if (idle === 3) fail('Program pencere açmadan durdu.' + (info.lost || info.regLost ? ' Kurulum eksik kalmış.' : '') + ' Kapat, Ayarlar\'dan başka bir program seç ya da C: sürücüsünü sıfırlayıp yeniden kur. Menü\'deki rapor nedenini gösterir.'); }, 1000);

/* ---------- Dinlenme ---------- */
// Eski oyunlar boştayken bile mesaj bekleyerek döner ve bir çekirdeği hep dolu tutar; pil böyle biter. Motorun her diliminden sonra sıradaki
// iş parçacığının çalıştığı adrese bakılır: oyunun kendi kodundaysa (Wine kitaplıkları 0x10000000'dan sonra yüklenir) oyun hesap yapıyordur ve
// hiç bekletilmez, Windows kodundaysa boştadır ve dilimlerin arasına bekleme konur. Adresler motor dosyalarına özgüdür (tools/jit_adres.py).
const Rest = {
  level: 0, last: performance.now(), tap: -1e9, answered: true, since: performance.now(), total: [0, 0, 0], busy: 0, from: 0, work: 1, seen: 0, own: 0, blind: 0, rate: 0, waits: [], hard: 0, soft: 0, io: 0,
  why: { dokunma: 0, ekran: 0, disk: 0 }, hit: {},
  get on() { return this.level === 2; },
  poke(w) { this.last = performance.now(); this.hit[w] = 1; },
  set(v) { const n = performance.now(); this.total[this.level] += n - this.since; this.since = n; if (v === this.level) return; this.level = v; $('dinlen').hidden = v < 2 || this.answered; },
  touch(down) { if (down) { this.tap = performance.now(); this.answered = false; } this.poke('dokunma'); this.set(0); },
  // n: son 250 ms'deki çizim sayısı; sık çizen oyun (gün geçişi, animasyon) boşta sayılmaz
  paint(n) { this.rate += (Math.min(n, 8) * 4 - this.rate) * .3; },
  screen() { this.answered = true; this.poke('ekran'); },
  sample() {
    if (!info.shownAt || typeof HEAPU32 === 'undefined') return;
    const h = HEAPU32, top = h.length * 4 - 1024, ok = p => p > 65536 && p < top && !(p & 3), node = h[(game.engine === 'int' ? 494612 : 651284) >> 2], th = ok(node) ? h[node >> 2] : 0, cpu = ok(th) ? h[(th + 32) >> 2] : 0;
    if (node && !ok(cpu)) { this.blind++; return; }
    const ip = node ? h[(cpu + 112) >> 2] : 0, // liste boşsa bütün iş parçacıkları uyuyordur
      own = ip >= 0x10000 && ip < 0x10000000 ? 1 : 0;
    this.seen++; this.own += own; this.work += (own - this.work) * (this.level === 2 ? .2 : .04);
    if (this.level && this.work > .3) this.set(0);
  },
  check() {
    const n = performance.now(), idle = this.seen > 50 && this.work < .15, calm = n - this.last, io = (info.hits || 0) + (info.reads || 0), lively = this.rate > 2.5 || io - this.io > 3, calc = this.seen > 50 && (!idle || lively);
    this.io = io; // dosya okuyan oyun da çalışıyordur
    // Oyunun aralıksız çalıştığı süreler (gün geçişi, yükleme); motorları karşılaştırmak için son on tanesi rapora girer
    if (calc) { this.hard ||= n; this.soft = 0; } else if (this.hard) { this.soft ||= n; if (n - this.soft > 1000) { const d = Math.round((this.soft - this.hard) / 1000); if (d >= 3) this.waits = [...this.waits, d].slice(-10); this.hard = 0; } }
    // adres okunamazsa work 1'de kalır ve hiç dinlenilmez
    this.set(!idle || n - this.tap < 1500 || (!this.answered && n - this.tap < 15000) || lively ? 0 : calm > 1500 ? 2 : 1);
  },
  // Dilimler arası bekleme (ms). "En az pil" dokunuştan 3 sn sonra oyun çalışırken de yarı hıza iner
  pause() { return this.level ? [0, 12, 45][this.level] : game && game.pil === 'az' && info.shownAt && performance.now() - this.tap > 3000 ? 12 : 0; },
  secs(i) { return Math.round((this.total[i] + (this.level === i ? performance.now() - this.since : 0)) / 1000); }
};
{
  const wait = window.setTimeout.bind(window), q = [], tag = 'disket-dilim', run = f => { const t = performance.now(); try { f(); } finally { if (info.shownAt) { Rest.from ||= t; Rest.busy += performance.now() - t; Rest.sample(); } } };
  addEventListener('message', e => { if (e.data !== tag || e.source !== window) return; e.stopImmediatePropagation(); const f = q.shift(); f && run(f); }, true);
  window.setImmediate = f => { const p = Rest.pause(); if (p) wait(() => run(f), p); else { q.push(f); window.postMessage(tag, '*'); } };
  window.setTimeout = (f, ms, ...a) => typeof f === 'function' && !(ms >= 30) ? wait(() => run(() => f(...a)), Rest.on ? 30 : ms) : wait(f, ms, ...a);
  const read = readSync; readSync = (...a) => { Rest.poke('disk'); const t = performance.now(); try { return read(...a); } finally { info.readMs = (info.readMs || 0) + performance.now() - t; } };
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) addEventListener(t, () => Rest.touch(t === 'pointerdown' || t === 'keydown'), true);
  // Ekran değişimini çizim komutlarından anlar; ekranı okumak WebGL ve 2B çizimi belirgin yavaşlatıyor
  let draws = 0, seen = 0;
  for (const [G, l] of [[window.WebGL2RenderingContext, ['drawArrays', 'drawElements', 'blitFramebuffer']], [window.WebGLRenderingContext, ['drawArrays', 'drawElements']]]) if (G) for (const f of l) { const real = G.prototype[f]; if (real) G.prototype[f] = function (...a) { draws++; return real.apply(this, a); }; }
  // Motor değişmeyen ekranı da saniyede 50-60 kez baştan basar. Aynı kare atlanır; ekran silinmiş olabilir diye 2 saniyede bir yine basılır
  const put = CanvasRenderingContext2D.prototype.putImageData; let old = null, at = 0, on = null;
  CanvasRenderingContext2D.prototype.putImageData = function (im, ...a) {
    if (!this.canvas.isConnected || im.width * im.height < 65536) return put.call(this, im, ...a);
    if (on !== this.canvas) { on = this.canvas; old = null; }
    const d = new Int32Array(im.data.buffer, im.data.byteOffset, im.data.byteLength >> 2), n = d.length, now = performance.now(); let same = !!old && old.length === n;
    if (same) for (let i = 0; i < n; i++) if (d[i] !== old[i]) { same = false; break; }
    if (same && now - at < 2000) return; if (!same) { draws++; if (!old || old.length !== n) old = new Int32Array(n); old.set(d); }
    at = now; return put.call(this, im, ...a);
  };
  setInterval(() => {
    if (!info.shownAt || document.hidden || !game || game.pil === 'tam') return Rest.set(0);
    Rest.paint(draws - seen); if (draws !== seen) { seen = draws; Rest.screen(); }
    Rest.check();
  }, 250);
  setInterval(() => { for (const k in Rest.hit) Rest.why[k]++; Rest.hit = {}; }, 1000); // rapor için: her saniye neyin hareket ettirdiği
}
// Uyumlu DirectDraw ekranı saniyede 60 kez yeniden çizer; menajerlik oyunlarında bu süre hesaba kalsın
const ddrawIni = fps => ['[ddraw]', 'maxfps=' + fps, 'fullscreen=false', 'windowed=false', 'maintas=false', 'adjmouse=true', 'renderer=auto', 'nonexclusive=true', 'singlecpu=true', 'maxgameticks=0', 'savesettings=0', ''].join('\r\n');

/* ---------- Hızlı motorun belleği ---------- */
// Motor, Windows daha açılırken 30 binden fazla kod parçası derliyor; bunların çoğu bir daha çalışmıyor ama telefonun belleğini dolduruyor.
// Boxedwine'ın kendi "derlemeyi durdur" bayrağı (g_wasmJitCompilationPaused) kullanılır: pencere açılana kadar ve sınıra gelince derleme durur,
// derlenmemiş kod yorumlanarak çalışmaya devam eder. Adres engine/jit/boxedwine.wasm dosyasına özgüdür; tools/jit_adres.py denetler.
const Jit = {
  flag: 624532, top: 543816, n: 0, base: -1, tick: 0, held: false, cap: 12000, size: 0, grew: [], open: 512, bytes: 0, room: 40, ms: 0,
  used() { return typeof HEAPU32 === 'undefined' || !HEAPU32 ? 0 : HEAPU32[this.top >> 2]; },
  count() { const m = window.Module, g = m && m.wasmJitRuntimeGroupBySlot, s = m && m.wasmJitStats; return (g ? g.size : 0) + (s ? s.freshCompiled : 0); },
  step() {
    if (typeof HEAPU8 !== 'undefined' && HEAPU8 && HEAPU8.length !== this.size) { if (this.size) this.grew.push(secs()); this.size = HEAPU8.length; }
    if (!game || game.engine === 'int' || typeof HEAPU8 === 'undefined' || !HEAPU8 || HEAPU8[this.flag] > 1) return;
    this.cap = game.jit || 12000; this.tick++; this.n = this.count(); let hold = false;
    if (!info.shownAt && secs() < 90) hold = true;
    else { if (this.base < 0) this.base = this.n; const used = this.n - this.base; hold = used >= this.cap || this.bytes > this.room * 1048576 || (used >= this.cap * .5 && this.tick % 10 >= 3) || this.used() > this.size - 67108864; } // son kısım yalnızca sık çalışan koda kalsın
    this.held = hold; HEAPU8[this.flag] = hold ? 1 : 0;
  }
};
setInterval(() => Jit.step(), 50);
// Çok dallı kodda her parça onlarca KB tutuyor: derlemek yorumlamaktan yavaş kalıyor ve belleği GB'larca dolduruyor. Bu yüzden asıl sınır bayt bütçesi
for (const k of ['Module', 'Instance']) WebAssembly[k] = new Proxy(WebAssembly[k], { construct(T, a) { const t = performance.now(); try { return new T(...a); } finally { Jit.ms += performance.now() - t; if (k === 'Module') Jit.bytes += a[0].byteLength || 0; } } });
// Motorun belleği 512 MB ile başlar ve dolunca büyür. iPhone'da her büyüme bütün belleği yeni bir yere kopyalar, yani bir anlığına iki kat bellek ister
// ve iOS sayfayı o anda kapatır. Hızlı motor bu sınırı aştığı için bellek baştan geniş açılır; dokunulmayan kısım telefonda yer tutmaz.
function widen(buf, pages) {
  const b = new Uint8Array(buf), leb = i => { let r = 0, s = 0, x; do { x = b[i++]; r |= (x & 127) << s; s += 7; } while (x > 127); return [r >>> 0, i]; }, enc = n => { const o = []; do { o.push(n & 127 | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return o; };
  for (let i = 8; i < b.length;) {
    const id = b[i], [len, at] = leb(i + 1);
    if (id === 5) { if (b[at] !== 1 || b[at + 1] !== 1) return null; const [first, j] = leb(at + 2), [max, k] = leb(j); if (k !== at + len || first >= pages || max < pages) return null;
      const body = [1, 1, ...enc(pages), ...enc(max)], head = [5, ...enc(body.length), ...body], out = new Uint8Array(i + head.length + b.length - k); out.set(b.subarray(0, i)); out.set(head, i); out.set(b.subarray(k), i + head.length); return out; }
    i = at + len;
  }
  return null;
}
{
  const stream = WebAssembly.instantiateStreaming;
  if (stream) WebAssembly.instantiateStreaming = async (src, imports) => {
    const r = await src; if (!/engine\/jit\//.test(r.url)) return stream.call(WebAssembly, r, imports);
    const buf = await r.arrayBuffer();
    for (const mb of [1024, 768]) { const w = widen(buf, mb * 16); if (!w) break; try { const o = await WebAssembly.instantiate(w, imports); Jit.open = mb; return o; } catch (e) { if (!/memory|range/i.test(e.name + e.message)) throw e; } }
    return WebAssembly.instantiate(buf, imports);
  };
}

/* ---------- Kapak ---------- */
// Oyundan küçük bir görüntü alır; tek renk ya da boş ekranı kapak yapmaz
const cover = { img: '', mine: false };
function snap() {
  try {
    const src = active(), top = $('boxedwine-webgl-canvas-0'); // bazı grafik yolları oyunu üstteki katmana çizer
    if (!src.width || !src.height) return ''; const c = document.createElement('canvas'); c.width = 400; c.height = Math.round(400 * src.height / src.width); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); if (top !== src && top.width && getComputedStyle(top).visibility !== 'hidden') x.drawImage(top, 0, 0, c.width, c.height);
    const p = x.getImageData(0, 0, c.width, c.height).data, seen = new Set(); let lit = 0, n = 0; for (let i = 0; i < p.length; i += 4 * 61) { n++; seen.add(p[i] >> 4 << 8 | p[i + 1] >> 4 << 4 | p[i + 2] >> 4); if (p[i] + p[i + 1] + p[i + 2] > 60) lit++; }
    return seen.size > 12 && lit > n * .15 ? c.toDataURL('image/jpeg', .78) : '';
  } catch { return ''; }
}
// WebGL ekranı yalnızca çizildiği görev içinde okunabilir. İstek gelince çizim komutları kısa süreliğine sarılır,
// dolu bir kare yakalanınca eski hâline döner; oyun sırasında ek yük yoktur.
const grab = () => new Promise(ok => {
  const now = snap(); if (now) return ok(now); // 2B katman her an okunabilir
  const own = info.shownAt && canvas.width ? [canvas].map(c => ({ gl: c.getContext('webgl2') || c.getContext('webgl') })).filter(x => x.gl) : [];
  if (!own.length) return ok(''); let done = false, waiting = false, last = 0;
  const end = r => { if (done) return; done = true; clearTimeout(t); for (const { gl } of own) for (const f of ['drawArrays', 'drawElements', 'blitFramebuffer']) delete gl[f]; ok(r); };
  const t = setTimeout(() => end(''), 4000);
  for (const { gl } of own) for (const f of ['drawArrays', 'drawElements', 'blitFramebuffer']) { const real = gl[f]; gl[f] = function (...a) { real.apply(gl, a); if (done || waiting || performance.now() - last < 80) return; waiting = true; queueMicrotask(() => { waiting = false; last = performance.now(); const r = snap(); if (r) end(r); }); }; }
});
setInterval(async () => { if (info.shownAt && secs() > info.shownAt + 40 && !info.crash && !cover.mine && !(game && game.coverMine) && !document.hidden) { const r = await grab(); if (r && !cover.mine) cover.img = r; } }, 45000);
$('bCover').onclick = async () => { $('bCover').textContent = 'Alınıyor'; const s = await grab(); if (s) { cover.img = s; cover.mine = true; } $('bCover').textContent = s ? 'Kapak seçildi, oyundan çıkınca görünür' : 'Bu ekran alınamadı, başka bir ekranda dene'; setTimeout(() => { $('bCover').textContent = 'Bu ekranı kapak yap'; }, 3500); };

/* ---------- Ekranı açık tutma ---------- */
// Ekran kilitlenince iOS uygulamayı dondurur ve uzun kurulumlar yarıda kalır
let video = null; info.awake = 'yok'; info.hidden = 0;
async function awake() { try { const l = await navigator.wakeLock.request('screen'); info.awake = 'wakeLock'; if (video) video.pause(); l.onrelease = () => { info.awake = 'bırakıldı'; }; } catch (e) { if (info.awake !== 'video') info.awake = 'yok (' + e.name + ')'; } }
// Asıl kilit bazen ancak dokunuşla veriliyor; önce o denenir, pil yiyen video yalnızca o olmazsa döner
addEventListener('pointerup', async () => {
  if (info.awake === 'wakeLock' || (video && !video.paused)) return;
  await awake(); if (info.awake === 'wakeLock' || (video && !video.paused)) return;
  if (!video) { video = document.createElement('video'); video.src = 'uyanik.mp4'; video.loop = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:.01;pointer-events:none'; document.body.append(video); }
  video.play().then(() => { info.awake = 'video'; }, () => {});
}, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { info.hidden++; Cache.map.clear(); Cache.bytes = 0; /* arka planda ne kadar az bellek, o kadar geç kapatılma */ for (const m of Drive.mounts.values()) Drive.save(m, false).catch(() => {}); } else awake(); tell('beat', { report: report() }); });

addEventListener('message', e => { if (e.source === parent && e.data && e.data.disketCmd === 'close') $('bExit').onclick(); if (e.source === parent && e.data && e.data.disketCmd === 'text') tell('text', { text: reportText() }); });
$('cTune').onclick = () => { tell('tune', {}); $('bExit').onclick(); };
$('cRep').onclick = () => { $('crash').hidden = true; $('bMenu').onclick(); };
$('cStay').onclick = () => { $('crash').hidden = true; };

/* ---------- Başlat ---------- */
(async () => {
  game = await Store.game(id); if (!game) return fail('Bu oyun kütüphanede bulunamadı.');
  if (trial) Object.assign(game, trial.set);
  buildPads(); layout();
  awake();
  info.depo = await Store.backend();
  const step = t => (a, b) => { if ($('wp')) $('wp').textContent = t + ' okunuyor: ' + Math.round(a / b * 100) + '%'; };
  const wine = await Store.file('wine', step('Windows ortamı')), data = await Store.file(id, step('Oyun'));
  $('wp').textContent = (game.engine === 'int' ? 'Güvenli motorla açılıyor, bu daha yavaş çalışır. Hızlısı: Ayarlar > Motor. ' : '') + 'İlk açılış uzun sürebilir. Ekranı kapatma, uygulamadan çıkma.';
  if (!wine || (!data && !game.noCd)) return fail('Dosyalar cihazda bulunamadı. iOS depolamayı temizlemiş olabilir; oyunu yeniden ekle.');
  const p = new URLSearchParams();
  Disket.blobs['wine.zip'] = wine; p.set('root', 'wine.zip');
  if (game.noCd) { /* CD imajı silinmiş, oyun yalnızca C:'den çalışıyor */ } else if (game.kind === 'iso') { Disket.blobs['disc.iso'] = data; if (game.cd) Disket.layout['disc.iso'] = game.cd; p.set('cdrom', 'e:disc.iso'); } else { Disket.blobs['g.zip'] = data; p.set('app', 'g.zip'); }
  p.set('p', game.exe); p.set('w', game.exe.replace(/\/[^/]*$/, '/'));
  p.set('auto', 'true'); p.set('wine-override', 'nomono'); p.set('storageKey', id); p.set('resolution', game.res || '800x600');
  // Kayıt defteri kalıcı olduğu için her ayar her seferinde açıkça yazılır
  p.set('registry', [game.win || 'win98', game.gfx === 'gdi' ? 'gdi' : 'gl'].join(','));
  // Uyumlu DirectDraw kitaplığı oyunun klasöründen yüklenir; iz sürme ise ortam değişkeniyle açılır. İkisi de küçük bir BAT ister.
  const inC = /^c:\//i.test(game.exe);
  if (inC && (game.gfx === 'cnc' || game.cncUsed || trace)) {
    const w = game.exe.replace(/\//g, '\\'), dir = w.replace(/\\[^\\]*$/, ''), cnc = game.gfx === 'cnc';
    Disket.bat = ['@echo off', cnc ? 'copy /y c:\\ddraw\\ddraw.dll "' + dir + '\\ddraw.dll" >nul' : 'if exist "' + dir + '\\ddraw.dll" del "' + dir + '\\ddraw.dll"', cnc ? 'copy /y c:\\ddraw\\ddraw.ini "' + dir + '\\ddraw.ini" >nul' : '', cnc && game.fps ? 'copy /y c:\\disket-dd.ini "' + dir + '\\ddraw.ini" >nul' : '', cnc ? 'set WINEDLLOVERRIDES=ddraw=n,b;mscoree,mshtml=' : '', trace ? 'set WINEDEBUG=+loaddll,+reg,+file,warn+ddraw,warn+dsound,warn+module' : '', 'c:', 'cd "' + dir + '"', '"' + w + '"', ''].filter((x, i, a) => x || i === a.length - 1).join('\r\n');
    p.set('p', 'c:/disket.bat'); p.set('w', 'c:/');
  }
  if (game.sound === false) p.set('sound', 'false'); p.set('audioFreq', '22050'); if (game.bpp) p.set('bpp', game.bpp);
  Disket.params = p.toString();
  await Disket.prepare();
  const dir = 'engine/' + (game.engine === 'int' ? 'int' : 'jit') + '/';
  const load = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = dir + s; e.onload = ok; e.onerror = () => no(new Error(s + ' yüklenemedi')); document.body.append(e); });
  addEventListener('error', e => { info.fatal ||= String(e.message).slice(0, 300); });
  await load('fsfs.js'); await load('boxedwine-shell.js'); await load('boxedwine.js');
  setInterval(() => { if (!info.shownAt) $('wb') && $('wb').style.setProperty('--p', Math.min(95, 8 + secs() / 2) + '%'); }, 1000);
  setInterval(() => { if (info.fatal && !info.shownAt) fail(info.fatal); }, 2000);
})().catch(e => fail(String(e.message || e)));
