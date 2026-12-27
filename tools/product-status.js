// 把每款 App 的現況寫給 hub「產品」頁：node tools/product-status.js [--check]　（--check 只檢查格式不寫入）
// 每小時由 launchd 跑（tools/dev.leilab.mini-arcade.product-status.plist，log 在 .run/product-status.log）
// 資料全部來自 launch.js --json；格式 product-status/1 由 hub 的 pm product 檢查。查不到現況的那款不寫（頁面會自己標過時），有一款失敗就 exit 1
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { plain } = require('./app-list.js');
const STAGE = { 準備中: 'draft', 測試: 'test', 審查中: 'review', 已上線: 'live' }, WHO = { 使用者: 'user', agent: 'agent', 外部: 'external' };
const cut = (s, n) => ([...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s);

/** launch.js --json 的一筆 → product-status/1；沒有的欄位不放 */
function product(j) {
  // 線上那版跟手上這版不同，才算有新版在做
  const fresh = j.local && j.local !== j.online, stage = STAGE[j.stage] || (j.online ? 'live' : 'draft');
  const who = WHO[j.who], next = cut(plain(j.next.replace(/^(先停著：|下一步：)/, '').replace(/^審查中，等 Google$/, '等 Google 審查新版').replace(/【使用者】/g, '').replace(/使用者/g, '你')), 80);
  const p = { id: j.name, name: j.title, kind: j.name.startsWith('game-') ? '遊戲' : 'App', stage };
  if (j.online) p.online = j.online;
  if (fresh) p.working = j.local;
  if (j.rank === 2) p.hold = next;
  // 等使用者一定要有單，沒有單就只放「先停著」，不亂叫使用者
  if (who && (who !== 'user' || j.task)) { p.waiting = who; p.next = next; if (who === 'user') p.ref = j.task; }
  const links = Object.entries(j.links || {}).map(([label, url]) => ({ label, url })); if (links.length) p.links = links;
  return p;
}
module.exports = { product };
if (require.main !== module) return;

console.log(new Date().toLocaleString('zh-TW', { hour12: false }));
const check = process.argv.includes('--check'), root = path.join(__dirname, '..'), pm = process.env.PM_PRODUCT ? JSON.parse(process.env.PM_PRODUCT) : ['pm']; let bad = 0;
for (const n of fs.readdirSync(path.join(root, 'games')).filter(n => /^(app|game)-/.test(n)).sort()) {
  const r = spawnSync('node', [path.join(__dirname, 'launch.js'), n, '--json'], { cwd: root, encoding: 'utf8', timeout: 60000 }); let j = null;
  try { j = JSON.parse(r.stdout); } catch (_) { }
  if (!j || !j.known) { console.log(`❌ ${n}：查不到現況，不寫`); bad++; continue; }
  const p = product(j), icon = path.join(root, 'games', n, 'store/out/icon-512.png'); if (fs.existsSync(icon)) p.icon = icon; // 每次都要給，沒圖就讓頁面顯示第一個字
  const w = spawnSync(pm[0], [...pm.slice(1), 'product', 'put', '-', '--project', 'mini-arcade', ...(check ? ['--check'] : [])], { cwd: root, encoding: 'utf8', input: JSON.stringify(p) });
  console.log(`${w.status === 0 ? '✅' : '❌'} ${p.name}｜${p.stage}${p.online ? `｜線上 ${p.online}` : ''}${p.working ? `｜新版 ${p.working}` : ''}${p.waiting ? `｜等 ${p.waiting}` : ''}${p.ref ? ` ${p.ref}` : ''}${p.hold ? '｜先停著' : ''}${w.status === 0 ? '' : `：${((w.stderr || '') + (w.stdout || '') + (w.error ? w.error.message : '')).trim().slice(-300)}`}`); if (w.status !== 0) bad++;
}
process.exit(bad ? 1 : 0);
