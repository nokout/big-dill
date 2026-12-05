'use strict';
const util = require('node:util');

class UsageError extends Error {}

const OPTIONS = {
    build: { out: { type: 'string' }, install: { type: 'boolean' }, editor: { type: 'string' } },
    dev: { dir: { type: 'string' }, watch: { type: 'boolean' }, fresh: { type: 'boolean' }, editor: { type: 'string' } },
};

function parseArgs(argv) {
    const [command, ...rest] = argv;
    const wantsHelp = command === undefined || argv.some((a) => a === '--help' || a === '-h');
    if (wantsHelp) return result('help', {}, []);
    if (!Object.hasOwn(OPTIONS, command)) throw new UsageError(`Unknown command: ${command}`);

    let parsed;
    try {
        parsed = util.parseArgs({ args: rest, options: OPTIONS[command], strict: true, allowPositionals: true });
    } catch (err) {
        throw new UsageError(err.message);
    }
    const allowed = command === 'dev' ? 1 : 0;
    if (parsed.positionals.length > allowed) {
        throw new UsageError(`Unexpected argument: ${parsed.positionals[allowed]}`);
    }
    return result(command, parsed.values, parsed.positionals);
}

function result(command, values, positionals) {
    return {
        command,
        out: values.out,
        install: values.install ?? false,
        workspace: positionals[0],
        dir: values.dir,
        watch: values.watch ?? false,
        fresh: values.fresh ?? false,
        editor: values.editor,
    };
}

module.exports = { parseArgs, UsageError };
