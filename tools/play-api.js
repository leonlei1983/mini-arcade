// Google Play 上傳工具（服務帳號 play-upload，金鑰在 ~/.android-keys/play-upload.json，內容不印、不進 git）
// node tools/play-api.js status <套件名>                       看各軌道現在是哪一版（不改任何東西）
// node tools/play-api.js upload <套件名> <aab> <說明檔>          傳上去並檢查，但不生效（試跑）
// node tools/play-api.js upload <套件名> <aab> <說明檔> --go     真的放到「內部測試」；要使用者同意這一版才加
// node tools/play-api.js promote <套件名> <versionCode>         內部測試那一版推到正式版：只檢查，不生效（試跑）
// node tools/play-api.js promote <套件名> <versionCode> --go    真的推到正式版並送審，審查過就公開；要使用者說「發佈 vN」才加
// node tools/play-api.js access <套件名>                      能不能改商店頁：在會丟掉的草稿裡試寫一次，後台不會變；不能就 exit 1
// node tools/play-api.js listing <套件名>                     商店頁（文字、圖、聯絡方式）跟本機差在哪；不改任何東西，有差就 exit 1
// node tools/play-api.js listing <套件名> --go                把不一樣的換成本機的並送出；已公開的 App 會直接送審，要使用者同意這次的內容才加
// upload 會先看 aab 有沒有壓縮混淆，沒有就不傳（tools/bundle-check.js），再掃開源套件（tools/deps-check.py）。upload 只動內部測試；promote 只收已經在內部測試、比正式版新的那一版，不能直接傳檔案到正式版。審查中會被擋下。說明檔格式：{"zh-TW":"…","en-US":"…"}
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const KEY = path.join(os.homedir(), '.android-keys/play-upload.json'), HOST = 'https://androidpublisher.googleapis.com';
const die = m => { throw new Error(m); };

async function login() {
  const st = fs.statSync(KEY, { throwIfNoEntry: false }) || die(`找不到金鑰 ${KEY}`);
  if (st.mode & 0o077) die(`金鑰別人也讀得到，先跑 chmod 600 ${KEY}`);
  let k; try { k = JSON.parse(fs.readFileSync(KEY, 'utf8')); } catch (_) { die('金鑰檔不是正確的 JSON'); }
  if (k.type !== 'service_account' || !k.private_key || !k.client_email) die('這不是服務帳號的金鑰檔');
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000), aud = 'https://oauth2.googleapis.com/token';
  const body = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud, iat: now, exp: now + 900 })}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(body), k.private_key).toString('base64url');
  const r = await fetch(aud, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${sig}` }), signal: AbortSignal.timeout(20000) });
  const j = await r.json(); if (!r.ok) die(`登入失敗 ${r.status}：${j.error || ''} ${j.error_description || ''}`);
  return j.access_token;
}

// 從各軌道現況算出要放到正式版的內容；不符合條件就丟錯
function planPromote(tracks, code) {
  const of = n => (tracks.find(t => t.track === n) || {}).releases || [];
  const from = of('internal').find(r => r.status === 'completed' && (r.versionCodes || []).map(String).includes(code));
  if (!from) die(`內部測試裡沒有 versionCode ${code}，要先放內部測試讓使用者試過`);
  if (from.versionCodes.length !== 1) die('這一版有不只一個 versionCode，請到 Play Console 處理');
  const prod = of('production'), half = prod.find(r => r.status !== 'completed');
  if (half) die(`正式版有一個還沒結束的版本（${half.name || '沒名稱'}，${half.status}），請到 Play Console 處理`);
  const top = Math.max(0, ...prod.flatMap(r => r.versionCodes || []).map(Number));
  if (Number(code) <= top) die(`正式版已經是 versionCode ${top}，不能推 ${code}`);
  if (!(from.releaseNotes || []).length) die('這一版沒有版本說明');
  return { from: top, track: 'production', releases: [{ ...(from.name ? { name: from.name } : {}), versionCodes: [code], status: 'completed', releaseNotes: from.releaseNotes }] };
}

// 套件名 → games/ 底下的資料夾
const folder = pkg => { const root = path.join(__dirname, '../games'); return fs.readdirSync(root).find(n => ['app/build.gradle.kts', 'android/app/build.gradle'].some(f => { const p = path.join(root, n, f); return fs.existsSync(p) && fs.readFileSync(p, 'utf8').includes(`"${pkg}"`); })); };

// Google 規定：一個版本都沒上傳過的新 App，API 不能改（送出時回 403），也讀不到只存成草稿的商店頁；按「儲存」後讀得到（2026-12-27 檔案櫃）
const uploaded = tracks => (tracks || []).some(t => (t.releases || []).some(r => (r.versionCodes || []).length));
const FIRST = '這款還沒上傳過任何版本，Google 只准在網頁上改：用瀏覽器放商店頁，按到最後的「儲存」（只存草稿的話這支工具讀不到），再跑一次核對；第一版也在網頁上傳';

const main = async () => {
  const [cmd, pkg, ...more] = process.argv.slice(2), go = more.includes('--go'), args = more.filter(x => x !== '--go'), [aab, notes] = args;
  const want = { status: 0, access: 0, listing: 0, upload: 2, promote: 1 }[cmd];
  if (want === undefined || args.length !== want || !/^dev\.leilab\.[a-z0-9]+$/.test(pkg || '') || (cmd === 'promote' && !/^[1-9]\d*$/.test(aab))) die('用法：node tools/play-api.js status <套件名>｜access <套件名>｜listing <套件名> [--go]｜upload <套件名> <aab> <說明檔> [--go]｜promote <套件名> <versionCode> [--go]');
  if (cmd === 'upload') { const bad = require('./bundle-check.js').check(aab); if (bad.length) die('不合上架標準（簽章金鑰、壓縮混淆），沒有上傳：\n  ' + bad.join('\n  ')); }
  if (cmd === 'upload') { const dir = folder(pkg); if (!dir) die(`games/ 裡找不到 ${pkg}`); const r = require('child_process').spawnSync('python3', ['-I', path.join(__dirname, 'deps-check.py'), dir], { encoding: 'utf8' }); if (r.status !== 0) die('開源套件檢查沒過，沒有上傳：\n' + (r.stdout || '') + (r.stderr || '')); }
  const token = await login(), base = `/androidpublisher/v3/applications/${pkg}/edits`;
  const edit0 = `/${pkg}/edits`;
  const call = async (method, url, body, type = 'application/json', ms = 30000) => {
    const r = await fetch(HOST + url, { method, headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': type } : {}) }, body, signal: AbortSignal.timeout(ms) });
    const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {}; } catch (_) { }
    if (/status draft may be created on draft app/.test(t)) die(cmd === 'upload' ? '這款還是草稿，Google 只收草稿版本' : '這款還沒公開過，Google 不讓 API 推第一個正式版：到 Play Console「正式版 → 建立新版本 → 從檔案庫新增」，存好後在「發布總覽」送審');
    if (r.status === 403 && cmd === 'listing') die('Google 不讓這支工具改這款的商店頁：還沒公開過的 App 或沒給「管理商店資訊」權限都會這樣（2026-12-27 檔案櫃上傳過版本後仍是 403）。用瀏覽器改，按「下一步」再按最後的「儲存」，回來再跑一次核對');
    if (!r.ok) die(`Play 回 ${r.status}（${method} ${url.split(edit0).pop().split('?')[0]}）：${(j.error && j.error.message) || t.slice(0, 200)}`);
    return j;
  };
  const edit = (await call('POST', base, '{}')).id; let done = false;
  try {
    const show = async () => { for (const t of (await call('GET', `${base}/${edit}/tracks`)).tracks || []) for (const r of t.releases || []) console.log(`  ${t.track}：${r.name || '（沒名稱）'}　versionCode ${(r.versionCodes || []).join('、') || '無'}　${r.status}`); };
    if (cmd === 'status') { console.log(`✅ 連得上 ${pkg}`); await show(); return; }
    if (cmd === 'access') {
      const { CONTACT } = require('./store-page.js'), url = `${base}/${edit}/`, bad = [], first = await call('GET', url + 'details'), lang = first.defaultLanguage || 'zh-TW', l = await call('GET', `${url}listings/${lang}`).catch(() => ({ title: '試寫' }));
      for (const [what, u, b] of [['聯絡方式', 'details', CONTACT], ['文字', `listings/${lang}`, { language: lang, title: l.title }]]) { try { await call('PATCH', url + u, JSON.stringify(b)); console.log(`✅ 能改${what}`); } catch (e) { bad.push(what); console.log(`  不能改${what}：${e.message}`); } }
      if (bad.length) die(`不能改${bad.join('、')}`); return;
    }
    if (cmd === 'listing') {
      const page = require('./store-page.js'), dir = folder(pkg); if (!dir) die(`games/ 裡找不到 ${pkg}`);
      const want = page.local(path.join(__dirname, '../games', dir)), url = `${base}/${edit}/`;
      const get = async u => { try { return await call('GET', url + u); } catch (e) { if (/^Play 回 404/.test(e.message)) return null; throw e; } }, list = await page.diff(want, get);
      for (const c of list) console.log(`  ${c.what}`);
      if (!list.length) { console.log('✅ 商店頁跟本機一樣'); return; }
      if (!uploaded((await call('GET', `${base}/${edit}/tracks`)).tracks)) die(FIRST);
      if (!go) die(`商店頁有 ${list.length} 處跟本機不一樣`);
      await page.apply(want, list, { put: (u, b, m) => call(m, url + u, JSON.stringify(b)), del: u => call('DELETE', url + u), upload: (u, b) => call('POST', `/upload${url}${u}?uploadType=media`, b, 'image/png', 120000) });
      const rest = await page.diff(want, get); if (rest.length) die('換完還是不一樣，沒有送出：' + rest.map(c => c.what).join('、'));
      await call('POST', `${base}/${edit}:validate`); await call('POST', `${base}/${edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`); done = true;
      console.log(`✅ 商店頁已更新 ${list.length} 處`); return;
    }
    if (cmd === 'promote') {
      const dir = folder(pkg); if (!dir) die(`games/ 裡找不到 ${pkg}`);
      const lack = require('./tested.js').check(path.join(__dirname, '../games', dir), aab); if (lack.length) die('還沒測完，不能推到正式版：\n  ' + lack.join('\n  '));
      const pace = require('./pace.js'), soon = pace.check(path.join(__dirname, '../games', dir), aab); if (soon) die(soon);
      const { from, ...body } = planPromote((await call('GET', `${base}/${edit}/tracks`)).tracks || [], aab);
      await call('PUT', `${base}/${edit}/tracks/production`, JSON.stringify(body));
      await call('POST', `${base}/${edit}:validate`);
      console.log(`正式版 ${from || '（還沒有）'} → ${aab}`); for (const n of body.releases[0].releaseNotes) console.log(`  ${n.language}：${n.text}`);
      if (!go) { console.log('✅ 試跑通過，還沒生效。使用者說「發佈」後加 --go'); return; }
      await call('POST', `${base}/${edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`); done = true;
      pace.record(path.join(__dirname, '../games', dir), aab);
      console.log(`✅ versionCode ${aab} 已推到正式版並送出，審查過就會公開（日期記在 store/published.json，記得提交）`); return;
    }
    const text = JSON.parse(fs.readFileSync(notes, 'utf8')), long = Object.entries(text).filter(([, v]) => [...v].length > 500).map(([k]) => k);
    if (!Object.keys(text).length || long.length) die(long.length ? `版本說明超過 500 字：${long.join('、')}` : '版本說明是空的');
    const file = fs.readFileSync(aab), sha = crypto.createHash('sha256').update(file).digest('hex');
    const up = await call('POST', `/upload${base}/${edit}/bundles?uploadType=media`, file, 'application/octet-stream', 540000);
    if (up.sha256 && up.sha256 !== sha) die('Play 收到的檔案跟本機不一樣');
    const put = async status => { await call('PUT', `${base}/${edit}/tracks/internal`, JSON.stringify({ track: 'internal', releases: [{ versionCodes: [String(up.versionCode)], status, releaseNotes: Object.entries(text).map(([language, t]) => ({ language, text: t })) }] })); await call('POST', `${base}/${edit}:validate`); };
    let draft = false; try { await put('completed'); } catch (e) { if (!/^這款還是草稿/.test(e.message)) throw e; draft = true; await put('draft'); }
    if (draft) console.log('這款還沒公開過：只能先放成草稿，之後到 Play Console「內部測試」按發布');
    if (!go) { console.log(`✅ 試跑通過：versionCode ${up.versionCode}，SHA-256 ${sha}。還沒生效，使用者同意後加 --go`); return; }
    await call('POST', `${base}/${edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`); done = true;
    console.log(`✅ versionCode ${up.versionCode} ${draft ? '已放成內部測試草稿' : '已放到內部測試'}，SHA-256 ${sha}`);
  } finally { if (!done) await call('DELETE', `${base}/${edit}`).catch(() => { }); }
};
if (require.main === module) main().catch(e => { console.error('❌ ' + e.message); process.exit(1); });
module.exports = { planPromote, uploaded };
