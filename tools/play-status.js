// 上架狀態：node tools/play-status.js　看 games/ 每款的 Google Play 公開頁開了沒（套件名讀各款的 capacitor.config.json）
// 只看得到「公開了沒」；審查中或退件要到 Play Console 看。查詢本身失敗才 exit 1
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../games'), url = id => `https://play.google.com/store/apps/details?id=${id}&hl=zh-TW`;
const get = async id => (await fetch(url(id), { signal: AbortSignal.timeout(20000) })).status;
(async () => {
  if (await get('com.google.android.youtube') !== 200) throw new Error('連對照用的公開 App 都查不到，這次結果不能信');
  for (const n of fs.readdirSync(root).filter(n => n.startsWith('game-')).sort()) {
    const f = path.join(root, n, 'capacitor.config.json');
    if (!fs.existsSync(f)) { console.log(`－ ${n}：還沒包成 App`); continue; }
    const id = JSON.parse(fs.readFileSync(f, 'utf8')).appId, s = await get(id);
    if (s !== 200 && s !== 404) throw new Error(`${n}：商店回 ${s}`);
    console.log(s === 200 ? `✅ ${n}：已公開 ${url(id)}` : `⏳ ${n}：還沒公開`);
  }
})().catch(e => { console.error('❌ 查不到：' + e.message); process.exit(1); });
