'use strict';
// Regenerates npm-shrinkwrap.json. npm cannot shrinkwrap a workspace member in
// place, so resolve in a scratch directory outside the repository. The result is
// committed so that every pack of the same commit produces identical bytes.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'big-dill-shrinkwrap-'));
try {
    fs.copyFileSync(path.join(root, 'package.json'), path.join(scratch, 'package.json'));
    execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund',
        '--registry=https://registry.npmjs.org/'], { cwd: scratch, stdio: 'inherit', shell: process.platform === 'win32' });
    fs.copyFileSync(path.join(scratch, 'package-lock.json'), path.join(root, 'npm-shrinkwrap.json'));
} finally {
    fs.rmSync(scratch, { recursive: true, force: true });
}
