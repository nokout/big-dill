# @nokout/big-dill-extension

The [Big Dill](https://github.com/nokout/big-dill) VS Code extension **as source
code**. This package contains no prebuilt bundle or `.vsix`: you build it, or run
it in development mode, on your own machine. It installs nothing by itself.

Requires Node 20 or later, and VS Code or VSCodium 1.87 or later. The extension
also needs the [`pytest-big-dill`](https://github.com/nokout/big-dill/tree/main/pytest-plugin)
plugin in your Python environment.

## Build and install

```bash
npx @nokout/big-dill-extension build --install
```

| Option | Effect |
|---|---|
| `--out <dir>` | Where to write `big-dill-<version>.vsix` (default: current folder) |
| `--install` | Install it into your editor |
| `--editor <cmd>` | Editor command to use |

There are no automatic updates. Run the command again to move to a new version.

## Development mode

```bash
npx @nokout/big-dill-extension dev path/to/your/project --watch
```

This copies the source to `./big-dill-dev/<version>/`, bundles it, and opens your
editor with the extension loaded from that copy.

| Option | Effect |
|---|---|
| `--dir <dir>` | Put the copy somewhere else |
| `--watch` | Rebuild when you edit, until interrupted. Run *Developer: Reload Window* to pick changes up |
| `--fresh` | Replace the copy, **discarding your edits** |
| `--editor <cmd>` | Editor command to use |

An existing copy is reused. The command refuses to write into a non-empty folder
it did not create.

## Known limitation

With `@nokout/big-dill-core` 0.1.0, a build can fail with
`Could not resolve "@cucumber/messages"` if npm does not hoist that package, for
example with `--install-strategy=nested`. The default `npx` layout is unaffected.

## Editors

Without `--editor`, the first of `code`, `code-insiders`, `codium` and the
VSCodium flatpak is used.

The flatpak cannot read your system's `/tmp`. Keep the `.vsix` (`--out`) and the
development copy (`--dir`) somewhere else, such as under your home folder.

## Install scripts

Three dependencies declare install scripts: `esbuild`, and `keytar` and
`@vscode/vsce-sign` (both from `@vscode/vsce`). `keytar` is optional and, by
default, tries to download a native binary from GitHub. Building does not need
any of these scripts, so you can turn them off:

```bash
npx --ignore-scripts @nokout/big-dill-extension build
```

## Licences

This package and the extension are MIT. Its build dependencies have their own
terms. In particular `@vscode/vsce-sign`, installed by `@vscode/vsce`, is
proprietary Microsoft software with restrictions on which products it may be used
with. These commands do not run it.
