// 版號三處要一致：version.json、<slug>/index.html 的 ?v= 與 data-v、main.js 的 BUILD
// 不一致時手機會一直抓不到新版（或一直重整）。改版號請用 node tools/bump.js <slug>
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ver = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
global.window = {}; require(path.join(root, 'games.js'));
const games = window.ARCADE_GAMES.filter(g => g.status === 'play');
for (const g of games) {
  const slug = g.slug;
  const v = ver[slug];
  assert.ok(v, `version.json 沒有 ${slug}`);
  const html = fs.readFileSync(path.join(root, slug, 'index.html'), 'utf8');
  assert.ok(html.includes(`src="../shared/update.js?v=${v}" data-slug="${slug}" data-v="${v}"`), `${slug}/index.html 要載入 shared/update.js 且版號是 ${v}`);
  const vs = [...html.matchAll(/\?v=(\d+)/g)].map(m => Number(m[1]));
  assert.ok(vs.every(x => x === v), `${slug}/index.html 的 ?v= 要全部是 ${v}，現在是 ${[...new Set(vs)]}（用 node tools/bump.js ${slug}）`);
  const main = fs.readFileSync(path.join(root, slug, 'js', 'main.js'), 'utf8');
  assert.ok(main.includes(`const BUILD = 'v${v} · `), `${slug}/js/main.js 的 BUILD 要是 v${v}`);
}
console.log(`version：${games.length} 款遊戲版號一致，都會自動檢查新版 ✓`);
