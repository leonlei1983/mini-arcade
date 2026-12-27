// 吃 CPU 的指令一次只跑一支：兩支同時叫，時間不能重疊；結果碼照傳；裡面再叫一次不會卡住
const cp = require('child_process'), path = require('path'), os = require('os'), fs = require('fs'), assert = require('assert');
const Q = path.join(__dirname, '../tools/quiet.sh'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiet-'));
const env = { ...process.env, QUIET_LOCK: path.join(dir, 'lock'), QUIET_IN: '', LANES: '' };
const job = 'const a=Date.now();setTimeout(()=>console.log(JSON.stringify([a,Date.now(),process.env.LANES,require("os").getPriority()])),300)';
const run = () => new Promise((ok, no) => cp.execFile(Q, [process.execPath, '-e', job], { env }, (e, o) => e ? no(e) : ok(JSON.parse(o))));
(async () => {
  const [a, b] = (await Promise.all([run(), run()])).sort((x, y) => x[0] - y[0]);
  assert(b[0] >= a[1], '兩支重疊了'); assert.strictEqual(a[2], '3'); assert(a[3] >= 19);
  assert.strictEqual(cp.spawnSync(Q, ['/bin/sh', '-c', 'exit 3'], { env }).status, 3);
  assert.strictEqual(cp.spawnSync(Q, [Q, '/bin/echo', 'hi'], { env, timeout: 5000 }).stdout.toString(), 'hi\n');
  console.log('quiet.test.js 通過');
})().catch(e => { console.error(e); process.exit(1); });
