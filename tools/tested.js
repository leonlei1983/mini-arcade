// 這一版該測的都測完了沒：沒測完不能推到正式版（launch.js 與 play-api.js promote 都會看）
// 使用者 2026-12-27：「app 上架幾天不是重點, 如果過程沒人測試, 30天也沒用 重點在於該做的測試都結束了, 就可以上架」
// 每一版一份 store/tests/v<versionCode>.json：{"items":[{"kind":"自動|模擬器|手機","what":"測什麼","ok":true,"note":"結果或證據"}]}
// kind「手機」由使用者在真手機測，他說過了才填 ok；不用測的填 "skip":"為什麼不用"。三種都至少要有一項
const fs = require('fs'), path = require('path'), KINDS = ['自動', '模擬器', '手機'];

/** 還缺什麼；空的＝都測完了 */
function left(list) {
  if (!Array.isArray(list)) return ['測試清單讀不懂（要有 items）'];
  const out = KINDS.filter(k => !list.some(t => t.kind === k)).map(k => `沒有列「${k}」要測什麼`);
  for (const t of list) {
    if (!KINDS.includes(t.kind) || !t.what) out.push(`這一項寫不完整：${JSON.stringify(t).slice(0, 60)}`);
    else if (!(t.ok === true && t.note) && !t.skip) out.push(`${t.kind}：${t.what}${t.ok === true ? '（沒寫結果）' : ''}`);
  }
  return out;
}
function check(dir, code) {
  const f = path.join(dir, 'store/tests', `v${code}.json`); if (!fs.existsSync(f)) return [`還沒有測試清單：store/tests/v${code}.json`];
  let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return [`store/tests/v${code}.json 不是正確的 JSON`]; }
  return left(j.items);
}
module.exports = { left, check };
