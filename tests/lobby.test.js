// 大廳檢查：node tests/lobby.test.js
// 使用者 12-12：「大廳遊戲入口都需要有截圖，這樣比較知道是什麼遊戲」→ 能玩的遊戲一定要有封面圖，沒有就擋。
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
globalThis.window = {};
require(path.join(ROOT, 'games.js'));
const games = globalThis.window.ARCADE_GAMES;

let n = 0;
for (const g of games) {
  assert.ok(g.slug && g.title && g.desc, `games.js 每筆要有 slug、title、desc：${JSON.stringify(g)}`);
  assert.ok(fs.existsSync(path.join(ROOT, g.slug, 'index.html')), `${g.slug}/index.html 不存在`);
  if (g.status === 'store') {
    assert.ok(/^https:\/\/play\.google\.com\/store\/apps\/details\?id=dev\.leilab\./.test(g.store || ''), `${g.slug} 要填 store（Google Play 網址）`);
    assert.ok(fs.readFileSync(path.join(ROOT, g.slug, 'index.html'), 'utf8').includes(g.store) && !fs.existsSync(path.join(ROOT, g.slug, 'js')), `${g.slug} 已上架：網頁版程式要拿掉，index.html 只留指路`);
  }
  if (g.status !== 'soon') {
    assert.ok(g.cover, `${g.slug} 沒有封面（games.js 的 cover）。用 node tools/shoot-covers.js ${g.slug} 截一張`);
    const file = path.join(ROOT, g.cover.split('?')[0]);
    assert.ok(fs.existsSync(file), `${g.slug} 的封面 ${g.cover} 不存在`);
    assert.ok(fs.statSync(file).size > 5000, `${g.cover} 太小，可能截壞了`);
    assert.ok(fs.statSync(file).size < 400000, `${g.cover} 太大（大廳要快），請降低品質或尺寸`);
  }
  n++;
}
console.log(`lobby：${n} 款遊戲，能玩的都有封面 ✓`);

// 大廳要每次抓最新的 games.js（不然手機會暫存舊清單、看不到新遊戲）
{
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  require('assert').ok(!/<script src="games\.js">/.test(html) && html.includes("games.js?t=' + Date.now()"), '大廳 index.html 要用 games.js?t=時間 載入遊戲清單');
  console.log('lobby：遊戲清單每次抓最新 ✓');
}

