// 開發人員網站產生器：內部註記不能公開、看不懂的寫法要擋、沒經使用者同意的政策不能產生（只用暫存資料夾）
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const g = fs.mkdtempSync(path.join(os.tmpdir(), 'app-site-')); process.env.APP_SITE_GAMES = g;
const T = require('../tools/app-site.js'), d = path.join(g, 'game-x/docs'); fs.mkdirSync(d, { recursive: true });
const site = { slug: 'x', title: '測試', en: 'X', desc: '說明', package: 'dev.leilab.x', icon: 'i.png', published: false, approved: '2026-12-24' };
const ok = '內部註記 /Users/me 不公開\n\n---\n\n# 測試 隱私權政策\n\n生效日期：2026 年 12 月 24 日\n聯絡信箱：leilab.dev@gmail.com\n\n## 1. 資料\n- 見 https://policies.google.com/x\n\n---\n\n# X Privacy\n\nEffective date: December 24, 2026\n';
const put = (s, p) => { fs.writeFileSync(path.join(d, 'site.json'), JSON.stringify(s)); fs.writeFileSync(path.join(d, 'privacy-policy.md'), p); };
put(site, ok);
let f = T.files(T.load()), h = f['privacy/x/index.html'];
assert.ok(h.includes('<li>見 <a href="https://policies.google.com/x">') && h.includes('<h2>1. 資料</h2>') && h.includes('Effective date'));
assert.ok(!h.includes('內部註記') && !h.includes('/Users/'), '--- 以上的內部註記被公開了');
assert.ok(!f['index.html'].includes('測試'), '還沒上架的不能出現在首頁');
put({ ...site, published: true }, ok); assert.throws(() => T.load(), /兩張 shots/);
put({ ...site, published: true, shots: ['a.png', 'b.png'] }, ok); f = T.files(T.load()); assert.ok(f['index.html'].includes('/privacy/x/') && f['index.html'].includes('/img/x-2.jpg'));
assert.ok(!f['privacy/x/index.html'].includes('cloudflareinsights'), '隱私權頁不放訪客統計');
// policyRef：下一版政策的草稿不能先公開
const git = (...a) => require('child_process').execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { stdio: 'pipe' });
git('init', '-q', '-b', 'main'); git('add', 'privacy-policy.md'); git('commit', '-q', '-m', 'x');
put({ ...site, policyRef: 'main' }, ok.replace('- 見', '- 草稿')); assert.ok(!T.files(T.load())['privacy/x/index.html'].includes('草稿'));
const bad = (s, p, re) => { put(s, p); assert.throws(() => T.files(T.load()), re); };
bad({ ...site, approved: undefined }, ok, /缺 approved/);
bad(site, ok.replace('- 見', '- **見**'), /不支援的寫法/);
bad(site, ok.replace('## 1. 資料', '## 1. 資料\n\n放在 /Users/me'), /內部字樣/);
bad(site, ok.replace('## 1. 資料', '## 1. 資料\n\n寄到 someone@example.com'), /不是公開信箱/);
bad(site, ok.replace(/\n---\n\n# X[\s\S]*/, ''), /剛好兩段/);
bad(site, ok.replace(/生效日期.*\n/, ''), /缺生效日期/);
console.log('✓ 開發人員網站產生器');
