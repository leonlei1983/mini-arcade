// 「我的 App 清單」頁（使用者的 claude.ai 私人頁）：從 launch.js 的現況產生，內容不用手寫
// node tools/app-list.js                 產生 .run/app-list/index.html；跟上次發佈的一樣就說不用發
// node tools/app-list.js published       發佈完記下來（launch.js 靠它知道清單有沒有過期）
// 每款自己的字寫在該款 docs/launch.json：pay（收費方式）、asks（等使用者做的事，做完就拿掉）
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, '.run/app-list'), memo = path.join(out, 'published.json');
const STEPS = ['開發', '手機試用', '內部測試', '審查', '公開'];
const read = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 檢查項目的名字是寫給流程看的，給使用者看的換成白話
const PLAIN = [[/^商店頁放上去了/, '更新商店頁的說明和截圖'], [/^正式版檔案/, '打包正式版'], [/^(商店文字|商店圖|隱私權政策|包成 App)/, '開發中'], [/^後台問卷/, '填 Google 後台的問卷'], [/^這一版放到內部測試/, '上傳到內部測試'], [/^該測的都測完/, '把該測的測完'], [/^說「發佈」/, '說「發佈」就送審'], [/^開發人員網站/, '更新官網和廣告後台']];
const plain = s => (PLAIN.find(([re]) => re.test(s)) || [, s])[1];
/** launch.js --json 的一筆＋該款 launch.json → 清單上的一列 */
function entry(j, notes = {}) {
  const at = j.online ? 4 : j.stage === '審查中' ? 3 : j.stage === '測試' ? 2 : j.local ? 1 : 0, you = s => s.replace(/【使用者】/g, '').replace(/使用者/g, '你');
  const next = j.stage === '審查中' ? `${j.local} 已送審，通過後自動公開` : plain(you(j.next.replace(/^(先停著：|下一步：)/, '')));
  const ver = j.online ? `線上 ${j.online}${j.local && j.local !== j.online ? `，新版 ${j.local}` : ''}` : j.local || '還沒包成 App';
  return { id: j.name, name: j.title, kind: j.name.startsWith('game-') ? '遊戲' : '工具', at, hold: j.rank === 2, ver, pay: notes.pay || '收費還沒定', who: { 使用者: '等你', 外部: '等 Google', agent: '我來做' }[j.who] || '', next, url: (j.links || {}).商店 || '', asks: notes.asks || [] };
}
const old = () => JSON.parse(read(memo) || '{"apps":{}}').apps;
/** 這一列跟上次發佈的一不一樣 */
const stale = e => JSON.stringify(old()[e.id]) !== JSON.stringify(e);
const notesOf = n => JSON.parse(read(path.join(root, 'games', n, 'docs/launch.json')) || '{}');
const HOW = '「我的 App 清單」還是舊的：node tools/app-list.js → 發佈 .run/app-list/index.html 到原來那頁 → node tools/app-list.js published';

function page(list, icon, now) {
  const n = k => list.filter(k).length, sum = [[n(e => e.at === 4), '已公開'], [n(e => e.at < 4 && !e.hold), '準備中'], [n(e => e.hold), '先停著']].filter(([c]) => c).map(([c, t]) => `${c} 款${t}`).join('、');
  const row = e => `<section class="app${e.hold ? ' hold' : ''}">${icon(e.id) ? `<img class="icon" src="${icon(e.id)}" alt="">` : `<span class="icon none" aria-hidden="true">${esc([...e.name][0])}</span>`}<div><h3>${e.url ? `<a href="${esc(e.url)}">${esc(e.name)}</a>` : esc(e.name)}</h3><p class="meta">${e.kind}｜${esc(e.ver)}<br>${esc(e.pay)}</p></div><ol class="track">${STEPS.map((s, i) => `<li class="${i < e.at ? 'done' : i === e.at ? 'now' : ''}"${i === e.at ? ' aria-current="step"' : ''}>${s}</li>`).join('')}</ol><p class="next">${e.who ? `<span class="who${e.who === '等你' ? ' you' : ''}">${e.who}</span>` : ''}${esc(e.next)}</p></section>`;
  const asks = list.flatMap(e => e.asks.map(a => `<li><b>${esc(e.name)}</b><span>${esc(a)}</span></li>`)).join('\n');
  return read(path.join(__dirname, 'app-list.html')).replace('{{SUM}}', () => `${list.length} 款：${sum}。更新於 ${now}。`).replace('{{APPS}}', () => list.map(row).join('\n')).replace('{{ASKS}}', () => asks || '<li><span>目前沒有</span></li>');
}
module.exports = { entry, plain, stale, notesOf, page, HOW };
if (require.main !== module) return;

if (process.argv[2] === 'published') { fs.copyFileSync(path.join(out, 'next.json'), memo); console.log('✅ 記下來了'); process.exit(0); }
fs.mkdirSync(out, { recursive: true });
const names = fs.readdirSync(path.join(root, 'games')).filter(n => /^(app|game)-/.test(n)).sort(), list = [];
for (const n of names) {
  let j = null; try { j = JSON.parse(spawnSync('node', [path.join(__dirname, 'launch.js'), n, '--json'], { encoding: 'utf8', timeout: 90000 }).stdout); } catch (_) { }
  if (!j || !j.known) { console.error(`❌ ${n}：查不到現況，不產生（免得把錯的發出去）`); process.exit(1); }
  list.push(entry(j, notesOf(n)));
}
list.sort((a, b) => a.hold - b.hold || b.at - a.at || a.id.localeCompare(b.id));
const icon = id => { const f = path.join(root, 'games', id, 'store/out/icon-512.png'), t = path.join(out, id + '.jpg'); return fs.existsSync(f) && spawnSync('sips', ['-Z', '144', '-s', 'format', 'jpeg', f, '--out', t]).status === 0 ? 'data:image/jpeg;base64,' + fs.readFileSync(t).toString('base64') : ''; };
fs.writeFileSync(path.join(out, 'index.html'), page(list, icon, new Date().toLocaleString('zh-TW', { hour12: false, dateStyle: 'short', timeStyle: 'short' })));
const apps = Object.fromEntries(list.map(e => [e.id, e])); fs.writeFileSync(path.join(out, 'next.json'), JSON.stringify({ apps }));
const diff = list.filter(stale).map(e => e.name), gone = Object.keys(old()).filter(k => !apps[k]);
console.log(diff.length || gone.length ? `要發佈（有變：${[...diff, ...gone].join('、')}）：${path.join(out, 'index.html')}` : '✅ 跟上次發佈的一樣，不用發');
