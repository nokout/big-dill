#!/usr/bin/env bash
# Installs the packed tarball outside the repository, builds from it, and checks
# the result against a VSIX built from extension/. Run from anywhere; needs the
# workspace installed (npm ci) and `unzip`.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
work="$(mktemp -d "${TMPDIR:-/tmp}/big dill smoke.XXXXXX")"
trap 'rm -rf "$work"' EXIT

echo "==> pack"
(cd "$root/extension-source" && npm pack --silent --pack-destination "$work" >/dev/null)
tarball="$(ls "$work"/*.tgz)"
tar -tzf "$tarball" > "$work/tarball.txt"
grep -qx 'package/npm-shrinkwrap.json' "$work/tarball.txt" || { echo "tarball is missing npm-shrinkwrap.json" >&2; exit 1; }
if grep -E '\.vsix$|^package/extension/dist/' "$work/tarball.txt"; then
    echo "tarball contains build output" >&2; exit 1
fi

echo "==> install"
mkdir "$work/project"
cd "$work/project"
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund "$tarball" >/dev/null

echo "==> build from the installed package"
npx --no-install big-dill-extension build --out out

echo "==> reference build from extension/"
(cd "$root/extension" && "$root/node_modules/.bin/vsce" package --no-dependencies --no-rewrite-relative-links -o "$work/reference.vsix" >/dev/null)

diff <(unzip -Z1 "$work/reference.vsix" | sort) <(unzip -Z1 out/*.vsix | sort)
echo "==> file lists match"
