// Cihazda saklama, ZIP ve CD imajı okuyucuları. Dosyalar hiçbir sunucuya gitmez.

// Blob'dan eşzamanlı okuma. Baştaki sabit bayt, tarayıcının FF FE gibi dizileri metin
// işareti (BOM) sanıp veriyi bozmasını önler.
function readSync(blob, from, to) {
  const u = URL.createObjectURL(new Blob(['x', blob.slice(from, to)])), x = new XMLHttpRequest();
  try {
    x.open('GET', u, false); x.overrideMimeType('text/plain; charset=x-user-defined'); x.send();
    const s = x.responseText, n = s.length - 1, want = Math.min(to, blob.size) - from;
    if (n !== want) throw new Error('eksik okuma (' + n + '/' + want + ')');
    const a = new Uint8Array(n);
    for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i + 1);
    return a;
  } finally { URL.revokeObjectURL(u); }
}

// Büyük dosyalar OPFS'te durur. OPFS yoksa veritabanına düz bayt parçaları olarak yazılır.
// Veritabanına Blob koymuyoruz: iOS'ta geri okunamıyor ("The object can not be found here").
const Store = (() => {
  const PART = 4194304, limit = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + ' yanıt vermedi')), ms))]);
  let dbp, kind, w, seq = 0; const waiting = new Map();
  const db = () => dbp ||= limit(new Promise((ok, no) => {
    const r = indexedDB.open('disket', 2);
    r.onupgradeneeded = () => { const d = r.result, has = n => d.objectStoreNames.contains(n); if (!has('games')) d.createObjectStore('games', { keyPath: 'id' }); if (!has('blobs')) d.createObjectStore('blobs'); if (!has('files')) d.createObjectStore('files'); if (!has('parts')) d.createObjectStore('parts'); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); };
    r.onerror = () => { dbp = null; no(r.error); };
  }), 15000, 'Cihaz depolaması');
  const run = async (name, mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(name, mode), q = fn(t.objectStore(name));
      t.oncomplete = () => ok(q && q.result);
      t.onabort = t.onerror = () => no(t.error || new Error('Kayıt başarısız'));
    });
  };
  const call = (op, name, buf) => {
    if (!w) { w = new Worker('opfs-worker.js?v=0.20'); w.onmessage = ({ data: d }) => { const p = waiting.get(d.n); waiting.delete(d.n); if (d.err) { const e = new Error(d.err.message); e.name = d.err.name; p.no(e); } else p.ok(d.r); }; w.onerror = e => { for (const p of waiting.values()) p.no(new Error(e.message || 'yazıcı başlamadı')); waiting.clear(); }; }
    return new Promise((ok, no) => { const n = ++seq; waiting.set(n, { ok, no }); w.postMessage({ n, op, name, buf }, buf ? [buf] : []); });
  };
  const dir = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('disket', { create: true });
  const opfsFile = async key => (await (await dir()).getFileHandle(key)).getFile();
  // Hangi yöntem bu tarayıcıda gerçekten yazıp geri okuyabiliyor? Varsaymak yerine dener.
  const backend = () => kind ||= (async () => {
    try {
      const probe = Uint8Array.of(255, 254, 0, 128, 7, 239, 187, 191);
      await limit((async () => { await call('open', 'deneme'); await call('write', '', probe.slice().buffer); await call('close'); })(), 6000, 'OPFS');
      const f = await opfsFile('deneme'), a = readSync(f, 0, 8), b = new Uint8Array(await f.slice(0, 8).arrayBuffer());
      if (probe.every((v, i) => a[i] === v && b[i] === v)) return 'opfs';
    } catch (e) { console.log('OPFS kullanılamıyor: ' + e.message); }
    return 'parca';
  })();

  // Sırayla yazar; baytlar sonradan eklenebildiği için indirme de doğrudan buraya akar
  async function writer(key) {
    const type = await backend(); let size = 0, n = 0, hold = [], held = 0;
    await remove(key);
    if (type === 'opfs') await call('open', key);
    const flush = async () => {
      if (!held) return;
      const u = new Uint8Array(held); let p = 0; for (const b of hold) { u.set(b, p); p += b.length; } hold = []; held = 0;
      if (type === 'opfs') await call('write', '', u.buffer); else await run('parts', 'readwrite', s => s.put(u.buffer, key + ':' + n)); n++;
    };
    return {
      async write(u8) { hold.push(u8); held += u8.length; size += u8.length; if (held >= PART) await flush(); },
      async close() {
        await flush();
        if (type === 'opfs') { const got = await call('close'); if (got !== size) throw new Error('dosya eksik yazıldı (' + got + '/' + size + ')'); readSync(await opfsFile(key), Math.max(0, size - 16), size); }
        await run('files', 'readwrite', s => s.put({ type, size, parts: n }, key));
      }
    };
  }
  async function putFile(key, blob, onProgress) {
    const o = await writer(key);
    for (let p = 0; p < blob.size; p += PART) {
      let b;
      for (let i = 0; ; i++) {
        try { b = await blob.slice(p, p + PART).arrayBuffer(); break; }
        catch (e) { if (i === 2) throw new Error('Seçtiğin dosya telefondan okunamadı (' + Math.round(p / 1048576) + '. MB). iCloud\'daysa önce Dosyalar\'da indir, sonra yeniden seç.'); await new Promise(r => setTimeout(r, 400)); }
      }
      await o.write(new Uint8Array(b)); onProgress && onProgress(Math.min(blob.size, p + PART), blob.size);
    }
    await o.close();
  }
  // Tarayıcı kaydı tutup dosyayı silebiliyor; kayda güvenmeyip dosyaya bakar
  async function has(key) {
    const m = await run('files', 'readonly', s => s.get(key)); if (!m) return false; if (m.type !== 'opfs') return true;
    try { return (await opfsFile(key)).size === m.size; } catch (e) { if (e.name === 'NotFoundError') return false; throw e; }
  }
  async function file(key, onProgress) {
    const m = await run('files', 'readonly', s => s.get(key)); if (!m) return null;
    if (m.type === 'opfs') { let f = null; try { f = await opfsFile(key); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
      if (!f || f.size !== m.size) throw new Error(key === 'wine' ? 'Telefon Windows ortamını silmiş. Kapat\'a bas ve sayfayı yenile, yeniden indirme düğmesi çıkar.' : 'Telefon bu oyunun kayıtlı dosyalarından birini silmiş. Oyunu yeniden ekle; yedeğin varsa yedekle CD imajını birlikte seç.'); return f; }
    const out = [];
    for (let i = 0; i < m.parts; i++) { const b = await run('parts', 'readonly', s => s.get(key + ':' + i)); if (!b) throw new Error('kayıtlı dosyanın bir parçası yok'); out.push(new Blob([b])); onProgress && onProgress(i + 1, m.parts); }
    return new Blob(out);
  }
  const under = key => IDBKeyRange.bound(key, key + '\uffff');
  const keys = prefix => run('files', 'readonly', s => s.getAllKeys(under(prefix)));
  async function usage(prefix) { return (await run('files', 'readonly', s => s.getAll(under(prefix)))).reduce((a, m) => a + m.size, 0); }
  async function remove(key) {
    const m = await run('files', 'readonly', s => s.get(key)); await run('files', 'readwrite', s => s.delete(key));
    if (m && m.type === 'opfs') try { await (await dir()).removeEntry(key); } catch {}
    if (m && m.type === 'parca') await run('parts', 'readwrite', s => { for (let i = 0; i < m.parts; i++) s.delete(key + ':' + i); });
  }
  return {
    backend, writer, putFile, file, removeFile: remove, keys, usage,
    has,
    games: () => run('games', 'readonly', s => s.getAll()),
    game: id => run('games', 'readonly', s => s.get(id)),
    saveGame: g => run('games', 'readwrite', s => s.put(g)),
    async remove(g) {
      await run('games', 'readwrite', s => s.delete(g.id)); await remove(g.id);
      if (g.kind === 'paket') { for (const k of await keys(g.id + '-')) await remove(k); indexedDB.deleteDatabase('paket-' + g.id); }
      for (const k of await keys('c-' + g.id + '-')) await remove(k);
      // Oyunun kayıtlı C: ve D: sürücüleri ayrı veritabanlarında durur
      for (const p of ['/root/key/', '/d_drive/key/']) indexedDB.deleteDatabase(p + g.id);
    },
    // C:'deki tek bir dosyayı, motoru açmadan getirir
    async installedFile(id, path) {
      const name = '/root/key/' + id; if (!(await indexedDB.databases()).some(d => d.name === name)) return null;
      const d = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      try {
        if (!d.objectStoreNames.contains('FILE_DATA')) return null;
        const e = await new Promise((ok, no) => { const q = d.transaction('FILE_DATA').objectStore('FILE_DATA').get(name + '/home/username/.wine/drive_c/' + path); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
        if (!e) return null; if (!e.ref) return new Blob([e.contents]);
        const f = await file(e.ref.key); return f && f.slice(e.ref.off, e.ref.off + e.ref.size);
      } finally { d.close(); }
    },
    // Kurulu dosya adlarından koruma arar
    async installedProtection(id) {
      const name = '/root/key/' + id; if (!(await indexedDB.databases()).some(d => d.name === name)) return '';
      const d = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      try { return d.objectStoreNames.contains('FILE_DATA') ? Disk.protection((await new Promise((ok, no) => { const q = d.transaction('FILE_DATA').objectStore('FILE_DATA').getAllKeys(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })).filter(k => !/\/drive_c\/windows\//i.test(k))) : ''; } finally { d.close(); }
    },
    async resetDrive(g) {
      for (const p of ['/root/key/', '/d_drive/key/']) await new Promise(ok => { const r = indexedDB.deleteDatabase(p + g.id); r.onsuccess = r.onerror = r.onblocked = ok; });
      for (const k of await keys('c-' + g.id + '-')) await remove(k);
    },
    // Oyun kapalıyken C: sürücüsüne kurulmuş programları listeler
    async installed(id) {
      const name = '/root/key/' + id, root = name + '/home/username/.wine/drive_c/';
      if (!(await indexedDB.databases()).some(d => d.name === name)) return [];
      const d = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      try {
        if (!d.objectStoreNames.contains('FILE_DATA')) return [];
        const all = await new Promise((ok, no) => { const q = d.transaction('FILE_DATA').objectStore('FILE_DATA').getAllKeys(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
        return Disk.programs(all.filter(k => k.startsWith(root)).map(k => ({ name: k.slice(root.length), size: 0 })).filter(f => !/^windows\//i.test(f.name)), 'zip').map(f => 'c:/' + f.name);
      } finally { d.close(); }
    },
    // 0.2 ve öncesinde kaydedilenler okunamıyordu; onları kaldırır, kaç oyun etkilendiğini söyler
    async dropOld() {
      const n = await run('blobs', 'readonly', s => s.count()); if (n) await run('blobs', 'readwrite', s => s.clear());
      let lost = 0; for (const g of await run('games', 'readonly', s => s.getAll())) if (!await run('files', 'readonly', s => s.get(g.kind === 'paket' ? g.id + '-wasm' : g.id))) { await run('games', 'readwrite', s => s.delete(g.id)); if (g.id !== 'gdemo') lost++; else lost = lost || 0; }
      return { old: n > 0, lost };
    }
  };
})();

const Disk = (() => {
  const bytes = async (b, a, n) => new DataView(await b.slice(a, a + n).arrayBuffer());
  const dosText = u8 => {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); }
    catch { return new TextDecoder('windows-1254').decode(u8); }
  };

  // ZIP'in merkezi dizinini, dosyanın tamamını belleğe almadan okur
  async function zipList(blob) {
    const tailLen = Math.min(blob.size, 65557), tail = await bytes(blob, blob.size - tailLen, tailLen);
    let e = tailLen - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Bu dosya geçerli bir ZIP değil.');
    const n = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true);
    if (off === 0xffffffff) throw new Error('4 GB üstü ZIP dosyaları desteklenmiyor.');
    const d = await bytes(blob, off, size), out = [];
    for (let p = 0, i = 0; i < n && p + 46 <= d.byteLength; i++) {
      if (d.getUint32(p, true) !== 0x02014b50) break;
      const nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true);
      const name = dosText(new Uint8Array(d.buffer, p + 46, nl)).replace(/\\/g, '/');
      out.push({ name, flags: d.getUint16(p + 8, true), method: d.getUint16(p + 10, true), csize: d.getUint32(p + 20, true), size: d.getUint32(p + 24, true), offset: d.getUint32(p + 42, true) });
      p += 46 + nl + xl + cl;
    }
    return out.filter(f => !f.name.endsWith('/') && !f.name.startsWith('__MACOSX/'));
  }
  async function zipStream(blob, f) {
    const h = await bytes(blob, f.offset, 30), start = f.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const raw = blob.slice(start, start + f.csize);
    return f.method === 0 ? raw.stream() : raw.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  }

  // IMG, BIN ve MDF dosyaları her sektörde 2048 bayt veriye ek başlık taşıyabilir.
  // Uzantıya değil içeriğe bakarak düzeni bulur: { stride: sektör boyu, skip: verinin başladığı yer }
  async function cdLayout(blob) {
    for (const [stride, skip] of [[2048, 0], [2352, 16], [2352, 24], [2448, 16], [2448, 24], [2336, 8]]) {
      const v = await bytes(blob, 16 * stride + skip, 6);
      if (v.byteLength === 6 && dosText(new Uint8Array(v.buffer, 1, 5)) === 'CD001') return { stride, skip };
    }
    const h = await bytes(blob, 0, 512), at = (i, n) => i + n <= h.byteLength ? dosText(new Uint8Array(h.buffer, i, n)) : '';
    if (/^FAT1[26]/.test(at(54, 5)) || (blob.size <= 2949120 && h.byteLength === 512 && h.getUint16(510, true) === 0xaa55)) throw new Error('Bu bir disket veya disk imajı (FAT). Şimdilik yalnızca CD imajları açılıyor.');
    const hex = [...new Uint8Array(h.buffer, 0, Math.min(16, h.byteLength))].map(x => x.toString(16).padStart(2, '0')).join(' ');
    throw new Error('Bu dosyada okunabilir bir CD dosya sistemi bulunamadı. Ayrıntı: ' + blob.size + ' bayt, ' + hex);
  }
  // Ham sektörlerden yalnızca 2048 baytlık veri kısımlarını ayıklar
  function cook(u8, { stride, skip }) {
    const n = Math.floor(u8.length / stride), out = new Uint8Array(n * 2048);
    for (let i = 0; i < n; i++) out.set(u8.subarray(i * stride + skip, i * stride + skip + 2048), i * 2048);
    return out;
  }
  async function sectors(blob, cd, lba, len) {
    if (cd.stride === 2048) return bytes(blob, lba * 2048, len);
    const n = Math.ceil(len / 2048), raw = new Uint8Array(await blob.slice(lba * cd.stride, (lba + n) * cd.stride).arrayBuffer());
    const c = cook(raw, cd); return new DataView(c.buffer, 0, Math.min(len, c.length));
  }

  // ISO 9660 (varsa Joliet) dizinini okur
  async function isoList(blob, cd) {
    let root = null, joliet = false;
    for (let s = 16; s < 32; s++) {
      const v = await sectors(blob, cd, s, 2048);
      if (v.byteLength < 2048 || dosText(new Uint8Array(v.buffer, 1, 5)) !== 'CD001') break;
      const type = v.getUint8(0);
      if (type === 255) break;
      const esc = String.fromCharCode(v.getUint8(88), v.getUint8(89));
      const isJ = type === 2 && esc === '%/';
      if ((type === 1 && !root) || isJ) { root = { lba: v.getUint32(158, true), len: v.getUint32(166, true) }; joliet = isJ; if (isJ) break; }
    }
    if (!root) throw new Error('Bu dosya okunabilir bir CD imajı değil. (Yalnızca ISO 9660 destekleniyor.)');
    const out = [], queue = [{ ...root, path: '', depth: 0 }], seen = new Set();
    while (queue.length && out.length < 20000) {
      const dir = queue.shift();
      if (seen.has(dir.lba) || dir.depth > 12) continue;
      seen.add(dir.lba);
      const d = await sectors(blob, cd, dir.lba, dir.len);
      for (let p = 0; p < d.byteLength;) {
        const len = d.getUint8(p);
        if (!len) { p = (Math.floor(p / 2048) + 1) * 2048; continue; }
        if (p + len > d.byteLength) break;
        const nl = d.getUint8(p + 32), raw = new Uint8Array(d.buffer, p + 33, nl);
        if (!(nl === 1 && raw[0] < 2)) {
          const name = (joliet ? new TextDecoder('utf-16be').decode(raw) : dosText(raw)).replace(/;\d+$/, '').replace(/\.$/, '');
          const lba = d.getUint32(p + 2, true), size = d.getUint32(p + 10, true), path = dir.path + name;
          if (d.getUint8(p + 25) & 2) queue.push({ lba, len: size, path: path + '/', depth: dir.depth + 1 });
          else out.push({ name: path, size, lba });
        }
        p += len;
      }
    }
    return out;
  }

  // Tek tek seçilen dosyaları sıkıştırmadan ZIP'e koyar
  const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  async function zipMake(files) {
    const parts = [], central = []; let off = 0;
    for (const f of files) {
      const u = new Uint8Array(await f.arrayBuffer()); let c = -1;
      for (let i = 0; i < u.length; i++) c = table[(c ^ u[i]) & 255] ^ (c >>> 8);
      c = ~c >>> 0;
      const name = new TextEncoder().encode(f.name), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, c, true); h.setUint32(18, u.length, true); h.setUint32(22, u.length, true); h.setUint16(26, name.length, true);
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(14, 0x21, true);
      e.setUint32(16, c, true); e.setUint32(20, u.length, true); e.setUint32(24, u.length, true); e.setUint16(28, name.length, true); e.setUint32(42, off, true);
      parts.push(h.buffer, name, f); central.push(e.buffer, name); off += 30 + name.length + u.length;
    }
    const cs = central.reduce((a, b) => a + b.byteLength, 0), z = new DataView(new ArrayBuffer(22));
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, cs, true); z.setUint32(16, off, true);
    return new Blob([...parts, ...central, z.buffer]);
  }

  // Büyük ihtimalle oyunu başlatan programı öne alır
  function programs(files, kind) {
    const score = f => {
      const n = f.name.toLowerCase(), parts = n.split('/'), b = parts.pop(), stem = b.replace(/\.[^.]+$/, ''), dir = (parts[parts.length - 1] || '').replace(/[^a-z0-9]/g, '');
      let s = -parts.length * 3;
      if (tool(n)) s -= 60;
      if (/^(setup|install|autorun|start)/.test(b)) s += kind === 'iso' ? (b.startsWith('setup') ? 24 : b.startsWith('install') ? 20 : 12) : -20;
      // Klasör adına benzeyen program genellikle oyunun kendisidir: "Championship Manager 01-02" -> cm0102
      const words = (parts[parts.length - 1] || '').split(/[^a-z0-9]+/).filter(Boolean), short = words.map(w => /^\d+$/.test(w) ? w : w[0]).join('');
      if (stem.length > 2 && (dir.includes(stem) || stem.includes(dir) && dir || stem === short)) s += 15;
      return s + Math.min(f.size / 1e6, 5);
    };
    return files.filter(f => /\.(exe|bat)$/i.test(f.name) && !/(^|\/)disket\.bat$/i.test(f.name)).sort((a, b) => score(b) - score(a));
  }
  // Oyunun kendisi olmayan yardımcı programlar
  const tool = n => /(^|\/)(unins|uninst|isuninst|_isdel|unwise|dxsetup|directx|dxdiag|vcredist|regsvr|setup32|register|ereg|clokspl)|editor|(^|\/)[^/]*(ed|edit)\.exe$|directx|dxmedia|redist|acrobat|(^|\/)(common files|internet explorer|windows media player|windows nt)\//i.test(n);
  // Tanınan CD korumaları: bu oyunlar kurulsa da açılışta durur, kullanıcıya baştan söylenir
  function protection(names) {
    const has = new Set(names.map(n => n.toLowerCase().split('/').pop())), any = r => [...has].some(n => r.test(n));
    if (has.has('clokspl.exe') || (any(/\.icd$/) && (has.has('clcd32.dll') || has.has('dplayerx.dll') || has.has('secdrv.sys'))) || (has.has('secdrv.sys') && has.has('drvmgt.dll'))) return 'SafeDisc';
    if (has.has('cms32_95.dll') || has.has('cms_95.dll') || has.has('cms32_nt.dll') || has.has('sintf32.dll')) return 'SecuROM';
    if (names.some(n => /(^|\/)laserlok(\/|$)/i.test(n))) return 'LaserLock';
    return '';
  }
  return { protection, tool, zipList, zipStream, cdLayout, cook, sectors, isoList, zipMake, programs };
})();
