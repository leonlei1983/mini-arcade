// 公路小隊：傾斜手機控制（DeviceOrientation）
// - iOS 13+ 要在點擊事件裡呼叫 DeviceOrientationEvent.requestPermission()，而且網頁要是 https。
// - 每次開始／繼續遊戲時以當下的角度當「正中間」（calibrate），玩家用自己舒服的角度拿手機。
// - 直式看左右傾斜（gamma）；橫式改看 beta，並依螢幕方向修正正負號。
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  const RANGE_DEG = 22;   // 傾斜 ±22 度就到路的邊緣

  function createTilt() {
    let enabled = false, raw = null, zero = 0, value = 0, gotEvent = false;

    function screenAngle() {
      const a = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
      return ((a % 360) + 360) % 360;
    }

    function onOrient(e) {
      if (e.gamma == null && e.beta == null) return;
      gotEvent = true;
      const ang = screenAngle();
      let v;
      if (ang === 90) v = -(e.beta || 0);
      else if (ang === 270) v = (e.beta || 0);
      else v = e.gamma || 0;
      raw = v;
    }

    function supported() { return typeof window.DeviceOrientationEvent !== 'undefined'; }

    // 必須在使用者點擊的事件裡呼叫
    async function enable() {
      if (!supported()) throw new Error('這個瀏覽器不支援傾斜偵測');
      const DOE = window.DeviceOrientationEvent;
      if (typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') throw new Error('沒有取得傾斜權限（可以到瀏覽器設定裡允許「動作與方向」）');
      }
      if (!enabled) window.addEventListener('deviceorientation', onOrient);
      enabled = true;
      return true;
    }

    function disable() {
      window.removeEventListener('deviceorientation', onOrient);
      enabled = false; raw = null; gotEvent = false;
    }

    function calibrate() { if (raw != null) zero = raw; value = 0; }

    // 回傳 -1..1（左到右），沒有資料回傳 null
    function read(dt) {
      if (!enabled || raw == null) return null;
      const t = Math.max(-1, Math.min(1, (raw - zero) / RANGE_DEG));
      value += (t - value) * Math.min(1, dt * 12);   // 平滑，避免手抖
      return value;
    }

    return { enable, disable, calibrate, read, supported, get enabled() { return enabled; }, get receiving() { return gotEvent; } };
  }

  R.createTilt = createTilt;
})(window);
