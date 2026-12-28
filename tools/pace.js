// 正式版不要更新太密：距離上次推到正式版不到 14 天就擋（play-api.js promote 會看）
// 使用者 2026-12-28：「我們太頻繁更新 app 好嗎? 用戶會不會覺得一直在更新很煩, 不專業」→ 同意約兩週最多一次，小改動併到下一版
// 新 App 例外：第一次公開後 7 天內還沒什麼使用者，可以快點更新（使用者 2026-12-28：「一開始沒有user的第一週，可以快點上版更新」）
// published.json 的 public＝第一次公開的日期；null＝送出了還沒公開（也不擋）；沒寫＝老 App，照 14 天算。play-status.js 看到公開就自動補日期
// 紀錄在各款 store/published.json：{"版號":"推到正式版的日期"}，promote --go 成功時自動補
// 急著修才可以早：在 store/tests/v<versionCode>.json 加 "urgent": {"kind":"當機|壞掉|安全|期限","note":"實際狀況"}
const fs = require('fs'), path = require('path'), DAYS = 14, FRESH = 7, KINDS = ['當機', '壞掉', '安全', '期限'];
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(`${path.basename(f)} 不是正確的 JSON`); } };
const day = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5), today = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);   // 台灣日期

/** 太早就回傳原因，可以推就回傳空字串 */
function early(published, urgent, now) {
  const p = published || {}, all = Object.entries(p).filter(([k]) => k !== 'public'); if (!all.length) return '';   // 第一次公開
  if (p.public === null || (p.public && day(now) - day(p.public) < FRESH)) return '';   // 新 App 頭一週
  const [code, date] = all.sort((a, b) => day(b[1]) - day(a[1]))[0], n = day(now) - day(date);
  if (!Number.isFinite(n)) return `store/published.json 的日期看不懂：${date}`;
  if (n >= DAYS || (urgent && KINDS.includes(urgent.kind) && urgent.note)) return '';
  return `上一版（${code}）${date} 才推到正式版，過 ${n} 天，滿 ${DAYS} 天再更新；小改動併到下一版。急著修（${KINDS.join('、')}）就在測試清單寫 urgent`;
}
const check = (dir, code, now = today()) => early(read(path.join(dir, 'store/published.json')), (read(path.join(dir, 'store/tests', `v${code}.json`)) || {}).urgent, now);
function record(dir, code, now = today()) { const f = path.join(dir, 'store/published.json'), j = read(f) || { public: null }; j[code] = now; fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n'); }
/** 商店上看得到了：第一次公開的日期補上去 */
function opened(dir, now = today()) { const f = path.join(dir, 'store/published.json'), j = read(f); if (!j || j.public !== null) return false; j.public = now; fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n'); return true; }
module.exports = { early, check, record, opened, today };
