#!/bin/sh
# Redraws the art in the README from the mirrors it shows.
set -eu
cd "$(dirname -- "$0")/.."

mkdir -p out art
blood build mary.main -o out/mary
for name in monthly-return monthly-return-locked; do
  ./out/mary draw "mirrors/aida/$name.mirror" -o "art/$name.svg"
done
