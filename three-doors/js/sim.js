// 古宅三扇門：規則核心（純邏輯，瀏覽器與 node 測試共用）：一關幾道門、選門結果、限時、門牌真假推理、星數、唯一解檢查
(function (root) {
  'use strict';
  const D = root.Doors = root.Doors || {};

  // 門後的東西：安全的三種、危險的四種
  D.SAFE = { gold: 1, sleep: 1, empty: 1 };
  D.HAZARD = { fire: 1, water: 1, monster: 1, pit: 1 };
  // 每種門後面在門外看得到的線索（畫面依此畫；sign 關卡「燈滅了」時看不到）
  D.CLUES = { fire: ['smoke'], water: ['drip'], monster: ['claw', 'growl'], pit: ['wind'], gold: ['glow'], sleep: ['claw', 'zzz'], empty: [] };

  // 門牌：['is', n]「n 號門安全」、['not', n]「n 號門不安全」、['left', n]「安全的門在 n 號左邊」、['right', n]
  D.signTrue = (sg, safe) => sg[0] === 'is' ? safe === sg[1] : sg[0] === 'not' ? safe !== sg[1] : sg[0] === 'left' ? safe < sg[1] : safe > sg[1];
  D.signText = sg => sg[0] === 'is' ? `${sg[1] + 1} 號門安全` : sg[0] === 'not' ? `${sg[1] + 1} 號門不安全` : sg[0] === 'left' ? `安全的門在 ${sg[1] + 1} 號左邊` : `安全的門在 ${sg[1] + 1} 號右邊`;

  // 門牌關：哪些門「可能是安全的」（符合真話數量的規則）；設計好的關卡應該剛好一扇
  D.signCandidates = function (stage) {
    const n = stage.doors.length, out = [];
    for (let s = 0; s < n; s++) {
      const t = stage.doors.filter(d => d.sign && D.signTrue(d.sign, s)).length;
      const ok = stage.truth === 'one' ? t === 1 : stage.truth === 'none' ? t === 0 : t === stage.doors.filter(d => d.sign).length;
      if (ok) out.push(s);
    }
    return out;
  };
  // 線索關：照線索判斷安全的門（安全＝金光、打呼、沒有任何線索）
  D.clueCandidates = stage => stage.doors.map((d, i) => D.SAFE[d.k] ? i : -1).filter(i => i >= 0);

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  // def: { title, time?(每道門的秒數), stages: [{ dark?, truth?, doors: [{k, sign?}] }] }
  // attempt：第幾次挑戰；線索關每次重來會把門的位置洗牌（要看線索，不能背答案）
  D.createLevel = function (def, attempt) {
    const R = rng(1 + (attempt || 0) * 7919 + def.stages.length * 31 + def.title.length);
    const stages = def.stages.map(st => {
      let doors = st.doors.map(d => ({ ...d }));
      if (attempt && !st.dark) for (let i = doors.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [doors[i], doors[j]] = [doors[j], doors[i]]; }
      return { ...st, doors };
    });
    return { def, stages, stage: 0, result: null, picked: -1, outcome: null, t: 0, stageT: 0, timeLeft: def.time || 0, stars: 0, events: [], reason: '' };
  };

  // 選第 i 扇門：回傳 false 表示現在不能選
  D.pick = function (s, i) {
    if (s.result || s.outcome) return false;
    const st = s.stages[s.stage], d = st.doors[i];
    if (!d) return false;
    s.picked = i; s.outcome = d.k;
    const safe = !!D.SAFE[d.k];
    s.events.push({ type: safe ? 'safe' : 'hazard', k: d.k, door: i, stage: s.stage });
    if (!safe) { s.result = 'lose'; s.reason = D.REASON[d.k]; }
    return true;
  };
  D.REASON = { fire: '門後是火！燒成爆炸頭了…', water: '門後淹水，還有鯊魚！', monster: '門後的怪物醒著！嚇死人了…', pit: '門後是個大洞，掉下去了…', timeout: '時間到，地板塌了！' };

  // 選對之後，動畫播完由畫面呼叫：進下一道門或過關
  D.advance = function (s) {
    if (s.result || !s.outcome || !D.SAFE[s.outcome]) return false;
    s.picked = -1; s.outcome = null;
    if (s.stage + 1 >= s.stages.length) {
      s.result = 'win';
      const par = D.par(s.def);
      s.stars = s.t <= par ? 3 : s.t <= par * 2 ? 2 : 1;
      s.events.push({ type: 'win' });
    } else { s.stage++; s.stageT = 0; s.timeLeft = s.def.time || 0; s.events.push({ type: 'next', stage: s.stage }); }
    return true;
  };

  // 三星秒數：線索門每道 4 秒、門牌門每道 10 秒
  D.par = def => def.par || def.stages.reduce((a, st) => a + (st.dark ? 10 : 4), 0);

  // 時間只在「還在想」的時候走
  D.step = function (s, dt) {
    if (s.result || s.outcome) return;
    s.t += dt; s.stageT += dt;
    if (s.def.time) {
      s.timeLeft -= dt;
      if (s.timeLeft <= 0) { s.timeLeft = 0; s.result = 'lose'; s.outcome = 'timeout'; s.reason = D.REASON.timeout; s.events.push({ type: 'hazard', k: 'timeout', door: -1, stage: s.stage }); }
    }
  };

  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
