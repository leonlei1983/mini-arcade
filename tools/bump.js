// 升一款遊戲的版號：index.html 所有 ?v=、main.js 的 BUILD、version.json 一起改
// 用法：node tools/bump.js <slug>       例：node tools/bump.js jelly-shop
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const slug = process.argv[2];
if (!slug || !fs.existsSync(path.join(root, slug, 'index.html'))) { console.error('用法：node tools/bump.js <slug>（要有 <slug>/index.html）'); process.exit(1); }

const vPath = path.join(root, 'version.json');
const ver = JSON.parse(fs.readFileSync(vPath, 'utf8'));
const next = (ver[slug] || 0) + 1;
ver[slug] = next;

const html = path.join(root, slug, 'index.html');
fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace(/\?v=\d+/g, '?v=' + next).replace(/data-v="\d+"/, 'data-v="' + next + '"'));

const main = path.join(root, slug, 'js', 'main.js');
const today = new Date().toISOString().slice(0, 10);
const src = fs.readFileSync(main, 'utf8');
if (!/const BUILD = 'v\d+ · [\d-]+';/.test(src)) { console.error(main + ' 找不到 BUILD'); process.exit(1); }
fs.writeFileSync(main, src.replace(/const BUILD = 'v\d+ · [\d-]+';/, `const BUILD = 'v${next} · ${today}';`));

fs.writeFileSync(vPath, JSON.stringify(ver, null, 2) + '\n');
console.log(`${slug} → v${next}`);
