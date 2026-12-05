'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

function assembleInto(prepare) {
    const { assemble } = require('../scripts/assemble');
    const target = fs.mkdtempSync(path.join(os.tmpdir(), 'assemble-'));
    if (prepare) prepare(target);
    assemble(path.join(root, '..', 'extension'), target);
    return target;
}

function walk(dir, prefix = '') {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
            ? [prefix + e.name, ...walk(path.join(dir, e.name), `${prefix}${e.name}/`)]
            : [prefix + e.name]);
}

test('version matches the extension', () => {
    assert.strictEqual(read('package.json').version, read('../extension/package.json').version);
});

test('core is pinned to the repository version', () => {
    assert.strictEqual(read('package.json').dependencies['@nokout/big-dill-core'], read('../core/package.json').version);
});

test('declares no install hooks', () => {
    const { scripts } = read('package.json');
    for (const hook of ['preinstall', 'install', 'postinstall']) assert.strictEqual(scripts[hook], undefined);
});

test('shrinkwrap matches the manifest and the public registry', () => {
    const lock = read('npm-shrinkwrap.json');
    assert.deepStrictEqual(lock.packages[''].dependencies, read('package.json').dependencies);
    const resolved = Object.values(lock.packages).map((p) => p.resolved).filter(Boolean);
    assert.ok(resolved.length > 0);
    for (const url of resolved) assert.ok(url.startsWith('https://registry.npmjs.org/'), url);
});

test('assemble copies the build inputs only', () => {
    const target = assembleInto();
    for (const file of ['package.json', '.vscodeignore', 'esbuild.mjs', 'tsconfig.json', 'src/extension.ts',
        'syntaxes/gherkin.tmLanguage.json', 'snippets/gherkin.json', 'language-configuration.json',
        'README.md', 'CHANGELOG.md', 'LICENSE', 'THIRD-PARTY-NOTICES.md', 'icons', 'images']) {
        assert.ok(fs.existsSync(path.join(target, file)), `missing ${file}`);
    }
    const unwanted = walk(target).filter((p) =>
        /(^|\/)(__tests__|node_modules|dist|out|coverage)(\/|$)|^src\/test(\/|$)/.test(p));
    assert.deepStrictEqual(unwanted, []);
});

test('assemble removes stale files', () => {
    const target = assembleInto((dir) => fs.writeFileSync(path.join(dir, 'stale.txt'), 'old'));
    assert.ok(!fs.existsSync(path.join(target, 'stale.txt')));
});
