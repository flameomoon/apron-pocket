#!/usr/bin/env bash
# Runs the migrations and the rule checks on an empty, throwaway Postgres database.
# Usage: TEST_DATABASE_URL=postgres://... npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."
: "${TEST_DATABASE_URL:?Set TEST_DATABASE_URL to an empty Postgres database that can be thrown away}"
run() { psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -q -o /dev/null "$@"; }
run -f tests/stub.sql
for file in migrations/*.sql; do run -f "$file"; done
run -f tests/rules.sql
echo "All database rules passed."
