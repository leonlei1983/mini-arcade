// launch.js 的結果轉成 hub「產品」頁的格式
const assert = require('assert'), { product } = require('../tools/product-status.js');
const base = { name: 'app-x', title: '測試', links: {}, rank: 1, next: '', who: '', task: null };
// 送審中：線上舊版、新版在審
assert.deepStrictEqual(product({ ...base, stage: '審查中', online: '1.0.1', local: '1.0.2', who: '外部', next: '審查中，等 Google' }),
  { id: 'app-x', name: '測試', kind: 'App', stage: 'review', online: '1.0.1', working: '1.0.2', waiting: 'external', next: '等 Google 審查新版' });
// 已公開、沒有新版：不給 working、不給 waiting
assert.deepStrictEqual(product({ ...base, name: 'game-x', stage: '已上線', online: '2.0', local: '2.0', rank: 3, next: '這一版已公開，沒有待辦' }), { id: 'game-x', name: '測試', kind: '遊戲', stage: 'live', online: '2.0' });
// 先停著、等使用者：有單才標等你
const held = { ...base, stage: '先停著', online: null, local: '0.1.0', who: '使用者', rank: 2, next: '先停著：等使用者手機試 0.1.0' };
assert.strictEqual(product(held).waiting, undefined); assert.strictEqual(product(held).hold, '等使用者手機試 0.1.0');
const asked = product({ ...held, task: 'T-1' }); assert.strictEqual(asked.waiting, 'user'); assert.strictEqual(asked.ref, 'T-1');
// 太長的下一步要截短
assert([...product({ ...held, next: '先停著：' + '字'.repeat(200) }).hold].length <= 80);
console.log('✅ product-status：轉成產品頁格式');
