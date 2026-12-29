#!/bin/sh
# Everything a change must pass. Automated checks run this same file, so a pass here means the
# same thing there.
set -eu
cd "$(dirname -- "$0")/.."

mkdir -p out

# The observatory's page is bound into Blood source, so the two have to match.
./tools/bind.sh "$PWD/out/bound.blood"
cmp out/bound.blood pkg/observatory/bound.blood || { echo "run tools/bind.sh and commit the result" >&2; exit 1; }

blood check
blood lint
blood test
blood test pkg/atlas/atlas_tests.blood -k "model checker" --seeds 0:300
blood test pkg/mirror/reader_tests.blood -k "without crashing" --seeds 0:300

blood build mary.main -o out/mary

# The published mirrors must keep giving the answers the documentation describes.
expect() {
  wanted=$1
  shift
  code=0
  ./out/mary "$@" >/dev/null || code=$?
  [ "$code" -eq "$wanted" ] || { echo "mary $* exited with $code, not $wanted" >&2; exit 1; }
}
expect 1 look mirrors/aida/monthly-return.mirror
expect 1 echo mirrors/aida/monthly-return.mirror mirrors/aida/monthly-return.echo
expect 0 look mirrors/aida/monthly-return-locked.mirror
expect 0 echo mirrors/aida/monthly-return-locked.mirror mirrors/aida/monthly-return-locked.echo

# The art in the README is drawn by the program, so it has to match what the program draws today.
for name in monthly-return monthly-return-locked; do
  ./out/mary draw "mirrors/aida/$name.mirror" -o "out/$name.svg"
  cmp "out/$name.svg" "art/$name.svg" || { echo "run tools/draw.sh and commit the new art" >&2; exit 1; }
done

echo "Everything passed."
