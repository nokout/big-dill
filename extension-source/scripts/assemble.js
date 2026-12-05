'use strict';
// Copies the extension's build inputs into this package at pack time, so
// extension/ stays the only copy of the source.
const fs = require('node:fs');
const path = require('node:path');

// An allow-list, so that nothing new in extension/ is published by accident.
const INCLUDE = [
    'package.json', '.vscodeignore', 'esbuild.mjs', 'tsconfig.json', 'src',
    'syntaxes', 'snippets', 'icons', 'images', 'language-configuration.json',
    'README.md', 'CHANGELOG.md', 'LICENSE', 'THIRD-PARTY-NOTICES.md',
];

function assemble(sourceDir, targetDir) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.mkdirSync(targetDir, { recursive: true });
    const testDir = path.join(sourceDir, 'src', 'test');
    for (const entry of INCLUDE) {
        fs.cpSync(path.join(sourceDir, entry), path.join(targetDir, entry), {
            recursive: true,
            filter: (src) => path.basename(src) !== '__tests__' && src !== testDir,
        });
    }
}

module.exports = { assemble };

if (require.main === module) {
    const root = path.resolve(__dirname, '..');
    assemble(path.resolve(root, '..', 'extension'), path.join(root, 'extension'));
}
