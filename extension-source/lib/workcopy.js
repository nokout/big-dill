'use strict';
const fs = require('node:fs');
const path = require('node:path');

const MARKER = '.big-dill-dev.json';
// What esbuild.mjs imports. vsce is run by path, so it needs no link.
const LINKED = ['esbuild', '@nokout/big-dill-core'];

function findPackageDir(name, fromDir) {
    for (let dir = path.resolve(fromDir); ; dir = path.dirname(dir)) {
        const candidate = path.join(dir, 'node_modules', name);
        if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
        if (dir === path.dirname(dir)) throw new Error(`Cannot find the ${name} package from ${fromDir}`);
    }
}

// esbuild.mjs is ESM, which ignores NODE_PATH, so the copy needs a node_modules
// of its own. Links are refreshed every time because an npx cache path can move.
function linkDependencies(copyDir, fromDir) {
    for (const name of LINKED) {
        const link = path.join(copyDir, 'node_modules', name);
        const existing = fs.lstatSync(link, { throwIfNoEntry: false });
        if (existing && !existing.isSymbolicLink()) continue; // the user installed their own
        if (existing) fs.unlinkSync(link);
        fs.mkdirSync(path.dirname(link), { recursive: true });
        fs.symlinkSync(fs.realpathSync(findPackageDir(name, fromDir)), link, 'junction');
    }
}

function prepareDevCopy(sourceDir, targetDir, fresh) {
    if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0) {
        if (!fs.existsSync(path.join(targetDir, MARKER))) {
            throw new Error(`${targetDir} is not empty and was not created by this command. Choose another --dir.`);
        }
        if (!fresh) return { reused: true };
        fs.rmSync(targetDir, { recursive: true, force: true });
    }
    fs.cpSync(sourceDir, targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, MARKER), `${JSON.stringify({ createdBy: '@nokout/big-dill-extension' })}\n`);
    return { reused: false };
}

module.exports = { findPackageDir, linkDependencies, prepareDevCopy };
