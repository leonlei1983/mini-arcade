// 語法檢查：每款遊戲、shared/ 的 js 都要能被 node 解析（只在瀏覽器載入的檔，打錯一個括號整款遊戲就開不了）
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const files = [];
for (const d of fs.readdirSync(root)) {
  if (d.startsWith('.') || ['node_modules', 'refs', 'docs', 'tests', 'tools'].includes(d)) continue;
  const js = path.join(root, d, 'js'), sh = d === 'shared' ? path.join(root, d) : null;
  for (const dir of [js, sh]) if (dir && fs.existsSync(dir) && fs.statSync(dir).isDirectory())
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) files.push(path.join(dir, f));
}
let bad = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { bad++; console.error('✗', path.relative(root, f), '\n', String(e.stderr).split('\n').slice(0, 5).join('\n')); }
}
if (bad) process.exit(1);
console.log(`syntax：${files.length} 個 js 檔都能解析 ✓`);
