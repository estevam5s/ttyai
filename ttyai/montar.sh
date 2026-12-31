#!/bin/bash
# Monta a ttyai para todos os sistemas e deixa um .tar.gz por alvo, com a soma de conferência.
# Uso: bash ttyai/montar.sh 1.0.0 [pasta de saída]
set -euo pipefail
V=$1; S=${2:-$PWD/dist-ttyai}; cd "$(dirname "$0")/.."
OPENCODE_CHANNEL=latest OPENCODE_VERSION=$V bun run --cwd packages/cli script/build.ts --skip-web-ui --outdir="$S/bruto"
mkdir -p "$S/$V"
for d in "$S"/bruto/cli-*; do
  n=ttyai-$(basename "$d" | sed 's/^cli-//')
  cp LICENSE "$d/bin/LICENSE.txt"
  COPYFILE_DISABLE=1 tar --no-xattrs --no-mac-metadata -czf "$S/$V/$n.tar.gz" -C "$d/bin" .
done
cd "$S/$V" && shasum -a 256 *.tar.gz > SOMAS.txt && cat SOMAS.txt
