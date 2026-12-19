#!/usr/bin/env bash
# Installs supabase/setup.sql into a throwaway Postgres (docker) and plays every game on it.
#
#   tests/sql/run.sh            the SAA-C03 example (the full suites are written against it)
#                               and then the starter exam (a bank smaller than a tournament)
#
# harness.sql stands in for the parts of Supabase the SQL expects (auth.users, auth.uid(),
# the anon/authenticated roles), so the real file runs unmodified.
set -euo pipefail
cd "$(dirname "$0")/../.."
NAME=forgesqltest
TMP=$(mktemp -d)
cleanup(){ docker rm -f $NAME >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

fresh_db(){
  docker rm -f $NAME >/dev/null 2>&1 || true
  docker run -d --rm --name $NAME -e POSTGRES_PASSWORD=test -e POSTGRES_DB=forge postgres:15-alpine >/dev/null
  until docker exec $NAME pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
  sleep 1
  docker cp tests/sql/. $NAME:/tmp/ >/dev/null
  docker exec -e PGOPTIONS="-c client_min_messages=warning" $NAME psql -U postgres -d forge -q -v ON_ERROR_STOP=1 -f /tmp/harness.sql >/dev/null
}
install(){   # the whole backend, twice: it has to be safe to run again
  docker cp "$1" $NAME:/tmp/setup.sql >/dev/null
  docker exec -e PGOPTIONS="-c client_min_messages=warning" $NAME psql -U postgres -d forge -q -v ON_ERROR_STOP=1 -f /tmp/setup.sql >/dev/null
  docker exec -e PGOPTIONS="-c client_min_messages=warning" $NAME psql -U postgres -d forge -q -v ON_ERROR_STOP=1 -f /tmp/setup.sql >/dev/null
  echo "PASS  setup.sql installs, and installs again over itself"
}
play(){
  echo "--- $1"
  docker exec $NAME psql -U postgres -d forge -f /tmp/$1 2>&1 \
    | grep -E "PASS|FAIL|ERROR" | sed 's/^psql:[^ ]* //;s/^NOTICE:  //'
}

echo "=== the SAA-C03 example"
python3 build.py examples/saa-c03 --out "$TMP/saa" --sql "$TMP/saa.sql" >/dev/null
fresh_db; install "$TMP/saa.sql"
for s in suite.sql exam_history_suite.sql duel_v2_suite.sql leaderboard_suite.sql tournament_suite.sql; do play $s; done

echo "=== the starter exam (12 questions)"
python3 build.py exam --out "$TMP/starter" --sql "$TMP/starter.sql" >/dev/null
fresh_db; install "$TMP/starter.sql"
play small_bank_suite.sql
