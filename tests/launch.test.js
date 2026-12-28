// 上架檢查：字數、圖片尺寸會不會擋
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { listing, images, forever, wordy } = require('../tools/launch.js');
const md = (n, s, f) => `# 文案\n<!-- 待補 -->\n**應用程式名稱**（30 字內）\n${n}\n\n**簡短說明**\n${s}\n\n**完整說明**\n${f}\n`;
assert.deepStrictEqual(listing(md('候鳥鐘', '簡短', '第一行\n\n◆ 第二行')), []);
assert.strictEqual(listing(md('字'.repeat(31), '短'.repeat(80), '長'.repeat(4001))).length, 2);
assert.strictEqual(listing('').length, 3); assert(listing(md('名', '', '長')).includes('簡短說明沒寫')); assert(listing(md('名', '待補', '長')).includes('還有「待補」'));
assert(listing(md('中', '短', '長') + '\n## English\n**App name**\n' + 'a'.repeat(31)).length === 1, '每種語言都要查');
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'launch-')), png = (n, w, h) => { const b = Buffer.alloc(30); b.write('\x89PNG', 0, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); fs.writeFileSync(path.join(d, n), b); };
assert.strictEqual(images(d).length, 3); png('icon-512.png', 512, 512); png('feature-zh.png', 1024, 500); png('shot-1.png', 1080, 1920); png('shot-2.png', 1080, 1920);
assert.deepStrictEqual(images(d), []); png('shot-2.png', 100, 1920); assert.strictEqual(images(d).length, 1); assert.strictEqual(images('/沒有這裡').length, 3);
assert.strictEqual(forever('Dim("買一次，永久使用。")\n買一次，永久沒有廣告\nBuy once, ad-free forever').length, 3, '付費說明不承諾永久');
assert.deepStrictEqual(forever('買一次就沒有廣告，不用再付\n金幣可以升級永久強化\nfun deleteForever(paths)'), [], '沒承諾永久的、遊戲裡的強化、程式名稱不算');
console.log('launch ok');

// 授權頁只列有規定要附的
assert.deepStrictEqual(wordy([{ title: 'A', license: 'MIT', libs: ['a:b'] }]), []);
assert.deepStrictEqual(wordy([{ title: 'G', license: 'Android SDK License（不是開源）', libs: ['g:x'] }, { title: 'A', license: 'MIT', libs: ['a:b 1.2.3'] }]), ['G', 'A 的版本號']);
console.log('授權清單檢查 ok');
