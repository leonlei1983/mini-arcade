// 套件授權的判斷：會要求公開原始碼的、查不到的都要擋（tools/deps-check.py）
const { execFileSync } = require('child_process'), path = require('path'), assert = require('assert');
const cases = [['Apache License, Version 2.0'], ['MIT'], ['BSD-3-Clause'], ['(MIT OR GPL-3.0)'], ['Android Software Development Kit License'], ['Bouncy Castle Licence'],
  ['GNU General Public License v3'], ['LGPL-2.1'], ['AGPL-3.0'], ['MPL 2.0'], ['Eclipse Public License 1.0'], ['CC-BY-NC-4.0'], ['MIT', 'GPL-2.0'], ['(MIT AND GPL-3.0)'], ['Commercial, ask us'], []];
const py = 'import importlib.util,json,sys\ns=importlib.util.spec_from_file_location("d",sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)\nprint(json.dumps([m.verdict(c) for c in json.loads(sys.argv[2])]))';
const got = JSON.parse(execFileSync('python3', ['-I', '-B', '-c', py, path.join(__dirname, '../tools/deps-check.py'), JSON.stringify(cases)], { encoding: 'utf8' }));
got.forEach((g, i) => assert.strictEqual(!g, i < 6, `${JSON.stringify(cases[i])} → ${g || '放行'}`));
console.log('授權判斷通過', got.length);
