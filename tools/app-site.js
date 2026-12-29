// 開發人員網站 https://apps.leilab.dev ：首頁與每款 App 的隱私權政策都由這支產生，不要手改 games/leilab-apps 裡的 html
// node tools/app-site.js build   讀每款 repo 的 docs/site.json＋docs/privacy-policy.md，寫進 games/leilab-apps（不會推，推用 games.js push）
// node tools/app-site.js check   本機有沒有漏產生、線上內容是否一致、https；另外列出 Play 商店頁填的網址對不對
// docs/site.json：{ slug, title, en, desc, package, icon（repo 內 png 路徑）, published（true 才出現在首頁）, approved（使用者同意公開政策的日期） }
// 選填 shots：[兩張直式截圖路徑]，首頁用；policyRef：線上該放哪個 git 版本的政策（例 "main"，下一版在別的分支先改了政策時用）
// 首頁的樣式與圖放 tools/app-site/；訪客統計是 Cloudflare Web Analytics，只放首頁，看數字到 Cloudflare 後台
// docs/privacy-policy.md：第一條「---」以上是內部註記，不會公開；以下公開。寫法只收 # ## - 和一般段落
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const SITE = 'https://apps.leilab.dev', MAIL = 'leilab.dev@gmail.com';
const games = process.env.APP_SITE_GAMES || path.join(__dirname, '../games'), out = path.join(games, 'leilab-apps');
const HOME = path.join(__dirname, 'app-site'), STAT = '4cb2ed9bb337437aadf51b69f2f821c7'; // STAT：Cloudflare 給這個網站的識別碼，會公開在網頁裡，不是密碼
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const die = m => { throw new Error(m); };

const CSS = `:root{--bg:#fbe9e6;--card:#fff;--ink:#2b2030;--dim:#6b5a68;--btn:#2b2030;--on:#fff;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#1d161f;--card:#2c2230;--ink:#f7edf2;--dim:#c0aebb;--btn:#f7edf2;--on:#2b2030}}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--ink);font:17px/1.6 system-ui,"PingFang TC","Noto Sans TC",sans-serif;padding:clamp(36px,9vw,88px) 20px 48px;overflow-wrap:anywhere}
main,footer{max-width:680px;margin:auto}
h1{font-size:clamp(34px,8vw,52px);line-height:1.15}
h1+p{color:var(--dim);margin:8px 0 34px}
article{background:var(--card);border-radius:26px;padding:22px;display:flex;gap:20px;align-items:flex-start;margin-bottom:18px}
article img{width:104px;height:104px;border-radius:24px;flex:none}
h2{font-size:23px;line-height:1.35}
.en{color:var(--dim);font-size:15px}
article p{margin-top:8px}
.go{display:inline-block;margin-top:14px;margin-right:14px;background:var(--btn);color:var(--on);text-decoration:none;font-weight:700;border-radius:14px;padding:11px 18px}
.more{display:inline-block;padding:11px 0}
a{color:inherit}a:focus-visible{outline:3px solid #e2557a;outline-offset:3px}
footer{margin-top:40px;color:var(--dim)}
.doc section{background:var(--card);border-radius:26px;padding:clamp(20px,5vw,36px);margin-top:18px}
.doc h1{font-size:clamp(25px,6vw,34px)}.doc h1+p{margin:10px 0 18px}
.doc h2{font-size:19px;margin:26px 0 8px}.doc ul{padding-left:1.2em}.doc li{margin:6px 0}.doc p{margin:10px 0}
@media (max-width:480px){article{flex-direction:column}}
`;
const page = (title, desc, icon, body, cls = '') => `<!DOCTYPE html>
<!-- 由 mini-arcade 的 tools/app-site.js 產生，不要手改 -->
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${icon ? `<link rel="icon" href="${icon}">\n` : ''}<link rel="stylesheet" href="/style.css">
</head><body${cls && ` class="${cls}"`}>
${body}
<footer>聯絡 Contact：<a href="mailto:${MAIL}">${MAIL}</a></footer>
</body></html>
`;

// 只收簡單寫法；看不懂的直接擋，不要把 ** 或表格原樣公開出去
function render(md, where) {
  const link = s => esc(s).replace(/https?:\/\/[^\s<，。）]+/g, u => `<a href="${u}">${u}</a>`);
  let h = '', list = false, para = [];
  const flush = () => { if (para.length) h += `<p>${para.join('<br>')}</p>\n`; para = []; if (list) h += '</ul>\n'; list = false; };
  for (const line of md.trim().split('\n')) {
    const t = line.trimEnd();
    if (/\*\*|`|\]\(|^\s*\||^\s*\d+\. |^###|<|^\s+-/.test(t)) die(`${where} 有不支援的寫法：${t.slice(0, 60)}`);
    if (!t) flush();
    else if (/^##? /.test(t)) { flush(); const n = t.startsWith('## ') ? 2 : 1; h += `<h${n}>${esc(t.slice(n + 1))}</h${n}>\n`; }
    else if (t.startsWith('- ')) { if (para.length) flush(); if (!list) h += '<ul>\n'; list = true; h += `<li>${link(t.slice(2))}</li>\n`; }
    else { if (list) flush(); para.push(link(t)); }
  }
  flush(); return h;
}

function policy(file, ref) {
  let raw;
  if (ref) { const r = spawnSync('git', ['-C', path.dirname(file), 'show', `${ref}:./${path.basename(file)}`], { encoding: 'utf8' }); if (r.status !== 0) die(`${file} 讀不到 ${ref} 版本`); raw = r.stdout; } else raw = fs.readFileSync(file, 'utf8');
  const all = raw.split(/^---$/m).slice(1).map(s => s.trim()).filter(Boolean);
  if (all.length !== 2) die(`${file}：第一條 --- 之後要剛好兩段（中文、英文），現在 ${all.length} 段`);
  const text = all.join('\n');
  for (const [re, why] of [[/\/Users\/|workspace|TODO|待補|pm note/i, '內部字樣'], [/docs\.google\.com\/document\/d\/(?!e\/)/, 'Google 文件的編輯連結']]) if (re.test(text)) die(`${file} 公開段落裡有${why}`);
  for (const m of text.match(/[\w.+-]+@[\w.-]+\.\w+/g) || []) if (m !== MAIL) die(`${file} 有不是公開信箱的地址（不印出來）`);
  if (!/^生效日期：\d{4} 年 \d{1,2} 月 \d{1,2} 日$/m.test(all[0]) || !/^Effective date: /m.test(all[1])) die(`${file} 缺生效日期（中文與英文都要）`);
  if (!text.includes(MAIL)) die(`${file} 沒寫聯絡信箱`);
  return all;
}

function load() {
  const apps = fs.readdirSync(games).filter(n => /^(game|app)-/.test(n)).sort().map(n => [n, path.join(games, n)]).filter(([, d]) => fs.existsSync(path.join(d, 'docs/site.json'))).map(([n, d]) => {
    const a = JSON.parse(fs.readFileSync(path.join(d, 'docs/site.json'), 'utf8'));
    for (const k of ['slug', 'title', 'en', 'desc', 'package', 'icon', 'approved']) if (!a[k]) die(`${n}/docs/site.json 缺 ${k}${k === 'approved' ? '（使用者看過並同意公開政策的日期，例 2026-12-24）' : ''}`);
    if (!/^[a-z0-9-]+$/.test(a.slug) || !/^dev\.leilab\.[a-z0-9]+$/.test(a.package) || !/^\d{4}-\d\d-\d\d$/.test(a.approved)) die(`${n}/docs/site.json 的 slug、package 或 approved 格式不對`);
    if (a.published && (!Array.isArray(a.shots) || a.shots.length !== 2)) die(`${n}/docs/site.json 公開後要有兩張 shots（首頁截圖）`);
    return { ...a, dir: d, parts: policy(path.join(d, 'docs/privacy-policy.md'), a.policyRef) };
  });
  if (!apps.length) die('沒有任何一款有 docs/site.json');
  if (new Set(apps.map(a => a.slug)).size !== apps.length) die('slug 重複');
  return apps;
}

const play = a => `https://play.google.com/store/apps/details?id=${a.package}`;
const LINE = '做自己每天會用的工具，和幾分鐘就能玩一局的遊戲。';
const home = shown => `<!DOCTYPE html>
<!-- 由 mini-arcade 的 tools/app-site.js 產生，不要手改 -->
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LeiLab｜手機小遊戲與工具</title>
<meta name="description" content="${LINE}">
<meta property="og:title" content="LeiLab"><meta property="og:description" content="${LINE}"><meta property="og:image" content="${SITE}/img/hero.jpg"><meta property="og:url" content="${SITE}/">
<link rel="icon" href="/img/leilab.png">
<link rel="stylesheet" href="/home.css">
</head><body>
<header><img src="/img/hero.jpg" alt="" width="1920" height="1080"><div class="wrap"><h1>LeiLab</h1><p>${LINE.replace('，', '，<br>')}</p></div></header>
<main class="wrap">
${shown.map(a => { const [name, tag] = a.title.split('：'); return `<section class="app"><div>
<div class="name"><img src="/img/${a.slug}.png" alt="" width="76" height="76"><div><h2>${esc(name)}</h2><div class="en" lang="en">${esc(a.en)}</div></div></div>
${tag ? `<p class="tag">${esc(tag)}</p>\n` : ''}<p class="desc">${esc(a.desc)}</p>
<div class="act"><a class="go" href="${play(a)}">在 Google Play 下載</a><a class="more" href="/privacy/${a.slug}/">隱私權政策</a></div>
</div><div class="shots">${[1, 2].map(i => `<img src="/img/${a.slug}-${i}.jpg" alt="${esc(name)}的畫面" width="420" height="747" loading="lazy">`).join('')}</div></section>`; }).join('\n')}
<section class="about"><img src="/img/leilab.png" alt="LeiLab 的標誌：竹林裡戴斗笠、圍紅圍巾的旅人背影" width="150" height="150"><div><h2>一個人的工作室</h2><p>這裡的 App 都是自己想用、想玩才做的。不用註冊，打開就能用。</p></div></section>
</main>
<footer><div class="wrap"><span>用起來有問題，或想要什麼功能，寫信給我：<a href="mailto:${MAIL}">${MAIL}</a></span>${STAT && '<span>這個首頁用 Cloudflare 統計瀏覽次數。</span>'}</div></footer>
${STAT && `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${STAT}"}'></script>\n`}</body></html>
`;
function files(apps) {
  const f = { 'style.css': CSS }, shown = apps.filter(a => a.published);
  f['home.css'] = fs.readFileSync(path.join(HOME, 'home.css'), 'utf8');
  f['index.html'] = home(shown);
  for (const a of apps) f[`privacy/${a.slug}/index.html`] = page(a.parts[0].split('\n')[0].replace(/^# /, ''), `${a.title}的隱私權政策`, `/img/${a.slug}.png`, `<main>
<a href="/">LeiLab</a>　<a href="#en" lang="en">English</a>
<section>
${render(a.parts[0], a.slug)}</section>
<section id="en" lang="en">
${render(a.parts[1], a.slug)}</section>
</main>`, 'doc');
  return f;
}

function build(apps) {
  if (!fs.existsSync(path.join(out, 'CNAME')) || !fs.existsSync(path.join(out, 'app-ads.txt'))) die('games/leilab-apps 少了 CNAME 或 app-ads.txt，先查清楚再產生');
  for (const [n, s] of Object.entries(files(apps))) { const p = path.join(out, n), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (old === s) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); console.log(`${old === null ? '新增' : '更新'} ${n}`); }
  fs.mkdirSync(path.join(out, 'img'), { recursive: true });
  for (const a of apps) { const p = path.join(out, 'img', a.slug + '.png'); if (fs.existsSync(p)) continue; const r = spawnSync('sips', ['-Z', '256', path.join(a.dir, a.icon), '--out', p]); if (r.status !== 0 || !fs.existsSync(p)) die(`${a.slug} 圖示轉不出來：${a.icon}`); console.log(`新增 img/${a.slug}.png（換圖示時先把舊的搬走再 build）`); }
  for (const n of ['hero.jpg', 'leilab.png']) fs.copyFileSync(path.join(HOME, n), path.join(out, 'img', n));
  for (const a of apps.filter(a => a.published)) a.shots.forEach((src, i) => { const p = path.join(out, 'img', `${a.slug}-${i + 1}.jpg`); if (fs.existsSync(p)) return; const r = spawnSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84', '--resampleWidth', '420', path.join(a.dir, src), '--out', p]); if (r.status !== 0 || !fs.existsSync(p)) die(`${a.slug} 截圖轉不出來：${src}`); console.log(`新增 img/${a.slug}-${i + 1}.jpg（換截圖時先把舊的搬走再 build）`); });
  console.log(`✅ ${apps.length} 款。看過畫面後在 games/leilab-apps 提交，再 node tools/games.js push，約 1 分鐘後跑 check`);
}

async function check(apps) {
  let bad = 0; const say = (ok, m) => { console.log(`${ok ? '✅' : '❌'} ${m}`); if (!ok) bad++; };
  const get = (u, o) => fetch(u, { signal: AbortSignal.timeout(20000), ...o });
  const want = { ...files(apps), 'app-ads.txt': fs.readFileSync(path.join(out, 'app-ads.txt'), 'utf8') };
  const stale = Object.entries(want).filter(([n, s]) => !fs.existsSync(path.join(out, n)) || fs.readFileSync(path.join(out, n), 'utf8') !== s).map(([n]) => n);
  say(!stale.length, stale.length ? `還沒產生：${stale.join('、')}（先跑 build）` : '本機網站是最新的');
  await Promise.all(Object.entries(want).map(async ([n, s]) => {
    const u = `${SITE}/${n.replace(/index\.html$/, '')}`;
    try { const r = await get(`${u}?t=${Date.now()}`, { cache: 'no-store' }), t = await r.text(); say(r.status === 200 && t === s, `${u}${r.status !== 200 ? ` 回 ${r.status}` : t === s ? '' : ' 內容跟本機不同（還沒推，或 GitHub 還在更新）'}`); } catch (e) { say(false, `${u} 連不上：${(e.cause && e.cause.code) || e.message}`); }
  }));
  try { const r = await get(`http://${SITE.slice(8)}/app-ads.txt`, { redirect: 'manual' }); say(r.status === 301 && (r.headers.get('location') || '').startsWith(SITE), 'http 會轉到 https'); } catch (e) { say(false, 'http 連不上'); }
  // 商店頁的資料要等 Play Console 改完才會變，沒改好只提醒，不算網站壞
  for (const a of apps.filter(a => a.published)) {
    try {
      const r = await get(play(a) + '&hl=zh-TW'), t = await r.text();
      if (r.status !== 200) { say(false, `${a.slug} 標了 published，但商店頁回 ${r.status}`); continue; }
      const host = SITE.slice(8), has = p => new RegExp(host.replace(/\./g, '\\.') + p).test(t);
      console.log(has('/?["\\\\&]') ? `✅ ${a.slug} 商店頁的網站是 ${SITE}` : `⏳ ${a.slug} 商店頁的網站還不是 ${SITE}（Play Console → 商店設定）`);
      console.log(has(`/privacy/${a.slug}/`) ? `✅ ${a.slug} 商店頁的隱私權政策是新網址` : `⏳ ${a.slug} 商店頁的隱私權政策還不是 ${SITE}/privacy/${a.slug}/（Play Console → 應用程式內容）`);
    } catch (e) { console.log(`⏳ ${a.slug} 商店頁查不到：${e.message}`); }
  }
  return bad ? 1 : 0;
}

module.exports = { render, policy, files, load };
if (require.main === module) (async () => {
  const cmd = process.argv[2];
  if (!['build', 'check'].includes(cmd)) die('用法：node tools/app-site.js build｜check');
  const apps = load(); process.exitCode = cmd === 'build' ? (build(apps), 0) : await check(apps);
})().catch(e => { console.error('❌ ' + e.message); process.exit(1); });
