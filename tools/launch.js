// 上架走到哪、下一步誰做：每次都從檔案、線上網站、Google Play 現況算出來，不靠記憶
// node tools/launch.js                                       總表：每款一行（本機版、Google Play 版、下一步），要處理的排前面；查不到才 exit 1
// node tools/launch.js <app-alarm|game-white-cell…>            不改任何東西；還有缺就 exit 1
// node tools/launch.js <資料夾> --offline                     不連網，只查檔案
// node tools/launch.js <資料夾> build                         打包正式版：先查環境、開源套件、有沒有沒提交的檔、這一版是不是已經在 Play，全過才打包。打包一律走這裡
// 網頁後台才做得到、程式查不到的步驟（問卷、商品），做完在該款 docs/launch.json 記日期：{"forms":{"內容分級":"2026-12-27",…},"product":"…"}（每款要填哪些由 store-page.js 照權限算）；沒有內購寫 "product":"none"；先停著的寫 "hold":"原因"；"title"＝顯示的名字、"task"＝pm 編號、"who"＝自己指定等誰；"pay"、"asks" 給 app-list.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), QUIET = path.join(__dirname, 'quiet.sh');
const SITE = 'https://apps.leilab.dev';
const read = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';

// 文案：「**應用程式名稱**」之類的標題下一行起，到下一個 ** 標題或 ## 為止
function listing(md) {
  const text = md.replace(/<!--[\s\S]*?-->/g, ''), limits = [['名稱', /^\*\*(應用程式名稱|App name)\*\*/, 30], ['簡短說明', /^\*\*(簡短說明|Short description)\*\*/, 80], ['完整說明', /^\*\*(完整說明|Full description)\*\*/, 4000]], bad = [];
  for (const [name, re, max] of limits) {
    const parts = text.split(/^(?=\*\*|## )/m).filter(s => re.test(s)).map(s => s.split('\n').slice(1).join('\n').trim());
    if (!parts.length || parts.some(s => !s)) bad.push(`${name}沒寫`);
    for (const s of parts) if ([...s].length > max) bad.push(`${name} ${[...s].length} 字，上限 ${max}`);
  }
  if (/TODO|待補/.test(text)) bad.push('還有「待補」'); return bad;
}
const pngSize = f => { const b = fs.readFileSync(f); return b.length > 24 && b.toString('latin1', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : [0, 0]; };
function images(dir) {
  const list = fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => n.endsWith('.png')) : [], bad = [], at = n => pngSize(path.join(dir, n));
  if (!list.includes('icon-512.png') || String(at('icon-512.png')) !== '512,512') bad.push('圖示要 store/out/icon-512.png（512×512）');
  const feature = list.filter(n => n.startsWith('feature')); if (!feature.length || feature.some(n => String(at(n)) !== '1024,500')) bad.push('主題圖要 feature*.png（1024×500）');
  const shots = list.filter(n => n.startsWith('shot')); if (shots.length < 2 || shots.length > 8) bad.push(`截圖要 2～8 張，現在 ${shots.length} 張`);
  for (const n of shots) { const [w, h] = at(n), a = Math.min(w, h), b = Math.max(w, h); if (a < 320 || b > 3840 || b > a * 2.3) bad.push(`${n} 尺寸 ${w}×${h} 不合`); }
  return bad;
}
// 免廣告、完整版只說「買一次就好，不用再付」，不承諾永久（使用者 2026-12-28：「把「永久」改成「買一次」」「請在流程上修改文字, 就是免廣告的描述」）；同一行有買賣或廣告的字才算，遊戲裡的永久強化不管
const forever = text => text.split('\n').map(t => t.trim()).filter(t => /永久|永遠|終身|終生|一輩子|forever|lifetime|permanent/i.test(t) && /買|購|付費|完整版|廣告|purchase|\bbuy|\bads?\b|full version/i.test(t));
// 授權清單裡沒規定要寫的：不是開源的 SDK、版本號
function wordy(list) { return list.flatMap(e => /不是開源/.test(e.license) ? [e.title] : (e.libs || []).some(l => /[ :]\d+\.\d/.test(l)) ? [`${e.title} 的版本號`] : []); }
module.exports = { listing, images, forever, wordy };
if (require.main !== module) return;

// 總表：每款各開一個查詢，同時最多 6 個
async function table() {
  const root = path.join(__dirname, '../games'), todo = fs.readdirSync(root).filter(n => /^(app|game)-/.test(n)).sort(), rows = [];
  const one = n => new Promise(done => { let out = ''; const c = require('child_process').spawn('node', [__filename, n, '--json']); c.stdout.on('data', d => out += d); c.on('close', () => { let r; try { r = JSON.parse(out); } catch (_) { r = { rank: 0, name: n, next: '⚠ 這款查不到，單獨跑一次看原因', failed: true }; } rows.push(r); done(); }); });
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(todo.shift()); }));
  rows.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  for (const r of rows) console.log(`${['⚠', '▶', '⏸', '✅'][r.rank]} ${r.name}｜本機 ${r.ver || '－'}｜${r.live || '還沒上架'}${r.dirty ? `｜${r.dirty} 檔沒提交` : ''}｜${r.next}`);
  console.log(`共 ${rows.length} 款：要處理 ${rows.filter(r => r.rank < 2).length}、先停著 ${rows.filter(r => r.rank === 2).length}、已公開沒事 ${rows.filter(r => r.rank === 3).length}`);
  const list = require('./app-list.js'), late = rows.filter(r => r.known && list.stale(list.entry(r, list.notesOf(r.name)))); if (late.length) console.log(`❌ ${late.map(r => r.title).join('、')}有變，${list.HOW}`);
  process.exit(late.length || rows.some(r => r.failed) ? 1 : 0);
}

(async () => {
  if (process.argv.length === 2) return table();
  const [name, flag] = process.argv.slice(2), offline = flag === '--offline', build = flag === 'build', dir = path.join(__dirname, '../games', name || '');
  if (!/^(app|game)-[a-z0-9-]+$/.test(name || '') || !fs.existsSync(dir) || (flag && !offline && !build && flag !== '--json')) { console.error('用法：node tools/launch.js <games 底下的資料夾> [build|--offline|--json]，不帶參數看總表'); process.exit(1); }
  const run = (c, a) => { const r = spawnSync(c, a, { cwd: dir, encoding: 'utf8' }); return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() }; };
  const online = async u => { if (offline) return null; try { return (await fetch(u, { signal: AbortSignal.timeout(20000) })).status === 200; } catch (_) { return false; } };
  const steps = [], add = (ok, what, how = '') => steps.push([ok, what, how]);
  const site = JSON.parse(read(path.join(dir, 'docs/site.json')) || '{}'), notes = JSON.parse(read(path.join(dir, 'docs/launch.json')) || '{}');
  const gradle = read(path.join(dir, 'app/build.gradle.kts')) || read(path.join(dir, 'android/app/build.gradle'));
  const pkg = (gradle.match(/applicationId\s*=?\s*"([^"]+)"/) || [])[1], ver = (gradle.match(/versionName\s*=?\s*"([^"]+)"/) || [])[1], code = (gradle.match(/versionCode\s*=?\s*(\d+)/) || [])[1];

  let bad = listing(read(path.join(dir, 'docs/store-listing.md'))); add(!bad.length, '商店文字', bad.join('；') || '');
  bad = images(path.join(dir, 'store/out')); add(!bad.length, '商店圖', bad.join('；'));
  if (notes.product !== 'none') {
    const hit = run('git', ['-c', 'core.quotepath=off', 'ls-files', '--', 'app/src/main', 'app/src/store', 'web', 'docs/store-listing.md']).out.split('\n').filter(f => /\.(kt|xml|js|html|md)$/.test(f)).flatMap(f => forever(read(path.join(dir, f))).map(t => `${f}：${t.slice(0, 60)}`));
    add(!hit.length, '付費說明不寫「永久」', `改成「買一次就好，不用再付」：\n       ${hit.join('\n       ')}`);
  }
  const policy = fs.existsSync(path.join(dir, 'docs/privacy-policy.md')); add(policy, '隱私權政策寫好', '照程式實際行為寫 docs/privacy-policy.md');
  add(!!site.approved, '【使用者】同意隱私權政策', '給使用者看重點，同意後在 docs/site.json 填 approved');
  const policyLive = site.slug ? await online(`${SITE}/privacy/${site.slug}/`) : false; add(policyLive, '隱私權政策已公開', 'node tools/app-site.js build → 提交 → games.js push → check');
  const dirty = run('git', ['status', '--porcelain']).out; let live = '', shop = null, sent = false, tested = false, known = true;
  if (gradle && site.slug) add(run('git', ['grep', '-q', '--untracked', '-F', `apps.leilab.dev/privacy/${site.slug}`, '--', 'app/src/main', 'web']).ok, 'App 裡有隱私權政策連結', 'Google Play 規定商店和 App 裡都要有');
  if (gradle) {
    // 打包環境：這台有沒有 JDK、SDK；打包腳本要自己設好，不靠人記得（2026-12-27 白血球漏過）
    const home = require('os').homedir(), script = read(path.join(dir, 'tools/build-app.js')) || read(path.join(dir, 'run.sh'));
    const lack = [['JDK 21', 'Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home/bin/jarsigner'], ['Android build-tools 36', 'Library/Android/sdk/build-tools/36.0.0/aapt2']].filter(([, f]) => !fs.existsSync(path.join(home, f))).map(([n]) => `這台沒有 ${n}`);
    if (!/temurin-21\.jdk/.test(script) || !/Library\/Android\/sdk/.test(script)) lack.push('打包腳本沒有自己設 JAVA_HOME、ANDROID_HOME');
    add(!lack.length, '打包環境', lack.join('；'));
    // 上傳金鑰只有兩把（使用者 2026-12-27）：遊戲用白血球那把、工具用候鳥鐘那把；新 App 不再建新的
    const kind = name.startsWith('game-') ? 'WHITECELL_UPLOAD_' : 'HOUNIAO_UPLOAD_'; add(gradle.includes(kind) && /signingConfig/.test(gradle), '上傳金鑰（遊戲一把、工具一把）', `簽章設定要用 ${kind}*，不要建新的金鑰`);
    const files = [path.join(dir, `.run/release/houniao-v${ver}.aab`), ...(fs.existsSync(path.join(dir, '.run/release')) ? fs.readdirSync(path.join(dir, '.run/release')).filter(n => n.endsWith(`v${ver}.aab`)).map(n => path.join(dir, '.run/release', n)) : []), path.join(dir, 'android/app/build/outputs/bundle/release/app-release.aab')].filter(f => fs.existsSync(f));
    const src = run('git', ['-c', 'core.quotepath=off', 'ls-files', '--', 'app/src/main', 'app/src/store', 'app/build.gradle.kts', 'core/src/main', 'web', 'android/app/build.gradle']).out.split('\n').filter(f => f && fs.existsSync(path.join(dir, f)));
    const last = Math.max(0, ...src.map(f => fs.statSync(path.join(dir, f)).mtimeMs / 1000));
    add(files.length > 0 && !dirty && fs.statSync(files[0]).mtimeMs / 1000 >= last, `正式版檔案 ${ver || '？'}（${code || '？'}）`, !files.length ? `還沒打包：node tools/launch.js ${name} build` : dirty ? '還有沒提交的檔' : `打包後又改過程式：改版號再 node tools/launch.js ${name} build`);
    bad = files.length ? require('./bundle-check.js').check(files[0]) : ['打包後才看得到']; add(!bad.length, '成品：簽章金鑰、壓縮混淆', bad.join('；')); // 每款的標準，上傳時也會擋
    // 開源套件：單款現掃；總表和離線看上次的紀錄（同時跑太多 Gradle 會卡），套件設定改過或超過 7 天要重掃
    const memo = path.join(__dirname, '../.run/deps', `${name}.json`), depsCmd = `python3 -I tools/deps-check.py ${name}`; let scan = '';
    if (!flag || build) { const r = run('python3', ['-I', path.join(__dirname, 'deps-check.py'), name]); if (!r.ok && !fs.existsSync(memo)) scan = r.out.slice(-200); }
    const last2 = JSON.parse(read(memo) || 'null'), sets = ['app/build.gradle.kts', 'core/build.gradle.kts', 'package-lock.json', 'android/app/build.gradle', 'android/gradle.properties'].map(f => path.join(dir, f)).filter(f => fs.existsSync(f));
    const why = !last2 ? scan || `還沒掃過：${depsCmd}` : Date.now() / 1000 - last2.at > 7 * 86400 || sets.some(f => fs.statSync(f).mtimeMs / 1000 > last2.at) ? `要重掃：${depsCmd}` : last2.bad.join('\n       ');
    add(!why, '開源套件安全（木馬、漏洞、指紋、版本寫死、授權）', why); // 上傳時也會擋
    // 打包時只列有規定要附的、不寫版本號（使用者 2026-12-28：「除非有規定我們再寫就好」）；沒規定的例：Google SDK 本身
    // 寬鬆授權（Apache、MIT…）不用公開原始碼，但 App 裡要附授權聲明（使用者 2026-12-27：「使用開源套件要注意這個, 請寫到流程內」）
    const notice = run('git', ['-c', 'core.quotepath=off', 'ls-files', '--', 'app/src', 'web']).out.split('\n').some(f => /licen[sc]es?\/index\.json$/.test(f));
    add(notice, 'App 裡看得到開源授權', '加「開放原始碼授權」頁：照 app-files 的 tools/make_licenses.py 與 LicenseScreen，清單放 licenses/index.json');
  } else add(false, '包成 App', '還沒有 Android 專案');
  if (build) {
    const lic = gradle && run('git', ['-c', 'core.quotepath=off', 'ls-files']).out.split('\n').find(f => /licen[sc]es?\/index\.json$/.test(f)), extra = lic ? wordy(JSON.parse(read(path.join(dir, lic)))) : [];
    const lack = steps.filter(([ok, what]) => !ok && /^(打包環境|開源套件安全|App 裡看得到開源授權|上傳金鑰|付費說明不寫)/.test(what)).map(([, what, how]) => `${what}：${how}`);
    if (fs.existsSync(path.join(dir, 'tools/store-images.sh'))) {   // 使用者 2026-12-27：「舊畫面能換就盡量換」→ 打包前用現在的畫面重做商店圖，有變就先停
      const r = run(QUIET, ['bash', 'tools/store-images.sh']), old = run('git', ['status', '--porcelain', '--', 'store/out']).out.trim();
      if (!r.ok) lack.push('商店圖做不出來：' + r.out.slice(-150)); else if (old) lack.push(`商店圖還是舊畫面，已經重做（${[...old.matchAll(/([\w-]+\.png)/g)].map(m => m[1]).join('、')}）：看過再提交，使用者同意後換到商店頁`);
    }
    if (extra.length) lack.push(`授權頁多寫了沒規定要附的（照 game-jelly-shop 的 tools/make_licenses.py 改）：${extra.slice(0, 3).join('、')}`);
    if (!gradle) lack.push('還沒有 Android 專案'); if (dirty) lack.push('還有沒提交的檔');
    const now = pkg ? run('node', [path.join(__dirname, 'play-api.js'), 'status', pkg]) : { ok: false, out: '' }, used = [...now.out.matchAll(/versionCode ([\d、]+)/g)].flatMap(m => m[1].split('、').map(Number));
    if (!now.ok && !/Package not found/.test(now.out)) lack.push('查不到 Google Play 上的版本：' + now.out.split('\n').pop().slice(0, 100)); else if (used.some(c => c >= Number(code))) lack.push(`versionCode ${code} 已經傳過（Play 最新 ${Math.max(...used)}），要先改版號`);
    const cmd = fs.existsSync(path.join(dir, 'tools/build-app.js')) ? ['node', ['tools/build-app.js', '--release']] : /^\s*release\)/m.test(read(path.join(dir, 'run.sh'))) ? ['./run.sh', ['release']] : null;
    if (!cmd) lack.push('這款還沒有打包正式版的腳本（抄 app-alarm 的 run.sh release）');
    if (lack.length) { console.log('❌ 還不能打包：\n  ' + lack.join('\n  ')); process.exit(1); }
    process.exit(spawnSync(QUIET, [cmd[0], ...cmd[1]], { cwd: dir, stdio: 'inherit' }).status === 0 ? 0 : 1);
  }
  if (pkg && !offline) {
    const r = run('node', [path.join(__dirname, 'play-api.js'), 'status', pkg]), codes = t => [...r.out.matchAll(new RegExp(`${t}：.*versionCode ([\\d、]+)`, 'g'))].flatMap(m => m[1].split('、').map(Number));
    add(r.ok, '上傳工具有權限', r.ok ? '' : `【使用者】Play Console「使用者和權限」幫 play-upload 加這款 App。${r.out.split('\n').pop().slice(0, 100)}`);
    const inside = codes('internal'), prod = codes('production');
    // 線上現況跟下一版的準備分開：這一版已經送去正式版，打包那幾步就是下一版的事
    shop = await require('./play-status.js').shown(pkg).catch(() => '?'); sent = prod.some(c => c >= Number(code)); tested = inside.some(c => c >= Number(code)); known = shop !== '?' && (r.ok || /Package not found|Play 回 403/.test(r.out)); // 查不到就不要報給產品頁；403＝還沒開上傳權限，是待辦不是查不到（2026-12-27 每小時的更新因此失敗）
    live = shop ? `線上 ${shop}` : prod.length ? '還沒公開' : inside.length ? `內測 ${Math.max(...inside)}` : '';
    if (sent) for (const s of steps) if (s[0] === false && /^(正式版檔案|壓縮混淆|開源套件安全|App 裡看得到開源授權)/.test(s[1])) { s[0] = null; s[2] = '這一版已經送出，下一版打包時會再查'; }
    add(inside.concat(prod).some(c => c >= Number(code)), '這一版放到內部測試', '使用者同意這一版後 play-api.js upload … --go（第一次可能要在網頁手動上傳）');
    add(!!notes.product, '內購商品', '要先有一版上傳過才能建；沒有內購在 docs/launch.json 寫 "product":"none"');
    const manifest = ['app/src/main', 'app/src/store', 'android/app/src/main'].map(d => read(path.join(dir, d, 'AndroidManifest.xml'))).join('\n'), forms = require('./store-page.js').formsLeft(manifest, notes.forms);
    add(!forms.length, '後台問卷與設定', `還沒填：${forms.join('、')}\n       一次把全部答案給使用者確認，連同要代他同意的條款（內容分級＝IARC 服務條款），同意後我填，填一項記一項`);
    // 廣告每款都要在 AdMob 後台各自發布同意訊息，沒發布的話歐洲使用者不會被詢問（候鳥鐘、檔案櫃漏過）；後台查不到，發布後記 docs/launch.json 的 consent
    if (/gms\.ads\.APPLICATION_ID/.test(manifest)) add(!!notes.consent, '歐盟同意視窗', 'AdMob「隱私權與訊息 → 歐洲法規」替這一款建立並發布（要先有公開的隱私權政策網址），使用者同意後做，做完在 docs/launch.json 記 "consent":"日期"');
    const page = r.ok ? run('node', [path.join(__dirname, 'play-api.js'), 'listing', pkg]) : { ok: false, out: '要先有上傳權限' }, pageStep = () => add(page.ok, '商店頁放上去了，跟本機一樣', `${page.out.replace(/^❌ /m, '').split('\n').map(t => t.trim()).join('；').slice(0, 300)}${/還沒上傳過任何版本/.test(page.out) ? '' : `\n       使用者同意內容後 node tools/play-api.js listing ${pkg} --go`}`);
    if (!shop) pageStep(); // 還沒公開：送審前就要放好。已公開的：新版上線後才換，免得說明比 App 新
    const untested = sent ? [] : require('./tested.js').check(dir, code), mine = untested.filter(t => !t.startsWith('手機：'));
    add(!untested.length, `${untested.length && !mine.length ? '【使用者】' : ''}該測的都測完`, untested.join('\n       ')); // 看測試清單，不看天數；promote 也會擋
    add(prod.some(c => c >= Number(code)), '【使用者】說「發佈」後推到正式版', 'play-api.js promote … --go');
    add(shop === ver, `商店上是這一版（${ver}）`, sent ? `已送出，等 Google 審查；商店上現在是 ${shop || '還沒公開'}` : '推到正式版之後');
    if (shop) pageStep();
    add(!!site.published, '開發人員網站首頁列出來', '公開後 site.json 的 published 改 true 再 build；當天到 AdMob 連結商店網址並按檢查更新（使用者已同意，不用再問）');
  }
  const list = require('./app-list.js'), info = () => {
    const n = steps.find(s => s[0] === false), rank = notes.hold ? 2 : n ? 1 : 3;
    // 給 hub「產品」頁：階段看線上實況；等誰＝使用者／agent／外部
    const review = !!n && /^商店上是這一版/.test(n[1]) && sent, stage = notes.hold ? '先停著' : review ? '審查中' : shop ? '已上線' : tested ? '測試' : '準備中';
    const who = notes.who || (notes.hold ? (/^等使用者|會說/.test(notes.hold) ? '使用者' : '') : !n ? '' : review ? '外部' : /^【使用者】/.test(n[1]) ? '使用者' : 'agent');
    const links = { ...(shop ? { 商店: `https://play.google.com/store/apps/details?id=${pkg}` } : {}), ...(site.slug ? { 隱私權政策: `${SITE}/privacy/${site.slug}/` } : {}) };
    const more = { known, title: notes.title || (site.title || name).split('：')[0], stage, who, online: shop, local: ver || null, task: notes.task || null, links, checked: new Date().toISOString() };
    return { ...more, rank, name, ver: ver && `${ver}（${code}）`, live, dirty: dirty ? dirty.split('\n').length : 0, next: notes.hold ? `先停著：${notes.hold}` : n ? (/^商店上是這一版/.test(n[1]) ? '審查中，等 Google' : `下一步：${n[1]}`) : '這一版已公開，沒有待辦' };
  };
  if (flag === '--json') return process.stdout.write(JSON.stringify(info()), () => process.exit(0)); // 沒讀完的網頁連線會讓程式多等 20 秒
  for (const [ok, what, how] of steps) console.log(`${ok ? '✅' : ok === null ? '－' : '❌'} ${what}${ok || !how ? '' : `\n     → ${how}`}`);
  const next = steps.find(s => s[0] === false); console.log(next ? `\n下一步：${next[1]}` : offline ? '\n檔案都齊了。上傳、測試、發佈沒查，要連網再跑一次' : '\n都完成了');
  const now = info(), late = !offline && now.known && list.stale(list.entry(now, notes)); if (late) console.log(`\n❌ ${list.HOW}`); // 使用者看的清單要跟著更新（2026-12-27）
  process.exit(next || late ? 1 : 0);
})();
