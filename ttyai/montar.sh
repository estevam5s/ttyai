#!/bin/bash
# Monta a ttyai para todos os sistemas e deixa um .tar.gz por alvo, com a soma de conferência.
# Um alvo por vez: o executável cru sai do disco depois de empacotado, menos o linux-x64, que o deploy da VPS usa.
# Uso: bash ttyai/montar.sh 1.0.0 [pasta de saída] [alvo ...]
set -euo pipefail
V=$1; S=${2:-$PWD/dist-ttyai}; cd "$(dirname "$0")/.."; shift; shift || true
ALVOS=("$@")
[ ${#ALVOS[@]} -gt 0 ] || ALVOS=(linux-x64 linux-arm64 linux-x64-baseline linux-arm64-musl linux-x64-musl linux-x64-baseline-musl darwin-arm64 darwin-x64 darwin-x64-baseline windows-arm64 windows-x64 windows-x64-baseline)
mkdir -p "$S/$V" "$S/bruto"; PULA=
for A in "${ALVOS[@]}"; do
  OPENCODE_TARGET=$A OPENCODE_CHANNEL=latest OPENCODE_VERSION=$V bun run --cwd packages/cli script/build.ts --skip-web-ui $PULA --outdir="$S/passo"
  PULA=--skip-install
  d="$S/passo/cli-$A"; cp LICENSE "$d/bin/LICENSE.txt"
  COPYFILE_DISABLE=1 tar --no-xattrs --no-mac-metadata -czf "$S/$V/ttyai-$A.tar.gz" -C "$d/bin" .
  [ "$A" != linux-x64 ] || { rm -rf "$S/bruto/cli-$A"; mv "$d" "$S/bruto/"; }
  rm -rf "$S/passo"
done
cd "$S/$V" && shasum -a 256 *.tar.gz > SOMAS.txt && cat SOMAS.txt
