// 商店上實際看得到哪一版：node tools/play-status.js　看 games/ 每個 App 的 Google Play 公開頁（套件名讀各款的 build.gradle）
// 只看得到「公開的是哪一版」；審查中或退件要到 Play Console 看。查詢本身失敗才 exit 1
const fs = require('fs'), path = require('path');
const url = id => `https://play.google.com/store/apps/details?id=${id}&hl=zh-TW&gl=TW`;
// 公開頁上的版本：沒公開是 null，公開了但讀不出版號是 '?'
const versionIn = html => (html.match(/\[\[\["(\d+(?:\.\d+)+)"\]\]/) || [])[1] || '?';
const shown = async id => { const r = await fetch(url(id), { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return null; if (r.status !== 200) throw new Error(`${id}：商店回 ${r.status}`); return versionIn(await r.text()); };
module.exports = { shown, versionIn, url };
if (require.main === module) (async () => {
  const root = path.join(__dirname, '../games');
  if (await shown('com.google.android.youtube') === null) throw new Error('連對照用的公開 App 都查不到，這次結果不能信');
  await Promise.all(fs.readdirSync(root).filter(n => /^(app|game)-/.test(n)).sort().map(async n => {
    const g = ['app/build.gradle.kts', 'android/app/build.gradle'].map(f => path.join(root, n, f)).find(f => fs.existsSync(f)), t = g ? fs.readFileSync(g, 'utf8') : '';
    const id = (t.match(/applicationId\s*=?\s*"([^"]+)"/) || [])[1], ver = (t.match(/versionName\s*=?\s*"([^"]+)"/) || [])[1];
    if (!id) return console.log(`－ ${n}：還沒包成 App`);
    const v = await shown(id); if (v !== null && require('./pace.js').opened(path.join(root, n))) console.log(`🎉 ${n}：第一次公開，日期記到 store/published.json（要 commit）；當天做 AdMob 連商店、網站、App 清單`);
    console.log(v === null ? `⏳ ${n}：還沒公開` : v === ver ? `✅ ${n}：${v} 已公開` : `🔄 ${n}：商店上是 ${v}，本機是 ${ver}`);
  }));
})().then(() => process.exit(0), e => { console.error('❌ 查不到：' + e.message); process.exit(1); });
