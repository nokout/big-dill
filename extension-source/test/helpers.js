'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const temp = (prefix = 'bd-test-') => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

function write(file, content = '') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

// An installed package: its assembled source plus hoisted build dependencies.
function fakeInstall() {
    const base = temp();
    const packageDir = path.join(base, 'node_modules', '@nokout', 'big-dill-extension');
    write(path.join(packageDir, 'extension', 'package.json'), '{"name":"big-dill","version":"9.9.9"}');
    write(path.join(packageDir, 'extension', 'src', 'extension.ts'), 'original');
    for (const name of ['esbuild', '@vscode/vsce', '@nokout/big-dill-core']) {
        write(path.join(base, 'node_modules', name, 'package.json'), JSON.stringify({ name }));
    }
    return { base, packageDir, sourceDir: path.join(packageDir, 'extension') };
}

module.exports = { temp, write, fakeInstall };
