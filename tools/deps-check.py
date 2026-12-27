#!/usr/bin/env python3
"""開源套件安全檢查：python3 -I tools/deps-check.py [app-files|app-alarm|…]，不帶參數＝全部 App。不合就 exit 1
查四件事（只看真正打包進 App 的；npm 連打包工具一起看）：
  1 已知漏洞與惡意套件：osv.dev（只送公開的套件名與版本）
  2 檔案跟官方倉庫公布的指紋一樣（Google Maven、Maven Central）
  3 發布未滿 7 天的先不用：被植入木馬的版本多半幾天內會被抓到
    這條不是叫人乾等：其他幾項都過、又是官方來源，就跟使用者說一聲，把「套件群組:版本|太新」寫進 deps-ok.json 直接往下做
  4 拆開看有沒有危險能力（下載程式來執行、跑系統指令、簡訊、無障礙…），新出現的就擋
  5 版本要寫死：寫範圍的套件每次打包會自己換新版，沒人看過就進 App
  6 授權（使用者 2026-12-27：「使用開源套件要注意這個, 請寫到流程內」）：會要求公開原始碼的（GPL、AGPL、LGPL、MPL、EPL、CDDL、SSPL…）與查不到授權的都擋；只看隨 App 發布的
看過、確認沒事的寫在 tools/deps-ok.json（全部 App 共用）：{"漏洞編號或 套件|能力": "理由"}。只在記憶體裡讀檔，不解開、不執行。
掃過的檔記在 .run/deps/seen.json（用檔案的 SHA-256 認），一樣的不重掃；已知漏洞每次都重查。每款結果記在 .run/deps/<App>.json 給 launch.js 看。
限制：這不是防毒軟體，也證明不了「一定沒有木馬」；沒人發現過的惡意程式，這裡也可能看不出來。"""
import hashlib, io, json, os, re, ssl, subprocess, sys, tempfile, time, urllib.error, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'games')
# App → (gradle 所在資料夾, 要看的版本)
CONF = {'game-white-cell': ('android', ['releaseRuntimeClasspath']), 'game-jelly-shop': ('android', ['releaseRuntimeClasspath']), 'app-files': ('', ['storeReleaseRuntimeClasspath', 'ownReleaseRuntimeClasspath']), 'app-alarm': ('', ['storeReleaseRuntimeClasspath', 'ownReleaseRuntimeClasspath']), 'app-ssh': ('', ['releaseRuntimeClasspath'])}
REPOS = ['https://dl.google.com/dl/android/maven2/', 'https://repo1.maven.org/maven2/']
DAYS = 7
MEMO = os.path.join(os.path.dirname(ROOT), '.run/deps')
TLS = ssl.create_default_context(cafile='/etc/ssl/cert.pem') # python.org 的 Python 沒帶憑證清單，用 macOS 的
DANGER = {'載入外面的程式': rb'dalvik/system/(DexClassLoader|InMemoryDexClassLoader|PathClassLoader|DexFile)', '跑系統指令': rb'java/lang/ProcessBuilder|java/lang/Runtime\b(?=.*\x04exec)|\x04exec(?=.*java/lang/Runtime\b)', '簡訊': rb'android/telephony/SmsManager', '無障礙控制': rb'android/accessibilityservice/', '裝置管理員': rb'android/app/admin/DevicePolicyManager', '讀聯絡人': rb'android/provider/ContactsContract', '錄音': rb'android/media/(AudioRecord|MediaRecorder)', '剪貼簿': rb'android/content/ClipboardManager'}
OPEN = re.compile(r'GPL|General Public|Affero|\bMPL|Mozilla|\bEPL|Eclipse|CDDL|Common Development|SSPL|Server Side|EUPL|\bOSL|CC[- ]BY[- ](SA|NC)|Share ?Alike|Commons Clause|Business Source|\bBUSL', re.I) # 可能要公開原始碼，或限制商用
FREE = re.compile(r'Apache|\bMIT|BSD|\bISC\b|CC0|Unlicense|Zlib|BlueOak|Bouncy Castle|Android Software Development Kit|Android SDK|Chromium|Public Domain', re.I)
INIT = '''allprojects { p -> p.tasks.register('leiDeps') { doLast { System.getenv('LEI_CONF').split(',').each { n ->
  def c = p.configurations.findByName(n); if (c == null) throw new GradleException('沒有 ' + n)
  c.incoming.artifactView { componentFilter { it instanceof org.gradle.api.artifacts.component.ModuleComponentIdentifier } }.artifacts.artifacts.each { a -> def i = a.id.componentIdentifier; if (i instanceof org.gradle.api.artifacts.component.ModuleComponentIdentifier) println "DEP\\t${i.group}:${i.module}\\t${i.version}\\t${a.file}" }
  c.incoming.resolutionResult.allComponents.each { r -> def i = r.id; if (i instanceof org.gradle.api.artifacts.component.ModuleComponentIdentifier) println "MOD\\t${i.group}:${i.module}\\t${i.version}" }
  c.incoming.resolutionResult.allDependencies.each { r -> def i = r.requested; if (i instanceof org.gradle.api.artifacts.component.ModuleComponentSelector && i.version ==~ /.*(,|\\+|latest|SNAPSHOT).*/) println "DYN\\t${i.group}:${i.module}\\t${i.version}" } } } } }'''


def http(url, data=None, head=False):
    q = urllib.request.Request(url, data=data, method='HEAD' if head else None, headers={'User-Agent': 'deps-check', 'Content-Type': 'application/json'})
    for n in range(3):
        try:
            with urllib.request.urlopen(q, timeout=20, context=TLS) as r:
                return r.headers if head else r.read(8 << 20)
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if n == 2: raise
        except OSError:
            if n == 2: raise
        time.sleep(1 + n)


def gradle(app):
    sub, confs = CONF[app]
    env = dict(os.environ, LEI_CONF=','.join(confs), JAVA_HOME=os.environ.get('JAVA_HOME') or os.path.expanduser('~/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home'), ANDROID_HOME=os.environ.get('ANDROID_HOME') or os.path.expanduser('~/Library/Android/sdk'))
    with tempfile.NamedTemporaryFile('w', suffix='.gradle') as f:
        f.write(INIT); f.flush()
        r = subprocess.run(['./gradlew', '--no-daemon', '-q', '-I', f.name, ':app:leiDeps'], cwd=os.path.join(ROOT, app, sub), env=env, capture_output=True, text=True)
    if r.returncode: raise SystemExit(f'{app}：列不出套件\n{r.stderr[-1500:]}')
    files, mods, dyn = {}, set(), set()
    for line in r.stdout.splitlines():
        p = line.split('\t')
        if p[0] == 'DEP': files[p[3]] = (p[1], p[2])
        elif p[0] == 'MOD': mods.add(('Maven', p[1], p[2]))
        elif p[0] == 'DYN': dyn.add(f'{p[1]}：版本沒寫死（{p[2]}），每次打包會自己換新版')
    if not files: raise SystemExit(f'{app}：一個套件都沒列到，檢查不算數')
    return files, mods, dyn


def npm(app):
    p = os.path.join(ROOT, app, 'package-lock.json')
    if not os.path.exists(p): return set(), []
    mods, bad = set(), []
    for k, v in json.load(open(p, encoding='utf8'))['packages'].items():
        if not k or v.get('link'): continue
        name = v.get('name') or k.split('node_modules/')[-1]; mods.add(('npm', name, v['version']))
        if not v.get('integrity') or not v.get('resolved', '').startswith('https://registry.npmjs.org/'): bad.append(f'{name}：沒有指紋或不是從 npm 官方來的')
    return mods, bad


def licence(name, ver):
    """Maven 套件自己寫的授權（pom；沒寫就看上一層）"""
    for _ in range(5):
        group, art = name.split(':'); rel = f"{group.replace('.', '/')}/{art}/{ver}/{art}-{ver}.pom"
        raw = next((x for x in (http(b + rel) for b in REPOS) if x), None)
        if raw is None: return []
        t = re.sub(r'<!--.*?-->', '', raw.decode('utf8', 'replace'), flags=re.S); m = re.search(r'<licenses>(.*?)</licenses>', t, re.S)
        if m:
            each = [' '.join(re.findall(r'<(?:name|url)>\s*(.*?)\s*</', x, re.S)) for x in re.findall(r'<license>(.*?)</license>', m[1], re.S)]
            if any(each): return each
        m = re.search(r'<parent>(.*?)</parent>', t, re.S)
        if not m: return []
        g, a, v = (re.search(rf'<{k}>\s*(.*?)\s*</{k}>', m[1], re.S) for k in ('groupId', 'artifactId', 'version'))
        if not (g and a and v): return []
        name, ver = f'{g[1]}:{a[1]}', v[1]
    return []


def npm_licences(app):
    """npm 裡隨 App 發布的（不算只在打包時用的）→ {(套件, 版本): [授權]}"""
    p = os.path.join(ROOT, app, 'package-lock.json')
    if not os.path.exists(p): return {}
    return {(v.get('name') or k.split('node_modules/')[-1], v['version']): [str(v['license'])] if v.get('license') else [] for k, v in json.load(open(p, encoding='utf8'))['packages'].items() if k and not v.get('link') and not v.get('dev')}


def verdict(each):
    """這個套件的授權有沒有問題；'' ＝沒有。寫了「A OR B」可以自己選，有寬鬆的就行"""
    if not each: return '查不到授權'
    for x in each:
        if ' OR ' in x and FREE.search(x): continue
        if OPEN.search(x): return f'可能要公開原始碼或限制商用：{x[:80]}'
        if not FREE.search(x): return f'不認得的授權：{x[:80]}'
    return ''


def osv(mods):
    """回傳 {套件: [漏洞編號]}"""
    mods, hit = sorted(mods), {}
    for i in range(0, len(mods), 500):
        part = mods[i:i + 500]
        got = json.loads(http('https://api.osv.dev/v1/querybatch', json.dumps({'queries': [{'package': {'ecosystem': e, 'name': n}, 'version': v} for e, n, v in part]}).encode()))['results']
        if len(got) != len(part): raise SystemExit('osv.dev 回的筆數不對')
        for m, r in zip(part, got):
            if r.get('vulns'): hit[m] = [x['id'] for x in r['vulns']]
    return hit


def about(vid):
    d = json.loads(http('https://api.osv.dev/v1/vulns/' + vid)); fixed = sorted({e['fixed'] for a in d.get('affected', []) for r in a.get('ranges', []) for e in r.get('events', []) if 'fixed' in e})
    return d.get('database_specific', {}).get('severity', '?'), (d.get('summary') or d.get('details', ''))[:110].replace('\n', ' '), fixed


def remote(path, name, ver):
    """官方倉庫公布的指紋與日期 → (對不對, 哪個倉庫, 天數)"""
    group, art = name.split(':'); rel = f"{group.replace('.', '/')}/{art}/{ver}/{os.path.basename(path)}"; data = open(path, 'rb').read()
    for repo in REPOS:
        got = http(repo + rel + '.sha1')
        if got is None: # 有些套件下載後會改名，真正的檔名寫在 .module
            base = rel.rsplit('/', 1)[0]; mod = http(f'{repo}{base}/{art}-{ver}.module')
            real = {x['url'] for v in json.loads(mod).get('variants', []) for x in v.get('files', []) if x['name'] == os.path.basename(path)} if mod else set()
            if len(real) == 1 and '/' not in min(real): rel = f'{base}/{min(real)}'; got = http(repo + rel + '.sha1')
        if got is None: continue
        strong = http(repo + rel + '.sha256')
        ok = hashlib.sha1(data).hexdigest() == got.decode().split()[0].lower() and (strong is None or hashlib.sha256(data).hexdigest() == strong.decode().split()[0].lower())
        when = http(repo + rel, head=True)
        days = (time.time() - parsedate_to_datetime(when['Last-Modified']).timestamp()) / 86400 if when and when.get('Last-Modified') else None
        return ok, 'Google' if 'google' in repo else 'Central', days
    return None, '', None


def look(path):
    """套件裡有什麼：危險能力、原生程式、寫死的網址主機"""
    can, native, hosts = set(), set(), set()
    def walk(raw, depth=0):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for i in z.infolist():
                if i.file_size > 200 << 20: can.add('有超大的檔'); continue
                if os.path.basename(i.filename) in ('lint.jar', 'inspector.jar'): continue # 開發工具用的，不會進 App
                if i.filename.endswith('.jar') and depth < 2: walk(z.read(i), depth + 1)
                elif i.filename.endswith('.so'): native.add(os.path.basename(i.filename))
                elif i.filename.endswith(('.dex', '.apk')): can.add('夾帶 ' + os.path.basename(i.filename))
                elif i.filename.endswith('.class'):
                    b = z.read(i)
                    for k, pat in DANGER.items():
                        if re.search(pat, b, re.S): can.add(k)
                    hosts.update(h.decode().lower() for h in re.findall(rb'https?://([A-Za-z0-9.-]+\.[A-Za-z]{2,})', b))
    walk(open(path, 'rb').read()); return can, native, hosts


def scan(path, name, ver, memo, rules):
    """一個檔的結果；指紋、名稱、規則都跟上次一樣就用紀錄。只記「跟官方一致」的"""
    key = hashlib.sha256(open(path, 'rb').read()).hexdigest() + f' {name} {ver}'; old = memo.get(key)
    if old and old['rules'] == rules: return key, old, False
    same, repo, days = remote(path, name, ver); can, native, hosts = look(path)
    return key, {'rules': rules, 'same': same, 'born': None if days is None else time.time() - days * 86400, 'can': sorted(can), 'native': sorted(native), 'hosts': sorted(hosts)}, True


def main():
    apps = sys.argv[1:] or list(CONF)
    if any(a not in CONF for a in apps): raise SystemExit('用法：python3 -I tools/deps-check.py [' + '|'.join(CONF) + ']')
    with ThreadPoolExecutor(2) as x: got = dict(zip(apps, x.map(gradle, apps))) # 同時最多兩個 Gradle
    extra = {a: npm(a) for a in apps}; files = {p: m for f, _, _ in got.values() for p, m in f.items()}
    os.makedirs(MEMO, exist_ok=True); seen_at = os.path.join(MEMO, 'seen.json'); memo = json.load(open(seen_at)) if os.path.exists(seen_at) else {}
    rules = hashlib.sha256(open(os.path.abspath(__file__), 'rb').read()).hexdigest()[:12] # 這支工具改過就全部重掃
    with ThreadPoolExecutor(8) as x: done = dict(zip(files, x.map(lambda p: scan(p, *files[p], memo, rules), files)))
    fresh = sum(d[2] for d in done.values()); memo = {k: v for k, v in memo.items() if v['rules'] == rules}; memo.update({k: v for k, v, _ in done.values() if v['same']})
    with open(seen_at + '.tmp', 'w') as f: json.dump(memo, f)
    os.replace(seen_at + '.tmp', seen_at); print(f'套件檔 {len(files)} 個：這次新掃 {fresh}，掃過沒變 {len(files) - fresh}')
    far = {p: (d[1]['same'], '', None if d[1]['born'] is None else (time.time() - d[1]['born']) / 86400) for p, d in done.items()}; inside = {p: (d[1]['can'], d[1]['native'], d[1]['hosts']) for p, d in done.items()}
    vul = osv(set().union(*[m for _, m, _ in got.values()], *[m for m, _ in extra.values()]))
    lic_at = os.path.join(MEMO, 'licences.json'); lic = json.load(open(lic_at)) if os.path.exists(lic_at) else {} # 同一版的授權不會變，查過就記著
    ask = sorted({f'{n}:{v}' for n, v in files.values()} - set(lic))
    with ThreadPoolExecutor(8) as x: lic.update({k: v for k, v in zip(ask, x.map(lambda k: licence(*k.rsplit(':', 1)), ask)) if v})
    with open(lic_at, 'w', encoding='utf8') as w: json.dump(lic, w, ensure_ascii=False)
    ids = sorted({i for v in vul.values() for i in v})
    with ThreadPoolExecutor(8) as x: info = dict(zip(ids, x.map(about, ids)))
    ok = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deps-ok.json'), encoding='utf8')); fail, seen = 0, set()
    for a in apps:
        f, mods, dyn = got[a]; bad, new = extra[a][1] + sorted(dyn), {}
        def note(key, words):
            seen.add(key)
            if not ok.get(key): bad.append(words + f'　〔{key}〕')
        for m in sorted(mods | extra[a][0]):
            for i in vul.get(m, []): s, w, fx = info[i]; note(i, f"{'惡意套件' if i.startswith('MAL-') else '漏洞'} {m[1]} {m[2]}：{s}，{w}，修好的版本 {'、'.join(fx) or '無'}")
        for q, (n, v) in sorted(f.items(), key=lambda t: t[1]):
            same, repo, days = far[q]
            if same is None: bad.append(f'{n} {v}：官方倉庫找不到')
            elif not same: bad.append(f'{n} {v}：跟官方倉庫的指紋不一樣')
            if days is not None and days < DAYS: g = n.split(':')[0]; new.setdefault(f'{g}:{v}|太新', []).append(days)
            for c in inside[q][0]: note(f'{n}|{c}', f'{n} {v} 裡有「{c}」的程式')
        own = {**{m: lic.get(f'{m[0]}:{m[1]}', []) for m in f.values()}, **npm_licences(a)}
        for (n, v), each in sorted(own.items()):
            if verdict(each): note(f'{n}|授權', f'{n} {v} {verdict(each)}')
        for k, d in new.items(): note(k, f"{k.split('|')[0]}（{len(d)} 個檔）才發布 {min(d):.0f} 天，滿 {DAYS} 天再上架")
        old = min((far[q][2] for q in f if far[q][2] is not None), default=0); so = sorted({s for q in f for s in inside[q][1]})
        print(f"{'❌' if bad else '✅'} {a}：{len(f)} 個檔、{len(mods)} 個套件" + (f'、npm {len(extra[a][0])} 個' if extra[a][0] else '') + f"；指紋都對 {sum(far[q][0] is True for q in f)}/{len(f)}；授權查過 {len(own)} 個；最新的發布 {old:.0f} 天；原生程式 {'、'.join(so) or '無'}")
        for b in bad: print('   ' + b)
        if os.environ.get('HOSTS'): print('   寫死的網址主機：' + '、'.join(sorted({h for q in f for h in inside[q][2]})))
        fail += bool(bad)
        with open(os.path.join(MEMO, a + '.json'), 'w', encoding='utf8') as w: json.dump({'at': time.time(), 'bad': bad}, w, ensure_ascii=False)
    idle = [k for k in ok if k not in seen and not k.endswith('|太新')] if set(apps) == set(CONF) else []
    if idle: print('❌ deps-ok.json 有用不到的，拿掉：' + '、'.join(idle))
    sys.exit(1 if fail or idle else 0)


if __name__ == '__main__': main()
