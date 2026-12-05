#!/usr/bin/env node
'use strict';
const { spawn } = require('node:child_process');

const HELP = `Build or run the Big Dill extension from source.

  big-dill-extension build [--out <dir>] [--install] [--editor <cmd>]
  big-dill-extension dev [<workspace>] [--dir <dir>] [--watch] [--fresh] [--editor <cmd>]

build  writes big-dill-<version>.vsix to the current folder, or --out.
       --install also installs it.
dev    copies the source to ./big-dill-dev/<version>/ (or --dir), bundles it and
       opens the editor in development mode. An existing copy is reused so your
       edits survive; --fresh replaces it. --watch rebuilds until interrupted.

The editor is --editor, or the first of code, code-insiders, codium and the
VSCodium flatpak.`;

const log = (line) => console.log(line);

const run = (file, args, options) => new Promise((resolve) => {
    const child = spawn(file, args, { stdio: 'inherit', ...options });
    child.on('error', (err) => {
        console.error(`Could not start ${file}: ${err.message}`);
        resolve(127);
    });
    child.on('close', (code) => resolve(code ?? 1));
});

async function main(argv) {
    if (Number(process.versions.node.split('.')[0]) < 20) {
        console.error(`Node 20 or later is required; this is ${process.versions.node}.`);
        return 1;
    }
    const { parseArgs, UsageError } = require('../lib/args');
    try {
        const opts = parseArgs(argv);
        if (opts.command === 'help') {
            log(HELP);
            return 0;
        }
        const { findEditor } = require('../lib/editor');
        const command = opts.command === 'build' ? require('../lib/build').build : require('../lib/dev').dev;
        return await command(opts, { run, findEditor, log });
    } catch (err) {
        console.error(err.message);
        if (!(err instanceof UsageError)) return 1;
        console.error(`\n${HELP}`);
        return 2;
    }
}

main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
