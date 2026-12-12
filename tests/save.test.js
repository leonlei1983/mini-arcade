// shared/save.js 測試：node tests/save.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'shared', 'save.js'), 'utf8');

// 兩個「分頁」共用同一份 storage
function makeWorld() {
  const store = new Map();
  const tabs = [];
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem(k, v) {
      store.set(k, String(v));
      // 模擬瀏覽器：通知「其他」分頁
      for (const t of tabs) if (t !== localStorage._writer) t.fire({ key: k, newValue: String(v) });
    },
    _writer: null,
  };
  function newTab() {
    const listeners = [];
    const tab = { reloads: 0, fire: e => listeners.forEach(fn => fn(e)) };
    const win = {
      addEventListener: (type, fn) => { if (type === 'storage') listeners.push(fn); },
    };
    const ls = new Proxy(localStorage, {
      get(t, p) {
        if (p === 'setItem') return (k, v) => { t._writer = tab; t.setItem(k, v); t._writer = null; };
        return t[p];
      },
    });
    const ctx = {
      window: win, localStorage: ls, console,
      location: { reload: () => { tab.reloads++; } },
      btoa: s => Buffer.from(s, 'binary').toString('base64'),
      atob: s => Buffer.from(s, 'base64').toString('binary'),
      unescape, escape, encodeURIComponent, decodeURIComponent, Date, JSON, Object, Math,
    };
    vm.createContext(ctx);
    vm.runInContext(src.replace('})(window);', '})(window); this.ArcadeSave = window.ArcadeSave;'), ctx);
    tab.ArcadeSave = ctx.ArcadeSave;
    tabs.push(tab);
    return tab;
  }
  return { store, newTab };
}

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('  ✓', name); }

console.log('save.js');

test('新存檔用預設值，save 會增加 rev', () => {
  const w = makeWorld(); const t = w.newTab();
  const s = t.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ coins: 0 }) });
  assert.strictEqual(s.data.coins, 0);
  s.data.coins = 5; s.save();
  assert.strictEqual(JSON.parse(w.store.get('mini-arcade.g.save')).data.coins, 5);
  assert.strictEqual(s.rev, 1);
});

test('升級：先備份舊檔，只新增欄位不改舊值', () => {
  const w = makeWorld(); const t = w.newTab();
  const s1 = t.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ coins: 0 }) });
  s1.data.coins = 7; s1.save();
  const t2 = w.newTab();
  const s2 = t2.ArcadeSave.open({
    prefix: 'g', version: 2, defaults: () => ({ coins: 0, gems: 0 }),
    migrations: { 2: d => ({ ...d, gems: 3 }) },
  });
  assert.strictEqual(s2.data.coins, 7);
  assert.strictEqual(s2.data.gems, 3);
  const backup = JSON.parse(w.store.get('mini-arcade.g.backup.v1'));
  assert.strictEqual(backup.v, 1);
  assert.strictEqual(backup.data.coins, 7);
});

test('另一分頁存了新進度：這頁重載，不蓋掉', () => {
  const w = makeWorld();
  const a = w.newTab(); const b = w.newTab();
  const sa = a.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ coins: 0 }) });
  const sb = b.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ coins: 0 }) });
  sa.data.coins = 10; sa.save();
  assert.strictEqual(b.reloads, 1, 'B 應該重載');
  sb.data.coins = 1; const ok = sb.save();
  assert.strictEqual(ok, false, 'B 舊資料不能存');
  assert.strictEqual(JSON.parse(w.store.get('mini-arcade.g.save')).data.coins, 10);
});

test('自動變化 (progress:false) 不讓別的分頁重載', () => {
  const w = makeWorld();
  const a = w.newTab(); const b = w.newTab();
  const sa = a.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ hunger: 0 }) });
  b.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ hunger: 0 }) });
  sa.data.hunger = 3; sa.save({ progress: false });
  assert.strictEqual(b.reloads, 0);
});

test('進度碼：匯出再匯入還原，錯碼報錯', () => {
  const w = makeWorld(); const t = w.newTab();
  const s = t.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ coins: 0, name: '' }) });
  s.data.coins = 42; s.data.name = '小隊長'; s.save();
  const code = s.exportCode();
  s.data.coins = 0; s.data.name = ''; s.save();
  s.importCode(code);
  assert.strictEqual(s.data.coins, 42);
  assert.strictEqual(s.data.name, '小隊長');
  assert.throws(() => s.importCode(code.slice(0, -3) + 'xyz'));
  const other = t.ArcadeSave.open({ prefix: 'h', version: 1, defaults: () => ({}) });
  assert.throws(() => other.importCode(code), /這款遊戲/);
});

test('備份提醒：進度累積夠多才提醒，匯出後歸零', () => {
  const w = makeWorld(); const t = w.newTab();
  const s = t.ArcadeSave.open({ prefix: 'g', version: 1, defaults: () => ({ n: 0 }) });
  for (let i = 0; i < 19; i++) s.save();
  assert.strictEqual(s.needsBackupReminder(), false);
  s.save();
  assert.strictEqual(s.needsBackupReminder(), true);
  s.exportCode();
  assert.strictEqual(s.needsBackupReminder(), false);
});

console.log(`save.js：${passed} 項通過`);
