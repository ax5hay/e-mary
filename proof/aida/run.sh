#!/bin/sh
# Runs Aida's submission service against a throwaway PostgreSQL, first as it is and then with the
# lock. Everything it creates is removed when it ends.
set -eu

commit=a1dbe7af8f6f71e824e4542d2b72e51868dabc59
here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
work=$(mktemp -d)
container="e-mary-proof-$$"

for tool in docker git node npm; do
  command -v "$tool" >/dev/null || { echo "this proof needs $tool" >&2; exit 2; }
done

clean_up() {
  docker rm --force "$container" >/dev/null 2>&1 || :
  rm -rf -- "$work"
}
trap clean_up EXIT
trap 'exit 130' INT TERM

echo "Fetching Aida at $commit and starting PostgreSQL."
docker run --detach --name "$container" --env POSTGRES_PASSWORD=proof \
  --publish 127.0.0.1::5432 postgres:16-alpine >/dev/null
git clone --quiet https://github.com/ax5hay/AIDA "$work/aida"
git -C "$work/aida" -c advice.detachedHead=false checkout --quiet "$commit"
cp -R "$work/aida" "$work/aida-locked"
git -C "$work/aida-locked" apply "$here/lock.patch"

cp "$here/package.json" "$here/package-lock.json" "$here/tsconfig.json" "$here"/*.ts "$work/"
cd "$work"
npm ci --silent --no-audit --no-fund

port=$(docker port "$container" 5432/tcp | head -n 1 | sed 's/.*://')
export DATABASE_URL="postgresql://postgres:proof@127.0.0.1:$port/postgres"
tries=0
until docker exec "$container" pg_isready --quiet --host 127.0.0.1; do
  tries=$((tries + 1))
  [ "$tries" -lt 60 ] || { echo "PostgreSQL did not start" >&2; exit 1; }
  sleep 1
done
npx prisma generate --schema aida/packages/db/prisma/schema.prisma >/dev/null 2>&1
npx prisma db push --schema aida/packages/db/prisma/schema.prisma --skip-generate >/dev/null 2>&1

race() {
  npx esbuild race.ts --bundle --platform=node --outfile="$1.js" --log-level=error \
    --tsconfig=tsconfig.json \
    --alias:aida-service="./$1/apps/parity-api/src/parity/parity.service.ts" \
    --alias:@aida/db=./database.ts \
    --alias:@aida/parity-core="./$1/packages/parity-core/src/index.ts" \
    --external:@prisma/client --external:@nestjs/websockets \
    --external:class-transformer --external:class-validator
  node "$1.js"
}

echo
echo "Aida as it is"
race aida
echo
echo "Aida with one lock per facility and month"
race aida-locked
