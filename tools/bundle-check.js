// 上架標準：正式版一定要壓縮混淆，而且帶著對照檔（使用者 2026-12-27）。看成品 aab，不看設定檔怎麼寫
// node tools/bundle-check.js <aab>　不合就 exit 1。play-api.js upload 會先跑這個，launch.js 也會列出來
const { spawnSync } = require('child_process');
const MAP = 'BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map';

// 對照檔裡自己的類別：總共幾個、改名幾個
function renamed(map) {
  const own = [...map.matchAll(/^(dev\.leilab\.\S+) -> (\S+):$/gm)];
  return { own: own.length, changed: own.filter(m => m[1] !== m[2]).length };
}
// 整行註解還在＝沒壓縮
const readable = (file, text) => /\.html$/.test(file) ? text.includes('<!--') : /^\s*(\/\/|\/\*)/m.test(text);

function judge(names, read) {
  const bad = [], web = names.filter(n => /^base\/assets\/public\/.*\.(js|css|html)$/.test(n) && !/\/cordova(_plugins)?\.js$/.test(n));
  if (!names.includes(MAP)) bad.push('沒有對照檔：release 沒開 R8（isMinifyEnabled）');
  else {
    const { own, changed } = renamed(read(MAP));
    // 網頁包成的 App 自己的 Java 只有幾個入口，名字本來就不能改；原生 App 大部分都要改名
    if (!web.length && (own < 1 || changed < own / 2)) bad.push(`自己的類別只改名 ${changed}/${own}：是不是有 -dontobfuscate 或整包 -keep`);
  }
  const open = web.filter(n => readable(n, read(n)));
  if (open.length) bad.push(`遊戲程式沒壓縮，註解還看得到：${open.slice(0, 3).map(n => n.replace('base/assets/public/', '')).join('、')}${open.length > 3 ? ` 等 ${open.length} 個` : ''}`);
  const maps = names.filter(n => n.startsWith('base/') && n.endsWith('.map'));
  if (maps.length) bad.push(`對照檔不能放進 App：${maps[0]}`);
  return bad;
}
function check(aab) {
  const zip = (...a) => { const r = spawnSync('unzip', a, { maxBuffer: 1 << 29 }); if (r.status !== 0) throw new Error(`打不開 ${aab}`); return r.stdout.toString('utf8'); };
  return judge(zip('-Z1', aab).split('\n').filter(Boolean), n => zip('-p', aab, n));
}
module.exports = { judge, check, MAP };
if (require.main === module) {
  let bad; try { bad = process.argv[2] ? check(process.argv[2]) : ['用法：node tools/bundle-check.js <aab>']; } catch (e) { bad = [e.message]; }
  for (const b of bad) console.error('❌ ' + b);
  if (!bad.length) console.log('✅ 有壓縮混淆，對照檔在裡面');
  process.exit(bad.length ? 1 : 0);
}
