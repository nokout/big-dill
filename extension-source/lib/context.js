'use strict';
const fs = require('node:fs');
const path = require('node:path');

function context(deps) {
    const packageDir = deps.packageDir ?? path.resolve(__dirname, '..');
    const sourceDir = path.join(packageDir, 'extension');
    const { version } = JSON.parse(fs.readFileSync(path.join(sourceDir, 'package.json'), 'utf8'));
    return { packageDir, sourceDir, version };
}

module.exports = { context };
