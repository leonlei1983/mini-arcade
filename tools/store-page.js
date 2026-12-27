// 商店頁（名稱、說明、圖、聯絡方式）：本機 docs/store-listing.md、store/out 跟 Google Play 後台差在哪；play-api.js listing 與 launch.js 用
// 語言看標題括號裡的代碼（例「## English (en-US)」），沒寫就是 zh-TW；feature-<語言開頭>.png 配那個語言，截圖與圖示各語言共用
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const CONTACT = { contactEmail: 'leilab.dev@gmail.com', contactWebsite: 'https://apps.leilab.dev' };
const HEAD = [['title', /^\*\*(應用程式名稱|App name)\*\*/], ['shortDescription', /^\*\*(簡短說明|Short description)\*\*/], ['fullDescription', /^\*\*(完整說明|Full description)\*\*/]];
const NAME = { title: '名稱', shortDescription: '簡短說明', fullDescription: '完整說明', icon: '圖示', featureGraphic: '主題圖', phoneScreenshots: '截圖', contactEmail: '聯絡信箱', contactWebsite: '網站' };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const same = t => (t || '').replace(/\r\n/g, '\n').split('\n').map(s => s.trimEnd()).join('\n').trim();

/** 本機要放上去的樣子：{ 語言: { text:{…}, images:{ 種類:[檔案] } } } */
function local(dir) {
  const md = fs.readFileSync(path.join(dir, 'docs/store-listing.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), out = {}, pics = path.join(dir, 'store/out'); let lang = 'zh-TW';
  for (const part of md.split(/^(?=\*\*|## )/m)) {
    const code = part.startsWith('## ') && (part.split('\n')[0].match(/[（(]([a-z]{2}-[A-Z]{2})[）)]/) || [])[1]; if (code) lang = code;
    for (const [k, re] of HEAD) if (re.test(part)) ((out[lang] = out[lang] || { text: {}, images: {} }).text[k] = same(part.split('\n').slice(1).join('\n')));
  }
  const list = fs.existsSync(pics) ? fs.readdirSync(pics).sort() : [], at = n => path.join(pics, n);
  for (const l in out) out[l].images = { icon: list.filter(n => n === 'icon-512.png').map(at), featureGraphic: list.filter(n => n === `feature-${l.slice(0, 2)}.png`).map(at), phoneScreenshots: list.filter(n => /^shot.*\.png$/.test(n)).map(at) };
  return out;
}
/** get(網址尾巴) 回後台現況（沒有就回 null）；回傳每一處不一樣：{ lang, kind, what } */
async function diff(want, get) {
  const out = [], now = (await get('details')) || {};
  for (const k in CONTACT) if (same(now[k]) !== CONTACT[k]) out.push({ kind: k, what: `${NAME[k]}${now[k] ? '不一樣' : '沒填'}` });
  await Promise.all(Object.entries(want).map(async ([lang, w]) => {
    const l = await get(`listings/${lang}`);
    for (const k in w.text) if (!l || same(l[k]) !== w.text[k]) out.push({ lang, kind: k, what: `${lang} ${NAME[k]}${l && l[k] ? '不一樣' : '沒填'}` });
    await Promise.all(Object.entries(w.images).map(async ([k, files]) => {
      const have = l ? ((await get(`listings/${lang}/${k}`)) || {}).images || [] : [];
      if (!have.length && now.defaultLanguage && lang !== now.defaultLanguage) return; // 沒放就沿用預設語言的
      const miss = files.filter(f => !have.some(i => i.sha256 === sha(f))).length; // 只差順序不算
      if (miss || have.length !== files.length) out.push({ lang, kind: k, what: `${lang} ${NAME[k]}${have.length ? `不一樣（後台 ${have.length} 張、本機 ${files.length} 張，${miss} 張要換）` : '沒放'}` });
    }));
  }));
  return out.sort((a, b) => a.what.localeCompare(b.what));
}
/** 照 diff 的結果改；只動不一樣的 */
async function apply(want, changes, { put, del, upload }) {
  if (changes.some(c => CONTACT[c.kind])) await put('details', CONTACT, 'PATCH');
  for (const lang in want) {
    const mine = changes.filter(c => c.lang === lang); if (mine.some(c => c.kind in want[lang].text)) await put(`listings/${lang}`, { language: lang, ...want[lang].text }, 'PATCH');
    for (const c of mine.filter(c => c.kind in want[lang].images)) { await del(`listings/${lang}/${c.kind}`); for (const f of want[lang].images[c.kind]) await upload(`listings/${lang}/${c.kind}`, fs.readFileSync(f)); }
  }
}

// 後台要人填、API 查不到的：每一款都要的，加上用到某個權限才要的
const BASE = ['隱私權政策', '廣告', '登入詳細資料', '內容分級', '目標對象', '資料安全性', '廣告 ID', '政府', '金融', '健康', 'AI 素材聲明', '應用程式類別', '測試人員名單', '發布國家'];
const BY_PERMISSION = { MANAGE_EXTERNAL_STORAGE: '所有檔案存取權', REQUEST_INSTALL_PACKAGES: '安裝套件權限', FOREGROUND_SERVICE_MEDIA_PLAYBACK: '前景服務（附示範影片）', FOREGROUND_SERVICE_DATA_SYNC: '前景服務（附示範影片）', FOREGROUND_SERVICE_SPECIAL_USE: '前景服務（附示範影片）', FOREGROUND_SERVICE_SYSTEM_EXEMPTED: '前景服務（附示範影片）', USE_FULL_SCREEN_INTENT: '全螢幕通知', USE_EXACT_ALARM: '精確鬧鐘', QUERY_ALL_PACKAGES: '查看所有 App', READ_MEDIA_IMAGES: '相片和影片權限', READ_MEDIA_VIDEO: '相片和影片權限', ACCESS_BACKGROUND_LOCATION: '背景定位' };
/** forms：舊款寫一個日期＝全部填過；新款寫 {"內容分級":"2026-12-27",…} */
function formsLeft(manifest, forms) {
  if (typeof forms === 'string' && forms) return [];
  const used = [...manifest.matchAll(/<uses-permission\b[^>]*?android\.permission\.([A-Z_]+)"[^>]*>/g)].filter(m => !/tools:node="remove"/.test(m[0])).map(m => m[1]);
  return [...new Set([...BASE, ...used.map(p => BY_PERMISSION[p]).filter(Boolean)])].filter(k => !(forms && forms[k]));
}
module.exports = { local, diff, apply, formsLeft, CONTACT };
