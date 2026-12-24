// 工作目錄保持整齊（使用者 2026-12-24：「整理好你的工作目錄, 檔案結構不要亂」）
// 根目錄只能有：大廳的遊戲資料夾（games.js 的 slug）＋下面列的固定項目。多出來的先想清楚放哪，不要直接加進名單
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const slugs = [...fs.readFileSync(path.join(root, 'games.js'), 'utf8').matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map(m => m[1]);
assert.ok(slugs.length >= 12, '讀不到 games.js 的遊戲清單');
const fixed = [
  'index.html', 'games.js', 'version.json', 'README.md', 'CLAUDE.md', // 大廳與說明
  'shared', 'tests', 'tools', 'docs', // 共用程式、測試、工具、設計文件與預覽
  'games', // 準備上架的遊戲（各自的私人 repo）
  'refs', // 別人的參考素材，不放自己的截圖或音樂
  '_to-delete', // 等使用者刪的東西，全部集中在這裡
  'lantern-march', // 萬燈行，還沒搬進 games/；搬完把這行拿掉
];
const extra = fs.readdirSync(root).filter(n => !n.startsWith('.') && !fixed.includes(n) && !slugs.includes(n));
assert.deepStrictEqual(extra, [], '根目錄有不該在這裡的東西：' + extra.join('、'));
console.log('✓ 根目錄整齊');
