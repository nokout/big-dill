'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { temp, write, fakeInstall } = require('./helpers');
const { findPackageDir, linkDependencies, prepareDevCopy } = require('../lib/workcopy');

test('finds a hoisted dependency', () => {
    const { base, packageDir } = fakeInstall();
    assert.strictEqual(findPackageDir('esbuild', packageDir), path.join(base, 'node_modules', 'esbuild'));
});

test('finds a nested dependency', () => {
    const { packageDir } = fakeInstall();
    const nested = path.join(packageDir, 'node_modules', 'esbuild');
    write(path.join(nested, 'package.json'), '{}');
    assert.strictEqual(findPackageDir('esbuild', packageDir), nested);
});

test('links the bundle dependencies, relinking stale links', () => {
    const first = fakeInstall();
    const second = fakeInstall();
    const copy = temp();
    linkDependencies(copy, first.packageDir);
    linkDependencies(copy, second.packageDir);
    for (const name of ['esbuild', '@nokout/big-dill-core']) {
        assert.strictEqual(fs.realpathSync(path.join(copy, 'node_modules', name)),
            fs.realpathSync(path.join(second.base, 'node_modules', name)));
    }
    assert.ok(fs.existsSync(path.join(first.base, 'node_modules', 'esbuild', 'package.json')));
});

test('leaves a real installed folder alone when linking', () => {
    const { packageDir } = fakeInstall();
    const copy = temp();
    write(path.join(copy, 'node_modules', 'esbuild', 'mine.txt'), 'x');
    linkDependencies(copy, packageDir);
    assert.ok(fs.existsSync(path.join(copy, 'node_modules', 'esbuild', 'mine.txt')));
});

test('creates a dev copy with a marker', () => {
    const { sourceDir } = fakeInstall();
    const target = path.join(temp(), 'a', 'b');
    assert.deepStrictEqual(prepareDevCopy(sourceDir, target, false), { reused: false });
    assert.ok(fs.existsSync(path.join(target, '.big-dill-dev.json')));
    assert.ok(fs.existsSync(path.join(target, 'src', 'extension.ts')));
});

test('reuses an existing copy and keeps edits', () => {
    const { sourceDir } = fakeInstall();
    const target = path.join(temp(), 'copy');
    prepareDevCopy(sourceDir, target, false);
    fs.writeFileSync(path.join(target, 'src', 'extension.ts'), 'edited');
    assert.deepStrictEqual(prepareDevCopy(sourceDir, target, false), { reused: true });
    assert.strictEqual(fs.readFileSync(path.join(target, 'src', 'extension.ts'), 'utf8'), 'edited');
});

test('fresh replaces a marked copy', () => {
    const { sourceDir } = fakeInstall();
    const target = path.join(temp(), 'copy');
    prepareDevCopy(sourceDir, target, false);
    fs.writeFileSync(path.join(target, 'src', 'extension.ts'), 'edited');
    assert.deepStrictEqual(prepareDevCopy(sourceDir, target, true), { reused: false });
    assert.strictEqual(fs.readFileSync(path.join(target, 'src', 'extension.ts'), 'utf8'), 'original');
});

test('refuses a non-empty unmarked folder, even with fresh', () => {
    const { sourceDir } = fakeInstall();
    for (const fresh of [false, true]) {
        const target = temp();
        write(path.join(target, 'precious.txt'), 'keep');
        assert.throws(() => prepareDevCopy(sourceDir, target, fresh), /not created by/);
        assert.deepStrictEqual(fs.readdirSync(target), ['precious.txt']);
    }
});
