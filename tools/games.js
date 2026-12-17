// 上架遊戲總覽：games/ 底下每個 game-* repo 的狀態。
// node tools/games.js          看全部（分支、未提交、未推送、最後一次提交）
// node tools/games.js test     每個都跑 ./run.sh test，有一個失敗就 exit 1
// node tools/games.js check    上架用 repo 的共同規定：私人 repo、沒有金鑰進 git。不合就 exit 1
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '../games'), cmd = process.argv[2] || 'status';
const run = (c, a, cwd) => { const r = spawnSync(c, a, { cwd, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }; };
const git = (d, ...a) => run('git', a, d).out;
const all = fs.existsSync(root) ? fs.readdirSync(root).filter(n => n.startsWith('game-')).sort() : [];
if (!all.length) { console.error('games/ 底下沒有 game-* 專案'); process.exit(1); }
if (!['status', 'test', 'check'].includes(cmd)) { console.error('用法：node tools/games.js [status|test|check]'); process.exit(1); }
let bad = 0;
for (const n of all) {
  let d; try { d = fs.realpathSync(path.join(root, n)); } catch (_) { console.log(`❌ ${n}：捷徑指到不存在的資料夾`); bad++; continue; }
  if (path.resolve(git(d, 'rev-parse', '--show-toplevel')) !== d) { console.log(`❌ ${n}：不是獨立的 git repo`); bad++; continue; }
  if (cmd === 'status') {
    const dirty = git(d, 'status', '--porcelain').split('\n').filter(Boolean).length, ahead = git(d, 'rev-list', '--count', '@{u}..HEAD') || '?';
    console.log(`${n}${d.startsWith(fs.realpathSync(root)) ? '' : '（捷徑）'}\n  ${d}\n  未提交 ${dirty} 檔｜未推送 ${ahead}｜${git(d, 'log', '-1', '--format=%cr｜%s')}`);
  } else if (cmd === 'test') {
    const r = run('./run.sh', ['test'], d); console.log(`${r.ok ? '✅' : '❌'} ${n}`); if (!r.ok) { bad++; console.log((r.out + '\n' + r.err).split('\n').slice(-12).join('\n')); }
  } else {
    const why = [], vis = run('gh', ['repo', 'view', '--json', 'visibility', '-q', '.visibility'], d);
    if (!vis.ok) why.push('查不到 GitHub 狀態'); else if (vis.out !== 'PRIVATE') why.push('repo 不是私人的：' + vis.out);
    const keys = git(d, 'log', '--all', '--format=', '--name-only').split('\n').filter(f => /\.(jks|keystore|p12|pem)$|(^|\/)(key|keystore)\.properties$|service-account.*\.json$|(^|\/)\.env/.test(f));
    if (keys.length) why.push('git 紀錄裡有金鑰類檔案：' + [...new Set(keys)].join('、'));
    console.log(`${why.length ? '❌' : '✅'} ${n}${why.length ? '：' + why.join('；') : ''}`); bad += why.length ? 1 : 0;
  }
}
process.exit(bad ? 1 : 0);
