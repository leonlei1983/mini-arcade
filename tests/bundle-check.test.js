// 上架標準「要壓縮混淆」的檢查，不用真的 aab
const assert = require('assert'), { judge, MAP } = require('../tools/bundle-check.js');
const run = files => judge(Object.keys(files), n => files[n]);
const good = 'dev.leilab.x.Main -> dev.leilab.x.Main:\ndev.leilab.x.A -> a:\n    1:1:void go():3:3 -> a\ndev.leilab.x.B -> b:\n', web = 'base/assets/public/js/sim.js';
assert.deepStrictEqual(run({ [MAP]: good }), []);
assert.match(run({ 'base/dex/classes.dex': '' })[0], /沒有對照檔/);
assert.match(run({ [MAP]: good.replace('-> a:', '-> dev.leilab.x.A:').replace('-> b:', '-> dev.leilab.x.B:') })[0], /只改名 0\/3/);
assert.match(run({ [MAP]: 'androidx.a.B -> a:\n' })[0], /只改名 0\/0/);
// 網頁包的遊戲：自己的 Java 不看改名，看遊戲程式有沒有註解
const shell = 'dev.leilab.g.MainActivity -> dev.leilab.g.MainActivity:\n';
assert.deepStrictEqual(run({ [MAP]: shell, [web]: '(()=>{var a="https://x";})();' }), []);
assert.match(run({ [MAP]: shell, [web]: '(()=>{\n  // 規則\n})();' })[0], /沒壓縮.*js\/sim\.js/);
assert.match(run({ [MAP]: shell, 'base/assets/public/index.html': '<p><!-- 說明 --></p>' })[0], /沒壓縮/);
assert.deepStrictEqual(run({ [MAP]: shell, 'base/assets/public/cordova.js': '// x', [web]: 'a()' }), []);
assert.match(run({ [MAP]: shell, [web]: 'a()', [web + '.map']: '{}' })[0], /不能放進 App/);
console.log('✅ bundle-check：上架要壓縮混淆');
