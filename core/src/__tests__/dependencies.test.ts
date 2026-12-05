import * as fs from 'fs';
import * as path from 'path';

const src = path.resolve(__dirname, '..');
const manifest = require('../../package.json');

function sources(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name === '__tests__') return [];
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? sources(full) : [full];
    });
}

test('every package imported by core is a declared dependency', () => {
    const imported = sources(src).flatMap((file) =>
        [...fs.readFileSync(file, 'utf8').matchAll(/from '(@[\w-]+\/[\w.-]+)[^']*'/g)].map((m) => m[1]));
    expect(imported.length).toBeGreaterThan(0);
    const undeclared = [...new Set(imported)].filter((name) => !manifest.dependencies[name]);
    expect(undeclared).toEqual([]);
});
