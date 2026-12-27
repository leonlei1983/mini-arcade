// 上架遊戲總覽：games/ 底下每個 game-*、app-* repo 的狀態。
// node tools/games.js          看全部（分支、未提交、未推送、最後一次提交）
// node tools/games.js test     每個都跑 ./run.sh test，有一個失敗就 exit 1
// node tools/games.js check    上架用 repo 的共同規定：私人 repo、沒有金鑰進 git。不合就 exit 1
// node tools/games.js push     mini-arcade（先跑測試，沒過不推）和每個遊戲都推目前分支（使用者 12-24：每次都要 push）。遊戲 repo 要私人、不能有金鑰，不強推；有一個沒推成就 exit 1
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '../games'), cmd = process.argv[2] || 'status';
const run = (c, a, cwd) => { const r = spawnSync(c, a, { cwd, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }; };
const git = (d, ...a) => run('git', a, d).out;
const all = fs.existsSync(root) ? fs.readdirSync(root).filter(n => /^(game|app)-/.test(n)).sort() : [];
if (!all.length) { console.error('games/ 底下沒有 game-* 或 app-* 專案'); process.exit(1); }
if (!['status', 'test', 'check', 'push'].includes(cmd)) { console.error('用法：node tools/games.js [status|test|check|push]'); process.exit(1); }
const problems = (d, isPrivate) => {
  const why = [], vis = run('gh', ['repo', 'view', '--json', 'visibility', '-q', '.visibility'], d);
  if (isPrivate) { if (!vis.ok) why.push('查不到 GitHub 狀態'); else if (vis.out !== 'PRIVATE') why.push('repo 不是私人的：' + vis.out); }
  const keys = git(d, 'log', '--all', '--format=', '--name-only').split('\n').filter(f => /\.(jks|keystore|p12|pem)$|(^|\/)(key|keystore)\.properties$|service-account.*\.json$|(^|\/)\.env/.test(f));
  if (keys.length) why.push('git 紀錄裡有金鑰類檔案：' + [...new Set(keys)].join('、'));
  return why;
};
const push = (n, d, isPrivate) => {
  const why = problems(d, isPrivate), b = git(d, 'branch', '--show-current'), dirty = git(d, 'status', '--porcelain').split('\n').filter(Boolean).length;
  if (!b) why.push('不在任何分支上');
  if (!why.length) { const r = run('git', ['push', '-u', 'origin', b], d); if (!r.ok) why.push('推送失敗：' + r.err.split('\n').slice(-3).join(' ')); else if (git(d, 'ls-remote', 'origin', 'refs/heads/' + b).split('\t')[0] !== git(d, 'rev-parse', 'HEAD')) why.push('推完後遠端版本不一致'); }
  console.log(`${why.length ? '❌' : '✅'} ${n}（${b}）${why.length ? '：' + why.join('；') : '已推送 ' + git(d, 'rev-parse', '--short', 'HEAD')}${dirty ? `｜⚠ 還有 ${dirty} 檔沒提交` : ''}`);
  return why.length ? 1 : 0;
};
// 推 mini-arcade＝更新公開網站，測試沒過不推（12-24 有一次沒擋住）。先同時跑，沒過的再單獨跑一次：量速度的測試會被別的測試搶慢
const QUIET = path.join(__dirname, 'quiet.sh');   // 吃 CPU 的都經過它：全機一次一支、低優先
const testsOk = () => {
  const top = path.join(__dirname, '..'), list = fs.readdirSync(path.join(top, 'tests')).filter(n => n.endsWith('.test.js')).map(n => 'tests/' + n);
  const r = spawnSync(QUIET, ['xargs', '-P', '3', '-I{}', 'sh', '-c', 'node {} >/dev/null 2>&1 || echo {}'], { cwd: top, encoding: 'utf8', input: list.join('\n') + '\n' });
  if (r.status !== 0) { console.log('❌ mini-arcade：測試跑不起來，不推'); return false; }
  const fail = r.stdout.trim().split('\n').filter(Boolean).filter(n => { const x = run('node', [n], top); console.log(x.ok ? `⚠ ${n} 同時跑時沒過，單獨跑有過` : `❌ ${n}：${(x.err.match(/Error.*/) || [''])[0]}`); return !x.ok; });
  if (fail.length) console.log('❌ mini-arcade：測試沒過，不推'); return !fail.length;
};
let bad = cmd === 'push' ? (testsOk() ? push('mini-arcade', path.join(__dirname, '..'), false) : 1) : 0;
// 開發人員網站（公開，app-ads.txt 在這裡），不是遊戲，只跟著推：leilab-apps＝apps.leilab.dev；site＝舊網址 leonlei1983.github.io，換過去前兩份都留著
for (const n of ['leilab-apps', 'site']) { const d = path.join(root, n); if (cmd === 'push' && fs.existsSync(path.join(d, '.git'))) bad += push(n, d, false); }
for (const n of all) {
  let d; try { d = fs.realpathSync(path.join(root, n)); } catch (_) { console.log(`❌ ${n}：捷徑指到不存在的資料夾`); bad++; continue; }
  if (path.resolve(git(d, 'rev-parse', '--show-toplevel')) !== d) { console.log(`❌ ${n}：不是獨立的 git repo`); bad++; continue; }
  if (cmd === 'status') {
    const dirty = git(d, 'status', '--porcelain').split('\n').filter(Boolean).length, ahead = git(d, 'rev-list', '--count', '@{u}..HEAD') || '?';
    console.log(`${n}${d.startsWith(fs.realpathSync(root)) ? '' : '（捷徑）'}\n  ${d}\n  未提交 ${dirty} 檔｜未推送 ${ahead}｜${git(d, 'log', '-1', '--format=%cr｜%s')}`);
  } else if (cmd === 'test') {
    const r = run(QUIET, ['./run.sh', 'test'], d); console.log(`${r.ok ? '✅' : '❌'} ${n}`); if (!r.ok) { bad++; console.log((r.out + '\n' + r.err).split('\n').slice(-12).join('\n')); }
  } else if (cmd === 'push') bad += push(n, d, true);
  else {
    const why = problems(d, true);
    console.log(`${why.length ? '❌' : '✅'} ${n}${why.length ? '：' + why.join('；') : ''}`); bad += why.length ? 1 : 0;
  }
}
process.exit(bad ? 1 : 0);
