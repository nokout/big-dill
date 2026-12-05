'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const CANDIDATES = ['code', 'code-insiders', 'codium'];
const FLATPAK_ID = 'com.vscodium.codium';

const systemProbe = {
    onPath(name) {
        const extensions = process.platform === 'win32'
            ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';')
            : [''];
        for (const dir of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
            for (const ext of extensions) {
                const candidate = path.join(dir, name + ext.toLowerCase());
                if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
            }
        }
        return null;
    },
    hasFlatpak: (id) => spawnSync('flatpak', ['info', id], { stdio: 'ignore' }).status === 0,
};

function findEditor(override, probe = systemProbe) {
    if (override) return { cmd: probe.onPath(override) ?? override, prefix: [] };
    for (const name of CANDIDATES) {
        const found = probe.onPath(name);
        if (found) return { cmd: found, prefix: [] };
    }
    if (probe.hasFlatpak(FLATPAK_ID)) return { cmd: 'flatpak', prefix: ['run', FLATPAK_ID] };
    return null;
}

// Windows editors are .cmd scripts, which Node will only start through a shell,
// and a shell receives one string: everything has to be quoted by hand.
function spawnSpec(editor, args, platform = process.platform) {
    const all = [...editor.prefix, ...args];
    if (platform === 'win32' && /\.(cmd|bat)$/i.test(editor.cmd)) {
        const quote = (value) => `"${value}"`;
        return { file: quote(editor.cmd), args: all.map(quote), options: { shell: true } };
    }
    return { file: editor.cmd, args: all, options: {} };
}

module.exports = { findEditor, spawnSpec };
