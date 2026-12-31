// Büyük dosyaları tarayıcının özel dosya sistemine (OPFS) parça parça yazar
let h = null;
const dir = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('disket', { create: true });
onmessage = async ({ data: { n, op, name, buf } }) => {
  try {
    let r;
    if (op === 'open') { if (h) h.close(); h = await (await (await dir()).getFileHandle(name, { create: true })).createSyncAccessHandle(); h.truncate(0); h.at = 0; }
    if (op === 'write') { const u = new Uint8Array(buf); let p = 0; while (p < u.length) { const k = h.write(u.subarray(p), { at: h.at }); if (!k) throw new DOMException('Yer kalmadı', 'QuotaExceededError'); p += k; h.at += k; } r = h.at; }
    if (op === 'close') { h.flush(); r = h.getSize(); h.close(); h = null; }
    postMessage({ n, r });
  } catch (e) { try { h && h.close(); } catch {} h = null; postMessage({ n, err: { name: e.name, message: e.message } }); }
};
