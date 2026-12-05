'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { temp, fakeInstall } = require('./helpers');
const { parseArgs } = require('../lib/args');
const { build } = require('../lib/build');
const { dev } = require('../lib/dev');

function harness({ editor = { cmd: 'ed', prefix: [] }, exit = () => 0 } = {}) {
    const { packageDir } = fakeInstall();
    const calls = [];
    const logs = [];
    const deps = {
        packageDir,
        run: async (file, args, options) => {
            calls.push({ file, args, options, cwdExisted: !options.cwd || fs.existsSync(options.cwd) });
            return exit(file, args);
        },
        findEditor: () => editor,
        log: (line) => logs.push(line),
    };
    return { deps, calls, logs };
}

test('build creates a missing out folder', async () => {
    const { deps, calls } = harness();
    const out = path.join(temp(), 'x', 'y');
    assert.strictEqual(await build(parseArgs(['build', '--out', out]), deps), 0);
    assert.ok(fs.statSync(out).isDirectory());
    assert.deepStrictEqual(calls[0].args.slice(1),
        ['package', '--no-dependencies', '--no-rewrite-relative-links', '-o', path.join(out, 'big-dill-9.9.9.vsix')]);
});

test('build with install passes the vsix to the editor', async () => {
    const { deps, calls } = harness();
    const out = temp();
    assert.strictEqual(await build(parseArgs(['build', '--out', out, '--install']), deps), 0);
    assert.deepStrictEqual(calls[1].args, ['--install-extension', path.join(out, 'big-dill-9.9.9.vsix'), '--force']);
});

test('build with install and no editor keeps the vsix', async () => {
    const { deps, logs } = harness({ editor: null });
    const out = temp();
    assert.strictEqual(await build(parseArgs(['build', '--out', out, '--install']), deps), 1);
    assert.ok(logs.join('\n').includes(path.join(out, 'big-dill-9.9.9.vsix')));
});

test('build removes its temporary copy on success and on failure', async () => {
    for (const code of [0, 1]) {
        const { deps, calls } = harness({ exit: () => code });
        assert.strictEqual(await build(parseArgs(['build', '--out', temp()]), deps), code);
        assert.ok(calls[0].cwdExisted);
        assert.ok(!fs.existsSync(calls[0].options.cwd));
    }
});

test('dev launches with the development path', async () => {
    const { deps, calls } = harness();
    const dir = path.join(temp(), 'copy');
    assert.strictEqual(await dev(parseArgs(['dev', 'some/ws', '--dir', dir]), deps), 0);
    assert.deepStrictEqual(calls[0].args, ['esbuild.mjs']);
    assert.deepStrictEqual(calls[1].args, [`--extensionDevelopmentPath=${dir}`, path.resolve('some/ws')]);
});

test('dev with watch starts the watcher after launching', async () => {
    const { deps, calls } = harness();
    assert.strictEqual(await dev(parseArgs(['dev', '--dir', path.join(temp(), 'c'), '--watch']), deps), 0);
    assert.deepStrictEqual(calls[2].args, ['esbuild.mjs', '--watch']);
});

test('dev does not launch when the bundle fails', async () => {
    const { deps, calls } = harness({ exit: () => 1 });
    assert.strictEqual(await dev(parseArgs(['dev', '--dir', path.join(temp(), 'c')]), deps), 1);
    assert.strictEqual(calls.length, 1);
});

test('dev with no editor names the copy and fails', async () => {
    const { deps, logs } = harness({ editor: null });
    const dir = path.join(temp(), 'c');
    assert.strictEqual(await dev(parseArgs(['dev', '--dir', dir]), deps), 1);
    assert.ok(logs.join('\n').includes(dir));
});

test('cli prints help and exits 2 on a usage error', () => {
    const cli = path.join(__dirname, '..', 'bin', 'cli.js');
    const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
    assert.strictEqual(help.status, 0);
    assert.match(help.stdout, /big-dill-extension build/);
    const bad = spawnSync(process.execPath, [cli, 'nope'], { encoding: 'utf8' });
    assert.strictEqual(bad.status, 2);
    assert.match(bad.stderr, /Unknown command: nope/);
});
