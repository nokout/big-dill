'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { context } = require('./context');
const { spawnSpec } = require('./editor');
const { findPackageDir, linkDependencies } = require('./workcopy');

async function build(opts, deps) {
    const { packageDir, sourceDir, version } = context(deps);
    const out = path.resolve(opts.out ?? '.');
    const vsix = path.join(out, `big-dill-${version}.vsix`);
    fs.mkdirSync(out, { recursive: true });

    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'big-dill-build-'));
    try {
        fs.cpSync(sourceDir, copy, { recursive: true });
        linkDependencies(copy, packageDir);
        const vsce = path.join(findPackageDir('@vscode/vsce', packageDir), 'vsce');
        // vsce runs the production bundle itself, through vscode:prepublish.
        const code = await deps.run(process.execPath,
            [vsce, 'package', '--no-dependencies', '--no-rewrite-relative-links', '-o', vsix], { cwd: copy });
        if (code !== 0) return 1;
    } finally {
        fs.rmSync(copy, { recursive: true, force: true });
    }
    deps.log(`Built ${vsix}`);
    if (!opts.install) return 0;

    const editor = deps.findEditor(opts.editor);
    if (!editor) {
        deps.log(`No editor found. Install the extension yourself from ${vsix}`);
        return 1;
    }
    const spec = spawnSpec(editor, ['--install-extension', vsix, '--force']);
    if (await deps.run(spec.file, spec.args, spec.options) !== 0) {
        deps.log(`Installation failed. The extension is at ${vsix}`);
        return 1;
    }
    return 0;
}

module.exports = { build };
