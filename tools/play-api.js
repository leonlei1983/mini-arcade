// Google Play 上傳工具（服務帳號 play-upload，金鑰在 ~/.android-keys/play-upload.json，內容不印、不進 git）
// node tools/play-api.js status <套件名>                       看各軌道現在是哪一版（不改任何東西）
// node tools/play-api.js upload <套件名> <aab> <說明檔>          傳上去並檢查，但不生效（試跑）
// node tools/play-api.js upload <套件名> <aab> <說明檔> --go     真的放到「內部測試」；要使用者同意這一版才加
// 只會動內部測試，正式版一律由使用者在 Play Console 推上去。說明檔格式：{"zh-TW":"…","en-US":"…"}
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

(async () => {
  const [cmd, pkg, aab, notes, ...rest] = process.argv.slice(2);
  if (!['status', 'upload'].includes(cmd) || !/^dev\.leilab\.[a-z0-9]+$/.test(pkg || '') || (cmd === 'upload' && (!aab || !notes)) || rest.some(x => x !== '--go')) die('用法：node tools/play-api.js status <套件名>｜upload <套件名> <aab> <說明檔> [--go]');
  const go = rest.includes('--go'), token = await login(), base = `/androidpublisher/v3/applications/${pkg}/edits`;
  const call = async (method, url, body, type = 'application/json', ms = 30000) => {
    const r = await fetch(HOST + url, { method, headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': type } : {}) }, body, signal: AbortSignal.timeout(ms) });
    const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {}; } catch (_) { }
    if (!r.ok) die(`Play 回 ${r.status}：${(j.error && j.error.message) || t.slice(0, 200)}`);
    return j;
  };
  const edit = (await call('POST', base, '{}')).id; let done = false;
  try {
    const show = async () => { for (const t of (await call('GET', `${base}/${edit}/tracks`)).tracks || []) for (const r of t.releases || []) console.log(`  ${t.track}：${r.name || '（沒名稱）'}　versionCode ${(r.versionCodes || []).join('、') || '無'}　${r.status}`); };
    if (cmd === 'status') { console.log(`✅ 連得上 ${pkg}`); await show(); return; }
    const text = JSON.parse(fs.readFileSync(notes, 'utf8')), long = Object.entries(text).filter(([, v]) => [...v].length > 500).map(([k]) => k);
    if (!Object.keys(text).length || long.length) die(long.length ? `版本說明超過 500 字：${long.join('、')}` : '版本說明是空的');
    const file = fs.readFileSync(aab), sha = crypto.createHash('sha256').update(file).digest('hex');
    const up = await call('POST', `/upload${base}/${edit}/bundles?uploadType=media`, file, 'application/octet-stream', 540000);
    if (up.sha256 && up.sha256 !== sha) die('Play 收到的檔案跟本機不一樣');
    await call('PUT', `${base}/${edit}/tracks/internal`, JSON.stringify({ track: 'internal', releases: [{ versionCodes: [String(up.versionCode)], status: 'completed', releaseNotes: Object.entries(text).map(([language, t]) => ({ language, text: t })) }] }));
    await call('POST', `${base}/${edit}:validate`);
    if (!go) { console.log(`✅ 試跑通過：versionCode ${up.versionCode}，SHA-256 ${sha}。還沒生效，使用者同意後加 --go`); return; }
    await call('POST', `${base}/${edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`); done = true;
    console.log(`✅ versionCode ${up.versionCode} 已放到內部測試，SHA-256 ${sha}`);
  } finally { if (!done) await call('DELETE', `${base}/${edit}`).catch(() => { }); }
})().catch(e => { console.error('❌ ' + e.message); process.exit(1); });
