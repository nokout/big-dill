'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { findEditor, spawnSpec } = require('../lib/editor');

const probe = (names, flatpak = false) => ({
    onPath: (name) => (names.includes(name) ? `/bin/${name}` : null),
    hasFlatpak: (id) => flatpak && id === 'com.vscodium.codium',
});

test('prefers code, then code-insiders, then codium', () => {
    assert.strictEqual(findEditor(undefined, probe(['codium', 'code-insiders', 'code'])).cmd, '/bin/code');
    assert.strictEqual(findEditor(undefined, probe(['codium', 'code-insiders'])).cmd, '/bin/code-insiders');
    assert.strictEqual(findEditor(undefined, probe(['codium'])).cmd, '/bin/codium');
});

test('falls back to the VSCodium flatpak', () => {
    assert.deepStrictEqual(findEditor(undefined, probe([], true)), { cmd: 'flatpak', prefix: ['run', 'com.vscodium.codium'] });
});

test('override wins', () => {
    assert.deepStrictEqual(findEditor('/opt/my editor', probe(['code'])), { cmd: '/opt/my editor', prefix: [] });
    assert.deepStrictEqual(findEditor('codium', probe(['code', 'codium'])), { cmd: '/bin/codium', prefix: [] });
});

test('returns null when nothing is found', () => {
    assert.strictEqual(findEditor(undefined, probe([])), null);
});

test('keeps paths with spaces as single arguments on linux', () => {
    const spec = spawnSpec({ cmd: 'flatpak', prefix: ['run', 'x'] }, ['--install-extension', '/a b/x.vsix'], 'linux');
    assert.deepStrictEqual(spec, { file: 'flatpak', args: ['run', 'x', '--install-extension', '/a b/x.vsix'], options: {} });
});

test('quotes the command and arguments for a .cmd on win32', () => {
    const spec = spawnSpec({ cmd: 'C:\\Program Files\\VS\\code.cmd', prefix: [] }, ['C:\\My Dir\\x.vsix'], 'win32');
    assert.strictEqual(spec.options.shell, true);
    assert.strictEqual(spec.file, '"C:\\Program Files\\VS\\code.cmd"');
    assert.deepStrictEqual(spec.args, ['"C:\\My Dir\\x.vsix"']);
});
