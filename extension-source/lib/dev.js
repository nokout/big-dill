'use strict';
const path = require('node:path');
const { context } = require('./context');
const { spawnSpec } = require('./editor');
const { linkDependencies, prepareDevCopy } = require('./workcopy');

async function dev(opts, deps) {
    const { packageDir, sourceDir, version } = context(deps);
    const target = path.resolve(opts.dir ?? path.join('big-dill-dev', version));
    const { reused } = prepareDevCopy(sourceDir, target, opts.fresh);
    deps.log(reused ? `Reusing ${target} (--fresh replaces it)` : `Copied the source to ${target}`);
    linkDependencies(target, packageDir);

    if (await deps.run(process.execPath, ['esbuild.mjs'], { cwd: target }) !== 0) return 1;

    const editor = deps.findEditor(opts.editor);
    if (!editor) {
        deps.log(`No editor found. Open one with --extensionDevelopmentPath=${target}`);
        return 1;
    }
    const args = [`--extensionDevelopmentPath=${target}`];
    if (opts.workspace) args.push(path.resolve(opts.workspace));
    const spec = spawnSpec(editor, args);
    const launched = deps.run(spec.file, spec.args, spec.options).then((code) => {
        if (code !== 0) deps.log(`The editor exited with an error. The extension is at ${target}`);
        return code === 0 ? 0 : 1;
    });
    if (!opts.watch) return launched;

    // Some launchers (flatpak) do not return until the editor closes, so the
    // watcher must not wait for them.
    const watched = await deps.run(process.execPath, ['esbuild.mjs', '--watch'], { cwd: target });
    return watched === 0 ? launched : 1;
}

module.exports = { dev };
