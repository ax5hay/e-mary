#!/bin/sh
# Binds the observatory's page into Blood source, because Blood cannot embed files yet.
# Edit the files in pkg/observatory/page and run this again.
set -eu
cd "$(dirname -- "$0")/../pkg/observatory"

{
  echo '/// The observatory page, bound by tools/bind.sh from the files in `page/`. Do not edit it here.'
  echo 'namespace observatory'
  for part in 'STYLE css' 'BODY html' 'SCRIPT js'; do
    name=${part% *}
    file="page/page.${part#* }"
    if grep -q '"##' "$file"; then echo "$file must not contain a quote followed by ##" >&2; exit 1; fi
    printf '\npriv const %s: str = r##"' "$name"
    cat "$file"
    printf '"##\n'
  done
} > "${1:-bound.blood}"
