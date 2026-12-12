// 自動檢查新版（所有遊戲共用）
// 手機瀏覽器會把 GitHub Pages 的頁面暫存最多 10 分鐘，打開時可能還是舊版。
// 做法：每款遊戲的 index.html 用 <script src="../shared/update.js?v=N" data-slug="<slug>" data-v="N"> 載入本檔；
// 本檔不經快取讀 ../version.json，裡面的版號比頁面新，就換到「網址加 ?v=新版號」的頁面（網址不同，瀏覽器就會重抓）。
// 版號一律用 `node tools/bump.js <slug>` 改，tests/version.test.js 會檢查三處一致。
(function () {
  const me = document.currentScript;
  if (!me || location.protocol === 'file:') return;   // 本機開檔不檢查
  const slug = me.dataset.slug, cur = Number(me.dataset.v);
  function check() {
    fetch('../version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(j => {
        const latest = j && Number(j[slug]);
        if (!latest || latest <= cur) return;
        const key = 'mini-arcade.update.' + slug + '.' + latest;   // 同一版只跳一次，避免一直重整
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
        location.replace(location.pathname + '?v=' + latest + location.hash);
      })
      .catch(() => {});   // 沒網路就算了，照玩舊版
  }
  check();
  // 從背景切回來時也查一次（手機常把分頁放著好幾天）
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
})();
