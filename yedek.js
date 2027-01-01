// Yedekleme ve geri yükleme. CD'deki dosyayla birebir aynı olanlar yedeğe konmaz, yalnızca yeri not edilir;
// böylece yedek küçük kalır ama geri yüklenince kurulum ve oyun kayıtları eksiksiz olur.
const Yedek = (() => {
  const NAME = 'disket.json', SMALL = 4096, MOUNTS = ['/root/key/', '/d_drive/key/'], isFile = m => (m & 0o170000) === 0o100000;
  const openDb = (name, make) => new Promise((ok, no) => {
    const r = make ? indexedDB.open(name, 21) : indexedDB.open(name);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('FILE_DATA')) r.result.createObjectStore('FILE_DATA').createIndex('timestamp', 'timestamp', { unique: false }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const ask = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  async function mark(blob) { const h = await crypto.subtle.digest('SHA-256', await blob.slice(0, 262144).arrayBuffer()); return blob.size + '-' + [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function same(body, cd, lay, f) {
    for (let p = 0; p < f.size; p += 1048576) {
      const n = Math.min(1048576, f.size - p), a = new Uint8Array(await body.slice(p, p + n).arrayBuffer()), v = await Disk.sectors(cd, lay, f.lba + p / 2048, n), b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      if (a.length !== b.length) return false; for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
    }
    return true;
  }
  async function make(g, onProgress) {
    const cd = g.kind === 'iso' && !g.noCd ? await Store.file(g.id) : null, lay = g.cd || { stride: 2048, skip: 0 }, by = new Map(), packs = new Map(), files = [], rows = [];
    if (cd) for (const f of await Disk.isoList(cd, lay)) { const k = f.name.split('/').pop().toLowerCase() + ':' + f.size; if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
    const have = (await indexedDB.databases()).map(d => d.name);
    for (const [mi, pre] of MOUNTS.entries()) {
      if (!have.includes(pre + g.id)) continue;
      const d = await openDb(pre + g.id), st = d.transaction('FILE_DATA').objectStore('FILE_DATA'), [keys, vals] = await Promise.all([ask(st.getAllKeys()), ask(st.getAll())]); d.close();
      for (let i = 0; i < keys.length; i++) {
        const e = vals[i], { contents, ref, ...meta } = e, row = { m: mi, p: keys[i].slice((pre + g.id).length), e: { ...meta, timestamp: +e.timestamp } }; rows.push(row);
        if (!isFile(e.mode)) continue;
        let body; if (ref) { if (!packs.has(ref.key)) packs.set(ref.key, await Store.file(ref.key)); const pk = packs.get(ref.key); if (!pk) throw new Error('kurulan bir dosyanın kaydı eksik, önce oyunu bir kez açıp kapat'); body = pk.slice(ref.off, ref.off + ref.size); } else body = new Blob([contents]);
        row.n = body.size; if (!body.size) continue;
        let hit = null; if (body.size > SMALL) for (const f of by.get(keys[i].split('/').pop().toLowerCase() + ':' + body.size) || []) if (await same(body, cd, lay, f)) { hit = f; break; }
        if (hit) row.cd = hit.lba; else { row.f = files.length; body.name = 'd/' + files.length; files.push(body); }
        onProgress && onProgress(i + 1, keys.length);
      }
    }
    const game = { ...g }; for (const k of ['id', 'report', 'tune', 'added']) delete game[k];
    if (g.kind !== 'iso') { const b = await Store.file(g.id); const c = b.slice(0); c.name = 'oyun.zip'; files.push(c); }
    const head = new Blob([JSON.stringify({ disket: 1, game, iso: cd ? await mark(cd) : null, rows })]); head.name = NAME;
    return Disk.zipMake([head, ...files]);
  }
  // Kurulu oyun klasörünü, içindeki kayıtlarla birlikte düz bir ZIP yapar; bilgisayarda ya da başka bir Windows katmanında açılabilir
  const WINC = '/home/username/.wine/drive_c/', folderOf = g => { const m = /^c:[\\/](.+)[\\/][^\\/]+$/i.exec(g.exe || ''); return m && !/^(files|windows)([\\/]|$)/i.test(m[1]) ? m[1].replace(/\\/g, '/') : ''; };
  async function folder(g, onProgress) {
    const dir = folderOf(g), root = dir.split('/').pop(), base = MOUNTS[0] + g.id, start = (WINC + dir + '/').toLowerCase(), packs = new Map(), files = [];
    if (!(await indexedDB.databases()).some(d => d.name === base)) throw new Error('kurulu dosya bulunamadı');
    const d = await openDb(base), st = d.transaction('FILE_DATA').objectStore('FILE_DATA'), [keys, vals] = await Promise.all([ask(st.getAllKeys()), ask(st.getAll())]); d.close();
    for (let i = 0; i < keys.length; i++) {
      const p = keys[i].slice(base.length), e = vals[i]; if (!p.toLowerCase().startsWith(start) || !isFile(e.mode)) continue;
      const rel = p.slice(start.length); if (/^ddraw\.(dll|ini)$/i.test(rel) && g.gfx === 'cnc') continue; // Disket'in eklediği ekran katmanı oyuna ait değil
      let body; if (e.ref) { if (!packs.has(e.ref.key)) packs.set(e.ref.key, await Store.file(e.ref.key)); const pk = packs.get(e.ref.key); if (!pk) throw new Error('kurulan bir dosyanın kaydı eksik, önce oyunu bir kez açıp kapat'); body = pk.slice(e.ref.off, e.ref.off + e.ref.size); } else body = new Blob([e.contents]);
      body.name = root + '/' + rel; files.push(body); onProgress && onProgress(i + 1, keys.length);
    }
    if (!files.length) throw new Error('oyun klasörü boş görünüyor');
    return Disk.zipMake(files);
  }
  const putAll = async (base, rows) => { const d = await openDb(base, true), t = d.transaction('FILE_DATA', 'readwrite'), st = t.objectStore('FILE_DATA'); for (const [p, e] of rows) st.put(e, base + p); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); };
  const readAll = async base => { const d = await openDb(base), st = d.transaction('FILE_DATA').objectStore('FILE_DATA'), [keys, vals] = await Promise.all([ask(st.getAllKeys()), ask(st.getAll())]); d.close(); return keys.map((k, i) => [k.slice(base.length), vals[i]]); };
  const pour = async (w, body) => { for (let p = 0; p < body.size; p += 1048576) await w.write(new Uint8Array(await body.slice(p, p + 1048576).arrayBuffer())); };
  // Oyunu, kurulumu ve kayıtlarıyla birlikte ikinci bir oyun olarak çoğaltır; ikisi hiçbir dosyayı paylaşmaz
  async function clone(g, name, onProgress) {
    const id = 'g' + Date.now().toString(36), n = { ...g, id, name, added: Date.now(), copy: true }; for (const k of ['report', 'reports', 'tune']) delete n[k];
    const have = (await indexedDB.databases()).map(d => d.name), packs = new Map(), key = 'c-' + id + '-kopya';
    try {
      const src = g.kind === 'iso' && g.noCd ? null : await Store.file(g.id); if (src) await Store.putFile(id, src, (a, b) => onProgress('oyun dosyası', a / b));
      const w = await Store.writer(key); let off = 0;
      for (const pre of MOUNTS) {
        if (!have.includes(pre + g.id)) continue; const rows = await readAll(pre + g.id), out = []; let i = 0;
        for (const [p, e] of rows) {
          const c = { ...e };
          if (e.ref) { if (!packs.has(e.ref.key)) packs.set(e.ref.key, await Store.file(e.ref.key)); const pk = packs.get(e.ref.key); if (!pk) throw new Error('kurulan bir dosyanın kaydı eksik, önce oyunu bir kez açıp kapat'); await pour(w, pk.slice(e.ref.off, e.ref.off + e.ref.size)); c.ref = { key, off, size: e.ref.size }; off += e.ref.size; }
          out.push([p, c]); if (++i % 20 === 0) onProgress('kurulum ve kayıtlar', i / rows.length);
        }
        await putAll(pre + id, out);
      }
      await w.close(); await Store.saveGame(n); return n;
    } catch (x) { await Store.remove(n).catch(() => {}); throw x; }
  }
  // Yama dosyalarının oyun klasöründe nereye gideceğini bulur: adları en çok tutan klasör kazanır
  async function plan(g, files) { // files: [{ name, size }]
    const dir = folderOf(g); if (!dir) throw new Error('önce kurulu oyunun programını seç');
    const base = MOUNTS[0] + g.id, start = WINC + dir + '/', rows = (await readAll(base)).filter(([p]) => p.toLowerCase().startsWith(start.toLowerCase())), by = new Map(rows.map(([p, e]) => [p.slice(start.length).toLowerCase(), [p, e]]));
    const list = files.filter(f => f.name && !f.name.endsWith('/') && !/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)/i.test(f.name) && !f.name.split('/').includes('..')); if (!list.length) throw new Error('içinde dosya yok');
    const dirs = ['', ...new Set(rows.filter(([, e]) => isFile(e.mode)).map(([p]) => p.slice(start.length).split('/').slice(0, -1).join('/')).filter(Boolean))], parts = list.map(f => f.name.split('/')), depth = Math.min(...parts.map(p => p.length - 1)); let best = { hit: -1 };
    for (let cut = 0; cut <= depth; cut++) { if (cut && new Set(parts.map(p => p.slice(0, cut).join('/'))).size > 1) break; for (const d of dirs) { const to = parts.map(p => (d ? d + '/' : '') + p.slice(cut).join('/')), hit = to.filter(x => by.has(x.toLowerCase())).length; if (hit > best.hit) best = { hit, d, to }; } }
    return { base, start, by, items: list.map((f, i) => ({ f, rel: best.to[i], old: by.get(best.to[i].toLowerCase()) })), dir: best.d, hit: best.hit, total: list.length };
  }
  async function patch(g, pl, open, onProgress) { // open(f) -> dosyanın açılmış içeriği (Blob)
    const key = 'c-' + g.id + '-yama' + Date.now().toString(36), w = await Store.writer(key), out = [], now = new Date(), made = new Set(); let off = 0, i = 0;
    for (const { f, rel, old } of pl.items) {
      const body = await open(f), e = { ...(old ? old[1] : { mode: 0o100666 }), timestamp: now }; delete e.ref; delete e.contents;
      if (body.size > SMALL) { await pour(w, body); e.ref = { key, off, size: body.size }; off += body.size; } else e.contents = new Uint8Array(await body.arrayBuffer());
      let path = old ? old[0] : pl.start + rel;
      if (!old) { const seg = rel.split('/').slice(0, -1); let at = ''; for (const s of seg) { const k = (at + s).toLowerCase(), ex = pl.by.get(k); at = (ex ? ex[0].slice(pl.start.length) : at + s) + '/'; if (!ex && !made.has(k)) { made.add(k); out.push([pl.start + at.slice(0, -1), { mode: 0o40777, timestamp: now }]); } } path = pl.start + at + rel.split('/').pop(); }
      out.push([path, e]); onProgress(++i / pl.items.length);
    }
    await w.close(); await putAll(pl.base, out);
  }
  const read = async (zip, list) => { const f = list.find(x => x.name === NAME); return f && JSON.parse(await new Response(await Disk.zipStream(zip, f)).text()); };
  async function restore(zip, list, head, iso, onProgress) {
    const id = 'g' + Date.now().toString(36), g = { ...head.game, id, added: Date.now() }, lay = g.cd || { stride: 2048, skip: 0 }, by = new Map(list.map(f => [f.name, f]));
    const body = async f => { const h = new DataView(await zip.slice(f.offset, f.offset + 30).arrayBuffer()), s = f.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true); return zip.slice(s, s + f.size); };
    try {
      if (head.iso) await Store.putFile(id, iso, (a, b) => onProgress('CD imajı', a / b)); else if (g.kind !== 'iso') await Store.putFile(id, await body(by.get('oyun.zip')));
      const key = 'c-' + id + '-yedek', w = await Store.writer(key), out = [[], []]; let off = 0, done = 0;
      for (const r of head.rows) {
        const e = { ...r.e, timestamp: new Date(r.e.timestamp) };
        if (isFile(e.mode)) {
          const n = r.n || 0, src = r.cd === undefined && n ? await body(by.get('d/' + r.f)) : null;
          if (n && n <= SMALL) e.contents = new Uint8Array(src ? await src.arrayBuffer() : (await Disk.sectors(iso, lay, r.cd, n)).buffer.slice(0, n));
          else if (!n) e.contents = new Uint8Array(0);
          else {
            e.ref = { key, off, size: n };
            for (let p = 0; p < n; p += 1048576) { const k = Math.min(1048576, n - p); let u; if (src) u = new Uint8Array(await src.slice(p, p + k).arrayBuffer()); else { const v = await Disk.sectors(iso, lay, r.cd + p / 2048, k); u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); } if (u.length !== k) throw new Error('yedek dosyası eksik'); await w.write(u); }
            off += n;
          }
        }
        out[r.m].push([r.p, e]); if (++done % 20 === 0) onProgress('Kurulum ve kayıtlar', done / head.rows.length);
      }
      await w.close();
      for (const [mi, pre] of MOUNTS.entries()) { if (!out[mi].length) continue; const d = await openDb(pre + id, true), t = d.transaction('FILE_DATA', 'readwrite'), st = t.objectStore('FILE_DATA'); for (const [p, e] of out[mi]) st.put(e, pre + id + p); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); }
      await Store.saveGame(g); return g;
    } catch (x) { await Store.remove(g).catch(() => {}); throw x; }
  }
  return { make, clone, plan, patch, folder, folderOf, read, restore, mark };
})();
