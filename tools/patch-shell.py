"""Boxedwine kabuğuna Disket kancalarını ekler. Kullanım: patch-shell.py <boxedwine-shell.js>"""
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'beklenen tek eşleşme bulunamadı ({s.count(a)}): {a[:60]}')
    s=s.replace(a,b)
r(' *  (at your option) any later version.\n */',' *  (at your option) any later version.\n *\n *  Modified for Disket, December 2026: launch options come from window.Disket\n *  and archives are mounted lazily from local Blobs. See tools/patch-shell.py.\n */')
r('Config.urlParams = "";','Config.urlParams = (window.Disket && Disket.params) || "";')
r("function loadFile(pathPrefix, filename, callback) {","function loadFile(pathPrefix, filename, callback) {\n            if (window.Disket && Disket.mount(filename)) return Promise.resolve(callback(null));")
r("function createFile(dir, name, buf) {","function createFile(dir, name, buf) {\n    if (buf === null) return; // already mounted by Disket")
r("            }else if(Config.appZipFile.length > 0){\n                loadFile(","            }else if(Config.appZipFile.length > 0 && window.Disket && Disket.mount(Config.appZipFile)){\n                callback();\n            }else if(Config.appZipFile.length > 0){\n                loadFile(")
r("        function buildCDRomFileSystems(callback) {","        function buildCDRomFileSystems(callback) {\n            if (window.Disket) Config.cdromISOFiles.forEach(function(f) { Disket.mount(f); });")
r('        function initBrowserFilesystem(callback) {\n            configureExtractedFileStorage();','        function initBrowserFilesystem(callback) {\n            configureExtractedFileStorage();\n            if (window.Disket) Disket.hookStorage(IDBFS);')
open(p,'w',encoding='utf-8').write(s)
