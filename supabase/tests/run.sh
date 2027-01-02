#!/usr/bin/env bash
# Проверка правил на временной базе. Нужен PostgreSQL 15 или новее, запускать не от root.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}"
dir="$(mktemp -d)"
trap '"$bin/pg_ctl" -D "$dir/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
"$bin/initdb" -D "$dir/db" -U postgres -A trust -E UTF8 --no-locale >/dev/null
"$bin/pg_ctl" -D "$dir/db" -o "-k $dir -c listen_addresses=''" -l "$dir/log" -w start >/dev/null
cat "$here/local.sql" "$here"/../migrations/*.sql "$here/access.sql" "$here/money.sql" "$here/invites.sql" > "$dir/all.sql"
"$bin/psql" -h "$dir" -U postgres -qAt -v ON_ERROR_STOP=1 -f "$dir/all.sql" 2>&1 | grep -v '^$' | sed 's/^psql:[^ ]* //; s/^NOTICE:  //'
