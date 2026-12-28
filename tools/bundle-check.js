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
// 簽章：看成品真的是哪一把簽的，不看設定檔怎麼寫（使用者 2026-12-28：「有沒有地方會檢查或阻擋?」）
// 憑證指紋是公開資訊（每個 App 檔裡都看得到），不是密碼。遊戲 games/game-*、工具 games/app-*
const CERT = { game: '6D:21:28:E3:68:1E:B6:3B:B3:63:0C:68:AC:C7:C1:FA:CB:B0:C2:47:BC:5B:D3:A4:CB:D3:14:37:35:5D:4E:60', app: '48:4E:CC:C4:F5:C5:5B:CC:02:77:3A:CE:06:26:6C:E4:E0:DB:49:B4:C6:FF:0E:41:66:6F:A9:E4:20:C0:93:30' };
const NAME = { game: '遊戲共用（白血球）', app: '工具共用（候鳥鐘）' };
function signer(file, certs) {
  const kind = (/\/games\/(game|app)-[^/]+\//.exec(file) || [])[1]; if (!kind) return ['看不出是遊戲還是工具，不能確認簽章：檔案要在 games/game-* 或 games/app-* 裡'];
  if (!certs.length) return ['沒有簽章，或簽章壞了'];
  const wrong = [...new Set(certs)].filter(c => c !== CERT[kind]); if (!wrong.length) return [];
  const who = Object.keys(CERT).find(k => CERT[k] === wrong[0]);
  return [`簽錯金鑰：要用${NAME[kind]}那把，現在是${who ? NAME[who] + '那把' : `不認得的（${wrong[0].slice(0, 23)}…）`}`];
}
function certs(aab) {
  const bin = require('path').join(require('os').homedir(), 'Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home/bin/'), run = (c, a) => spawnSync(bin + c, a, { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, LC_ALL: 'C' } });
  if (!/jar verified/.test(run('jarsigner', ['-J-Duser.language=en', '-verify', aab]).stdout || '')) return [];
  return [...(run('keytool', ['-J-Duser.language=en', '-printcert', '-jarfile', aab]).stdout || '').matchAll(/SHA256: ([0-9A-F:]{95})/g)].map(m => m[1]);
}
function check(aab) {
  const zip = (...a) => { const r = spawnSync('unzip', a, { maxBuffer: 1 << 29 }); if (r.status !== 0) throw new Error(`打不開 ${aab}`); return r.stdout.toString('utf8'); };
  return [...signer(require('path').resolve(aab), certs(aab)), ...judge(zip('-Z1', aab).split('\n').filter(Boolean), n => zip('-p', aab, n))];
}
module.exports = { judge, check, MAP, signer, CERT };
if (require.main === module) {
  let bad; try { bad = process.argv[2] ? check(process.argv[2]) : ['用法：node tools/bundle-check.js <aab>']; } catch (e) { bad = [e.message]; }
  for (const b of bad) console.error('❌ ' + b);
  if (!bad.length) console.log('✅ 簽章金鑰正確；有壓縮混淆，對照檔在裡面');
  process.exit(bad.length ? 1 : 0);
}
