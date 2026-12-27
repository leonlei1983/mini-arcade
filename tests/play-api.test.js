// 推到正式版前的條件檢查（tools/play-api.js 的 planPromote），不連網
const assert = require('assert'), { planPromote, uploaded } = require('../tools/play-api.js');
const notes = [{ language: 'zh-TW', text: '說明' }];
const rel = (code, more) => ({ name: `0.${code}.0`, versionCodes: [String(code)], status: 'completed', releaseNotes: notes, ...more });
const T = (inner, prod) => [{ track: 'internal', releases: inner }, { track: 'production', releases: prod }];
const p = planPromote(T([rel(31)], [rel(30)]), '31');
assert.deepStrictEqual(p, { from: 30, track: 'production', releases: [rel(31)] });
assert.strictEqual(planPromote([{ track: 'internal', releases: [rel(1)] }], '1').from, 0);
assert.throws(() => planPromote(T([rel(30)], [rel(30)]), '31'), /內部測試裡沒有/);
assert.throws(() => planPromote(T([rel(31, { status: 'draft' })], [rel(30)]), '31'), /內部測試裡沒有/);
assert.throws(() => planPromote(T([rel(30)], [rel(30)]), '30'), /正式版已經是/);
assert.throws(() => planPromote(T([rel(9)], [rel(30)]), '9'), /正式版已經是/);
assert.throws(() => planPromote(T([rel(31)], [rel(30), rel(29, { status: 'inProgress' })]), '31'), /還沒結束/);
assert.throws(() => planPromote(T([rel(31, { releaseNotes: [] })], [rel(30)]), '31'), /沒有版本說明/);
assert.throws(() => planPromote(T([rel(31, { versionCodes: ['31', '32'] })], [rel(30)]), '31'), /不只一個/);
assert.strictEqual(uploaded([]), false); assert.strictEqual(uploaded(undefined), false);
assert.strictEqual(uploaded([{ track: 'internal', releases: [{ status: 'draft' }] }, { track: 'production' }]), false);
assert.strictEqual(uploaded(T([rel(1)], [])), true);
console.log('✅ play-api：推到正式版的條件檢查');
