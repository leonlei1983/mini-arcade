// 商店頁比對與後台問卷清單（tools/store-page.js）、App 清單（tools/app-list.js），不連網
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { local, diff, apply, formsLeft, CONTACT } = require('../tools/store-page.js'), { entry, page } = require('../tools/app-list.js');
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'page-')); fs.mkdirSync(path.join(d, 'docs')); fs.mkdirSync(path.join(d, 'store/out'), { recursive: true });
fs.writeFileSync(path.join(d, 'docs/store-listing.md'), '# 文案\n<!-- 註 -->\n## 繁體中文（zh-TW）\n**應用程式名稱**（30）\n名\n\n**簡短說明**\n短\n\n**完整說明**\n一\n\n二\n## English (en-US)\n**App name**\nN\n**Short description**\nS\n**Full description**\nF\n');
for (const n of ['icon-512.png', 'feature-zh.png', 'feature-en.png', 'shot-2.png', 'shot-1.png']) fs.writeFileSync(path.join(d, 'store/out', n), n);
const want = local(d); assert.deepStrictEqual(Object.keys(want), ['zh-TW', 'en-US']); assert.strictEqual(want['zh-TW'].text.fullDescription, '一\n\n二'); assert(want['en-US'].images.featureGraphic[0].endsWith('feature-en.png'));
const img = n => ({ sha256: crypto.createHash('sha256').update(n).digest('hex') });
const back = { details: { ...CONTACT, defaultLanguage: 'zh-TW' }, 'listings/zh-TW': { title: '名', shortDescription: '短', fullDescription: '一\r\n\r\n二 ' }, 'listings/en-US': { title: 'N', shortDescription: 'S', fullDescription: 'F' }, 'listings/zh-TW/icon': { images: [img('icon-512.png')] }, 'listings/zh-TW/featureGraphic': { images: [img('feature-zh.png')] }, 'listings/zh-TW/phoneScreenshots': { images: [img('shot-1.png'), img('shot-2.png')] } };
const names = async b => (await diff(want, async u => b[u] || null)).map(c => c.what);
(async () => {
  assert.deepStrictEqual(await names(back), [], '換行、行尾空白、別的語言沿用預設圖都不算差');
  assert.deepStrictEqual(await names({ ...back, 'listings/zh-TW/phoneScreenshots': { images: [img('shot-2.png'), img('shot-1.png')] } }), [], '只差順序不算');
  const empty = await diff(want, async () => null); assert(empty.some(c => c.what === 'zh-TW 截圖沒放') && empty.some(c => c.what === '聯絡信箱沒填'));
  const did = []; await apply(want, [{ lang: 'zh-TW', kind: 'phoneScreenshots' }], { put: async u => did.push('put ' + u), del: async u => did.push('del ' + u), upload: async (u, b) => did.push(String(b)) });
  assert.deepStrictEqual(did, ['del listings/zh-TW/phoneScreenshots', 'shot-1.png', 'shot-2.png'], '只動不一樣的那一種，照順序放');
  const m = '<uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE" />\n<uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" tools:node="remove" />';
  assert(formsLeft(m, null).includes('所有檔案存取權') && !formsLeft(m, null).includes('查看所有 App') && formsLeft(m, {}).includes('內容分級'));
  assert(!formsLeft(m, { 內容分級: '2026-12-27' }).includes('內容分級')); assert.deepStrictEqual(formsLeft(m, '2026-12-27'), []);
  const j = { name: 'app-x', title: '甲<', rank: 1, stage: '審查中', online: '1.0', local: '1.1', who: '外部', next: '審查中，等 Google', links: {} }, e = entry(j, { asks: ['試一下'] });
  assert.strictEqual(e.at, 4); assert.strictEqual(e.ver, '線上 1.0，新版 1.1'); assert(/已送審/.test(e.next));
  assert.strictEqual(entry({ ...j, online: null, stage: '準備中', next: '下一步：【使用者】說「發佈」後推到正式版' }).next, '說「發佈」就送審');
  const html = page([e], () => '', '今天'); assert(html.includes('甲&lt;') && html.includes('試一下') && !html.includes('{{'));
  console.log('✅ store-page、app-list');
})().catch(x => { console.error(x); process.exit(1); });
