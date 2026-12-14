// 授權條件：素材標記要求「顯示來源」（attribution）的，遊戲頁面要真的有；BGM 都要有 usage 標記且可商用
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = {}; require(path.join(root, 'games.js'));
let n = 0;
for (const g of window.ARCADE_GAMES.filter(x => x.status === 'play')) {
  const lab = path.join(root, g.slug, 'audio', 'bgm.mp3.usage.json');
  if (!fs.existsSync(path.join(root, g.slug, 'audio', 'bgm.mp3'))) continue;
  assert.ok(fs.existsSync(lab), `${g.slug}/audio/bgm.mp3 沒有 usage 標記`);
  const u = JSON.parse(fs.readFileSync(lab, 'utf8'));
  assert.strictEqual(u.usage, 'commercial', `${g.slug} 的 BGM 不是可商用`);
  const html = fs.readFileSync(path.join(root, g.slug, 'index.html'), 'utf8');
  for (const c of u.usage_conditions || []) {
    if (c.type !== 'attribution') continue;
    const url = (c.text.match(/https?:\/\/[A-Za-z0-9.\/_-]+/) || [])[0];
    assert.ok(url, `${g.slug}：attribution 條件裡找不到網址`);
    assert.ok(html.includes(url.replace(/^https?:\/\//, '')), `${g.slug}/index.html 要顯示來源並連到 ${url}（授權條件）`);
    n++;
  }
}
console.log(`license：BGM 都可商用，${n} 款遊戲的來源標示都有放 ✓`);
