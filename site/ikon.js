// Oyunun simgesini kendi EXE'sinden (ya da CD'deki ICO'dan) okur. Hiçbir yere gönderilmez.
const Ikon = (() => {
  const LIMIT = 67108864, view = async (b, a, n) => new DataView(await b.slice(a, a + n).arrayBuffer());
  const rank = e => (Math.min(e.w, 64) >= 32 ? 1000 : 0) + Math.min(e.bits, 32) * 10 + Math.min(e.w, 128) / 4;
  function entries(d, size, off) { // GRPICONDIR ve ICONDIR aynı düzende, yalnızca son alan farklı
    const n = d.getUint16(4, true), out = [];
    for (let i = 0; i < n && 6 + (i + 1) * size <= d.byteLength; i++) { const p = 6 + i * size; out.push({ w: d.getUint8(p) || 256, bits: d.getUint16(p + 6, true) || ({ 2: 1, 16: 4 })[d.getUint8(p + 2)] || 8, len: d.getUint32(p + 8, true), at: off(p + 12) }); }
    return out.sort((a, b) => rank(b) - rank(a));
  }
  async function fromExe(blob) {
    const mz = await view(blob, 0, 64); if (mz.byteLength < 64 || mz.getUint16(0, true) !== 0x5a4d) return null;
    const pe = mz.getUint32(60, true), h = await view(blob, pe, 4096); if (h.byteLength < 248 || h.getUint32(0, true) !== 0x4550) return null;
    const n = h.getUint16(6, true), opt = h.getUint16(20, true), plus = h.getUint16(24, true) === 0x20b, rva = h.getUint32(24 + (plus ? 112 : 96) + 16, true); if (!rva) return null;
    const off = v => { for (let i = 0; i < n; i++) { const s = 24 + opt + i * 40; if (s + 40 > h.byteLength) break; const a = h.getUint32(s + 12, true), z = Math.max(h.getUint32(s + 8, true), h.getUint32(s + 16, true)); if (v >= a && v < a + z) return { file: h.getUint32(s + 20, true) + v - a, left: a + z - v }; } return null; };
    const base = off(rva); if (!base) return null;
    const r = await view(blob, base.file, Math.min(base.left, 16777216));
    const list = p => { const o = []; if (p + 16 > r.byteLength) return o; const c = r.getUint16(p + 12, true) + r.getUint16(p + 14, true); for (let i = 0; i < c && p + 24 + i * 8 <= r.byteLength; i++) o.push({ id: r.getUint32(p + 16 + i * 8, true), to: r.getUint32(p + 20 + i * 8, true) }); return o; };
    const sub = x => list(x.to & 0x7fffffff), leaf = x => { for (let k = 0; k < 4 && x && x.to & 0x80000000; k++) x = sub(x)[0]; return x && x.to + 16 <= r.byteLength ? { rva: r.getUint32(x.to, true), len: r.getUint32(x.to + 4, true) } : null; };
    const types = list(0), groups = types.find(t => t.id === 14), icons = types.find(t => t.id === 3); if (!groups || !icons) return null;
    const load = async l => { const o = l && off(l.rva); return o ? view(blob, o.file, l.len) : null; }, all = sub(icons);
    for (const g of sub(groups)) {
      const d = await load(leaf(g)); if (!d || d.byteLength < 20) continue;
      for (const e of entries(d, 14, p => d.getUint16(p, true))) { const x = all.find(i => i.id === e.at), b = x && await load(leaf(x)), c = b && await decode(b); if (c) return c; }
    }
    return null;
  }
  async function fromIco(blob) {
    const d = await view(blob, 0, blob.size); if (d.byteLength < 22 || d.getUint32(0, true) !== 0x10000) return null;
    for (const e of entries(d, 16, p => d.getUint32(p, true))) { if (e.at + e.len > d.byteLength) continue; const c = await decode(new DataView(d.buffer, e.at, e.len)); if (c) return c; }
    return null;
  }
  async function decode(d) {
    if (d.byteLength < 40) return null; const c = document.createElement('canvas');
    if (d.getUint32(0) === 0x89504e47) { const b = await createImageBitmap(new Blob([new Uint8Array(d.buffer, d.byteOffset, d.byteLength)], { type: 'image/png' })); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); return c; }
    const hs = d.getUint32(0, true), w = d.getInt32(4, true), h = d.getInt32(8, true) / 2, bits = d.getUint16(14, true); if (hs < 40 || w < 8 || w > 256 || h !== Math.floor(h) || h < 8 || h > 256 || d.getUint32(16, true) || ![1, 4, 8, 24, 32].includes(bits)) return null;
    const pal = bits <= 8 ? d.getUint32(32, true) || 1 << bits : 0, px = hs + pal * 4, row = Math.ceil(w * bits / 32) * 4, mrow = Math.ceil(w / 32) * 4, mask = px + row * h; if (px + row * h > d.byteLength) return null;
    const im = new ImageData(w, h); let alpha = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = px + (h - 1 - y) * row, o = (y * w + x) * 4; let p, a = 255;
      if (bits <= 8) { const v = d.getUint8(s + (x * bits >> 3)); p = hs + (bits === 8 ? v : v >> (8 - bits - x * bits % 8) & (1 << bits) - 1) * 4; } else { p = s + x * bits / 8; if (bits === 32) { a = d.getUint8(p + 3); alpha ||= a > 0; } }
      im.data[o] = d.getUint8(p + 2); im.data[o + 1] = d.getUint8(p + 1); im.data[o + 2] = d.getUint8(p); im.data[o + 3] = a;
    }
    if (!(bits === 32 && alpha)) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = mask + (h - 1 - y) * mrow + (x >> 3); im.data[(y * w + x) * 4 + 3] = q < d.byteLength && d.getUint8(q) >> (7 - x % 8) & 1 ? 0 : 255; }
    c.width = w; c.height = h; c.getContext('2d').putImageData(im, 0, 0); return c;
  }
  // Kutunun rengi simgenin en canlı renginden gelir
  function tint(c) {
    const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, bin = new Map();
    for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) continue; const [r, g, b] = [p[i], p[i + 1], p[i + 2]], hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi - lo; if (s < 40) continue; const h = Math.round(((hi === r ? (g - b) / s + 6 : hi === g ? (b - r) / s + 2 : (r - g) / s + 4) % 6) * 2) % 12; bin.set(h, (bin.get(h) || 0) + s); }
    const best = [...bin].sort((a, b) => b[1] - a[1])[0]; return best ? 'hsl(' + best[0] * 30 + ' 52% 30%)' : '#2b3f4a';
  }
  async function program(g) { // seçili programın dosyasını bulur
    const m = /^([a-z]):\/(.+)$/i.exec(g.exe); if (!m) return null; const path = m[2];
    if (m[1].toLowerCase() === 'e') { const iso = await Store.file(g.id); if (!iso) return null; const cd = g.cd || { stride: 2048, skip: 0 }, f = (await Disk.isoList(iso, cd)).find(x => x.name === path); if (!f || f.size > LIMIT) return null; const v = await Disk.sectors(iso, cd, f.lba, f.size); return new Blob([new Uint8Array(v.buffer, v.byteOffset, v.byteLength)]); }
    if (/^files\//.test(path) && g.kind === 'zip') { const z = await Store.file(g.id), f = z && (await Disk.zipList(z)).find(x => 'files/' + x.name === path); return f && f.size <= LIMIT ? new Response(await Disk.zipStream(z, f)).blob() : null; }
    return Store.installedFile(g.id, path);
  }
  async function cdIcon(g) { if (g.kind !== 'iso' || g.noCd) return null; const iso = await Store.file(g.id); if (!iso) return null; const cd = g.cd || { stride: 2048, skip: 0 }, f = (await Disk.isoList(iso, cd)).filter(x => /\.ico$/i.test(x.name) && x.size < 1048576).sort((a, b) => a.name.split('/').length - b.name.split('/').length)[0]; if (!f) return null; const v = await Disk.sectors(iso, cd, f.lba, f.size); return fromIco(new Blob([new Uint8Array(v.buffer, v.byteOffset, v.byteLength)])); }
  return { async of(g) { let c = null; try { const b = await program(g); c = b && await fromExe(b); } catch (e) { console.log('Simge: ' + e.message); } try { c ||= await cdIcon(g); } catch {} return c ? { icon: c.toDataURL('image/png'), tint: tint(c) } : { icon: '', tint: '' }; }, fromExe, fromIco };
})();
