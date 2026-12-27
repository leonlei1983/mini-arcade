// 開源套件檢查：用假的套件確認抓得到，不連網、不用真的壞東西
const assert = require('assert'), path = require('path'), { spawnSync } = require('child_process');
const py = `
import importlib.util, io, os, sys, tempfile, zipfile
sys.dont_write_bytecode = True
s = importlib.util.spec_from_file_location('d', sys.argv[1]); d = importlib.util.module_from_spec(s); s.loader.exec_module(d)
def pack(files):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        for k, v in files.items(): z.writestr(k, v)
    return b.getvalue()
with tempfile.TemporaryDirectory() as t:
    def look(files):
        p = os.path.join(t, 'x.aar'); open(p, 'wb').write(pack(files)); return d.look(p)
    can, so, hosts = look({'classes.jar': pack({'A.class': b'java/lang/Runtime\\x01\\x00\\x04exec https://bad.example.com/x', 'B.class': b'dalvik/system/DexClassLoader'}), 'jni/arm64-v8a/libx.so': b'', 'assets/p.dex': b''})
    assert can == {'跑系統指令', '載入外面的程式', '夾帶 p.dex'}, can
    assert so == {'libx.so'} and hosts == {'bad.example.com'}
    assert look({'classes.jar': pack({'A.class': b'java/lang/RuntimeException \\x04exec'}), 'inspector.jar': pack({'classes.dex': b''})})[0] == set()
    # 官方倉庫的指紋：一樣、被換過、找不到
    import hashlib
    p = os.path.join(t, 'a-1.jar'); open(p, 'wb').write(b'good'); good = hashlib.sha1(b'good').hexdigest().encode()
    d.http = lambda u, data=None, head=False: {'Last-Modified': 'Mon, 01 Jan 2024 00:00:00 GMT'} if head else good if u.endswith('.sha1') else None
    assert d.remote(p, 'g.x:a', '1')[0] is True
    open(p, 'wb').write(b'evil'); assert d.remote(p, 'g.x:a', '1')[0] is False
    d.http = lambda u, data=None, head=False: None
    assert d.remote(p, 'g.x:a', '1')[0] is None
`;
const r = spawnSync('python3', ['-I', '-c', py, path.join(__dirname, '../tools/deps-check.py')], { encoding: 'utf8' });
assert.strictEqual(r.status, 0, r.stderr);
const ok = require('../tools/deps-ok.json');
for (const [k, v] of Object.entries(ok)) assert(v.length > 5, `${k} 要寫理由`);
console.log('✅ deps-check：抓得到下載執行、系統指令、指紋被換');
