// mini-arcade 共用存檔模組（localStorage，每款遊戲自己的前綴）
//
// 規則（從 spell-xmas 學到的）：
// - 存檔帶版本號；升級前把整份舊存檔另存 mini-arcade.<prefix>.backup.v<舊版>。
// - 升級只新增欄位、不刪不改（migrate 函式負責補欄位）。
// - 另一個分頁存了「新進度」(rev 變大) → 這頁重新載入，不拿舊資料蓋掉。
//   自動變化用 save({progress:false})，不會讓 rev 變大，兩個分頁不會互相一直重載。
// - 進度碼：exportCode() / importCode()，給使用者手動備份。
//
// 用法：
//   const store = ArcadeSave.open({
//     prefix: 'runner', version: 1,
//     defaults: () => ({ bestLevel: 0, coins: 0 }),
//     migrations: { 2: d => ({ ...d, newField: 0 }) },   // 從 1 升到 2
//   });
//   store.data.coins += 10; store.save();
(function (global) {
  'use strict';
  const NS = 'mini-arcade';
  const DAY = 86400000;

  function readJSON(key) {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; }
    catch (e) { return null; }
  }

  function checksum(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function toBase64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function fromBase64(b64) { return decodeURIComponent(escape(atob(b64))); }

  function open(opts) {
    const { prefix, version, defaults, migrations = {}, onExternalProgress } = opts;
    if (!prefix || !version || !defaults) throw new Error('ArcadeSave.open 需要 prefix、version、defaults');
    const key = `${NS}.${prefix}.save`;
    const now = Date.now();

    let raw = readJSON(key);
    let env;
    if (!raw) {
      env = { v: version, rev: 0, createdAt: now, lastVisit: now, lastBackupRev: 0, lastBackupAt: now, data: defaults() };
    } else {
      env = raw;
      if (env.v < version) {
        // 升級前先整份備份舊檔
        try { localStorage.setItem(`${NS}.${prefix}.backup.v${env.v}`, JSON.stringify(raw)); } catch (e) { /* 空間不足時仍繼續 */ }
        let d = env.data || {};
        for (let to = env.v + 1; to <= version; to++) if (migrations[to]) d = migrations[to](d);
        // 補上新版本預設值裡有、舊檔沒有的欄位（只新增，不覆蓋）
        env.data = Object.assign(defaults(), d);
        env.v = version;
      } else if (env.v > version) {
        // 這頁是舊程式（例如快取），不要動到新版存檔
        console.warn(`[${prefix}] 存檔版本 ${env.v} 比程式 ${version} 新，請重新整理頁面`);
      }
    }
    const daysAway = (now - (env.lastVisit || now)) / DAY;
    env.lastVisit = now;

    const store = {
      key,
      get data() { return env.data; },
      get rev() { return env.rev; },
      daysAway,
      // progress:true 表示是使用者真的有進度（會讓其他分頁重載）
      save({ progress = true } = {}) {
        if (env.v > version) return false;
        const latest = readJSON(key);
        if (latest && latest.rev > env.rev) {
          // 別的分頁已經存了更新的進度：不覆蓋
          reloadFromOther();
          return false;
        }
        if (progress) env.rev += 1;
        try { localStorage.setItem(key, JSON.stringify(env)); return true; }
        catch (e) { console.error('存檔失敗', e); return false; }
      },
      exportCode() {
        const body = toBase64(JSON.stringify({ p: prefix, v: env.v, data: env.data }));
        env.lastBackupRev = env.rev; env.lastBackupAt = Date.now();
        store.save({ progress: false });
        return `MA1-${checksum(body)}-${body}`;
      },
      importCode(code) {
        const m = /^MA1-([0-9a-z]+)-(.+)$/.exec((code || '').trim());
        if (!m || checksum(m[2]) !== m[1]) throw new Error('進度碼不正確');
        const obj = JSON.parse(fromBase64(m[2]));
        if (obj.p !== prefix) throw new Error('這不是這款遊戲的進度碼');
        if (obj.v > version) throw new Error('進度碼比遊戲版本新，請重新整理頁面');
        // 匯入前備份目前的存檔
        try { localStorage.setItem(`${NS}.${prefix}.backup.import`, JSON.stringify(env)); } catch (e) {}
        let d = obj.data;
        for (let to = obj.v + 1; to <= version; to++) if (migrations[to]) d = migrations[to](d);
        env.data = Object.assign(defaults(), d);
        const latest = readJSON(key);
        env.rev = Math.max(env.rev, latest ? latest.rev : 0);
        store.save({ progress: true });
      },
      // 久沒來（7 天）或備份後又累積 20 次進度 → 提醒備份
      needsBackupReminder({ revs = 20, days = 7 } = {}) {
        if (env.rev === 0) return false;
        return (env.rev - (env.lastBackupRev || 0) >= revs) || (daysAway >= days && env.rev > (env.lastBackupRev || 0));
      },
    };

    function reloadFromOther() {
      if (onExternalProgress) onExternalProgress(); else location.reload();
    }

    window.addEventListener('storage', (e) => {
      if (e.key !== key || !e.newValue) return;
      try {
        const other = JSON.parse(e.newValue);
        if (other.rev > env.rev) reloadFromOther();
      } catch (err) { /* 忽略壞資料 */ }
    });

    store.save({ progress: false });
    return store;
  }

  global.ArcadeSave = { open };
})(window);
