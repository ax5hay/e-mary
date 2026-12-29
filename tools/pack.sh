#!/bin/sh
# Builds the optimised program and packs it as ARCHIVE. With a VERSION, it refuses to pack a
# program that calls itself something else.
set -eu
[ "$#" -ge 1 ] || { echo "usage: tools/pack.sh ARCHIVE [VERSION]" >&2; exit 2; }
cd "$(dirname -- "$0")/.."

mkdir -p out/pack
blood build mary.main --release -o out/pack/mary
said=$(./out/pack/mary --version)
if [ "$#" -ge 2 ]; then
  case "$said" in
    *" $2") ;;
    *) echo "the program says \"$said\", but the release is $2" >&2; exit 1 ;;
  esac
fi
cp LICENSE out/pack/LICENSE
tar -czf "$1" -C out/pack mary LICENSE
echo "Packed $said into $1."
