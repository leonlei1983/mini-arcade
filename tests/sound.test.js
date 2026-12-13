// 聲音防爆音：三款遊戲都要走 shared/sound.js，且音效在聲音系統沒運作時不排（使用者 12-13：「沒有聲音，然後又突然爆音」）
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = {}; require(path.join(root, 'games.js'));
const games = window.ARCADE_GAMES.filter(g => g.status === 'play');
for (const g of games) {
  const a = fs.readFileSync(path.join(root, g.slug, 'js', 'audio.js'), 'utf8');
  assert.ok(a.includes('root.ArcadeSound.create('), `${g.slug}/js/audio.js 要用 shared/sound.js（ArcadeSound.create）`);
  assert.ok(!/new \(?AC\)?\(|new AudioContext/.test(a), `${g.slug}/js/audio.js 不要自己開 AudioContext`);
  const guards = a.split("\n").filter(l => /if \(!ctx \|\| muted\b/.test(l) && /return;/.test(l));
  assert.ok(guards.length && guards.every(s => s.includes('snd.live()')), `${g.slug}/js/audio.js 排音效前要檢查 snd.live()`);
  const h = fs.readFileSync(path.join(root, g.slug, 'index.html'), 'utf8');
  const i = h.indexOf('../shared/sound.js'), j = h.indexOf('js/audio.js');
  assert.ok(i > 0 && i < j, `${g.slug}/index.html 要在 audio.js 之前載入 shared/sound.js`);
}
console.log(`sound：${games.length} 款遊戲都走共用聲音核心（暫停時不排音效、壓縮器）✓`);
