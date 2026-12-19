#!/usr/bin/env bash
# Sets up Skyforge's own browser suite against a build of examples/saa-c03 (the engine's
# regression test — see tests/README.md).
#
#   tests/skyforge/prepare.sh ../claude      # the path to a Skyforge checkout
#   python3 -m http.server 8000              # then http://localhost:8000/_check/saa/index.html?test=1
#
# In the page (tab in front):
#   eval(await (await fetch('/_check/qa_each.js')).text()); await QA_EACH('/_check/qa_bank.js');
#   await QA_BANK();  await QA_UI();
set -euo pipefail
cd "$(dirname "$0")/../.."
SKY="${1:?the path to a Skyforge checkout, e.g. ../claude}"
python3 build.py examples/saa-c03 --out _check/saa --sql _check/saa/setup.sql --id academy
sed -e "s#fetch('/index.html?'#fetch('/_check/saa/index.html?'#" \
    -e "s#fetch('/qa_bank.js'#fetch('/_check/qa_bank.js'#" \
    -e "s#fetch('/supabase_duel_v2.sql?'#fetch('/_check/saa/setup.sql?'#" \
    "$SKY/qa_bank.js" > _check/qa_bank.js
cp tests/skyforge/qa_each.js _check/qa_each.js
echo "ready: open /_check/saa/index.html?test=1"
