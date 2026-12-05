'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { parseArgs, UsageError } = require('../lib/args');

test('parses build with out, install and editor', () => {
    assert.deepStrictEqual(parseArgs(['build', '--out', 'o', '--install', '--editor', 'codium']),
        { command: 'build', out: 'o', install: true, workspace: undefined, dir: undefined, watch: false, fresh: false, editor: 'codium' });
});

test('parses dev with workspace, dir, watch and fresh', () => {
    assert.deepStrictEqual(parseArgs(['dev', 'ws', '--dir', 'd', '--watch', '--fresh']),
        { command: 'dev', out: undefined, install: false, workspace: 'ws', dir: 'd', watch: true, fresh: true, editor: undefined });
});

test('no arguments and --help give help', () => {
    for (const argv of [[], ['--help'], ['-h'], ['build', '--help']]) assert.strictEqual(parseArgs(argv).command, 'help');
});

test('rejects unknown command, unknown flag, missing flag value, and a flag from the other command', () => {
    for (const argv of [['bild'], ['build', '--nope'], ['build', '--out'], ['build', '--watch'], ['dev', '--install'],
        ['build', 'extra'], ['dev', 'a', 'b']]) {
        assert.throws(() => parseArgs(argv), UsageError, argv.join(' '));
    }
});
