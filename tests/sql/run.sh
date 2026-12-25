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

echo "=== the starter exam (12 questions, kept in tests/starter_exam)"
python3 build.py tests/starter_exam --out "$TMP/starter" --sql "$TMP/starter.sql" >/dev/null
fresh_db; install "$TMP/starter.sql"
play small_bank_suite.sql

echo "=== this app's exam (exam/)"
python3 build.py exam --out "$TMP/mine" --sql "$TMP/mine.sql" >/dev/null
python3 - "$TMP/duel_v2_mine.sql" <<'PY'
import json, sys
qs = json.load(open('exam/questions.json'))['questions']
key = [i for i, q in enumerate(qs) if not q.get('final') and not q.get('rows')]   # what build.py puts in the answer key
n, top = len(key), key[-1]; per = json.load(open('exam/exam.json'))['exam']['questionsPerExam']; e = top // per + 1
arr = lambda a: "array[" + ",".join("'%s'" % x for x in a) + "]"
src = open('tests/sql/duel_v2_suite.sql').read()
src = src.replace("= 1201,", "= %d," % n)
src = src.replace("public.duel_answers(862) = array['B','D'], 'question 862 has its corrected answer (B + D)'",
                  "public.duel_answers(0) = %s, 'question 0 has the answer in exam/questions.json'" % arr(qs[0]['a']))
src = src.replace("public.duel_answers(1046) = array['C'], 'question 1046 has its corrected answer (C)'",
                  "public.duel_answers(%d) = %s, 'the last question has the answer in exam/questions.json'" % (top, arr(qs[top]['a'])))
src = src.replace("public.duel_exam_count() = 19, 'the bank cuts into 19 exams'",
                  "public.duel_exam_count() = %d, 'the bank cuts into %d exams'" % (e, e))
src = src.replace("bool_and(x between 130 and 194)", "bool_and(x between %d and %d)" % (2 * per, 3 * per - 1))
src = src.replace("'all five from exam 3 (questions 130-194)'", "'all five from exam 3 (questions %d-%d)'" % (2 * per, 3 * per - 1))
last = sum(i >= (e - 1) * per for i in key)
src = src.replace("public.duel_find(25, 19)", "public.duel_find(25, %d)" % e)
src = src.replace("bool_and(x between 1170 and 1200)", "bool_and(x between %d and %d)" % ((e - 1) * per, top))
src = src.replace("'exam 19 draws from its 31 questions only'", "'exam %d draws from its %d questions only'" % (e, last))
open(sys.argv[1], 'w').write(src)
PY
fresh_db; install "$TMP/mine.sql"
PER=$(python3 -c "import json;print(json.load(open('exam/exam.json'))['exam']['questionsPerExam'])")
sed -e "s/::int between 130 and 194, 'from the exam chosen (Exam 3)'/::int between $((2*PER)) and $((3*PER-1)), 'from the exam chosen (Exam 3)'/" tests/sql/tournament_suite.sql > "$TMP/tournament_mine.sql"
docker cp "$TMP/duel_v2_mine.sql" $NAME:/tmp/duel_v2_mine.sql >/dev/null
docker cp "$TMP/tournament_mine.sql" $NAME:/tmp/tournament_mine.sql >/dev/null
for s in suite.sql exam_history_suite.sql duel_v2_mine.sql leaderboard_suite.sql tournament_mine.sql; do play $s; done
