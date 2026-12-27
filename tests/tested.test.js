// 沒測完不能上架（tools/tested.js）
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { left, check } = require('../tools/tested.js');
const all = [{ kind: '自動', what: '全部測試', ok: true, note: '1910 過' }, { kind: '模擬器', what: '混淆版走一遍', ok: true, note: '沒當機' }, { kind: '手機', what: '搬回家', ok: true, note: '使用者 12-28 說可以' }];
assert.deepStrictEqual(left(all), []);
assert.deepStrictEqual(left(all.slice(0, 2)), ['沒有列「手機」要測什麼']);
assert.strictEqual(left([...all, { kind: '手機', what: '換機' }]).length, 1);
assert.strictEqual(left([...all, { kind: '手機', what: '換機', skip: '這版沒動到' }]).length, 0);
assert.match(left([...all, { kind: '手機', what: '換機', ok: true }])[0], /沒寫結果/);
assert.strictEqual(left(undefined).length, 1); assert.strictEqual(left([]).length, 3);
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tested-')); assert.match(check(d, 40)[0], /還沒有測試清單/);
fs.mkdirSync(path.join(d, 'store/tests'), { recursive: true }); fs.writeFileSync(path.join(d, 'store/tests/v40.json'), '{'); assert.match(check(d, 40)[0], /不是正確/);
fs.writeFileSync(path.join(d, 'store/tests/v40.json'), JSON.stringify({ items: all })); assert.deepStrictEqual(check(d, 40), []);
for (const f of ['launch.js', 'play-api.js']) assert(fs.readFileSync(path.join(__dirname, '../tools', f), 'utf8').includes("require('./tested.js').check("), `${f} 要擋沒測完的版本`);
console.log('✅ tested：沒測完不能推到正式版');
