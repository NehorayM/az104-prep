# Content formats added in the v2 upgrade

Everything here is checked by `node tools/validate.mjs` (add file paths to check only those files).
All text is **original**. Never copy exam dumps, Microsoft Learn exam items, or Microsoft lab text.
English, short plain sentences, official Azure names. Facts must be true on 2026-12-21; if a
number cannot be confirmed on learn.microsoft.com, leave it out. No AZ-305/AZ-500 depth.

Objective ids (`obj`) are the 82 in `inbox/objectives.md`. Section numbers (`s`) are its `§n`.

## Questions — `exam/bank/new-d<domain>.json` and `exam/bank/final-d<domain>.json`
`{"questions":[ ... ]}`. Common fields:

| field | meaning |
|---|---|
| `id` | `v2-d<domain>-001`, … or `fin-d<domain>-001`, … unique |
| `s`,`obj`,`lvl` | section number, objective id, difficulty 1 easy / 2 medium / 3 hard |
| `type` | `single` `multi` `yn` `match` `order` `hot` `perm` `cli` `ps` `iac` `kql` `net` |
| `q` | the stem. For `multi` end with "(Select TWO.)" |
| `w` | explanation. Says why the answer is right and why **every** wrong option fails, naming the letter as `(B)` |
| `x` | one-line takeaway |
| `ref` | the exact learn.microsoft.com page that proves the answer |
| `ex` | optional exhibit in Markdown: tables, ```fenced code```, short text. Use `\n` |
| `dia` | optional diagram (below) |
| `case` / `series` | id shared by the questions of one case study / yes-no series. Put them next to each other |

**Lettered kinds** (`single`, `multi`, `yn`, and any type that uses options): `"o":["text",…]` (4, or 5–6 for
multi; exactly Yes/No for yn) and `"a":["B"]`.
**Grid kinds** (`match`, `hot`, `perm`, and also `cli`/`ps`/`iac`/`kql`/`net` when completing blanks): no `o`/`a`; instead
`"rows":[{"t":"row label","c":["choice","choice",…],"a":1}, …]` — 2–5 rows, `a` = index of the right choice.
For completion, put the command/file in `ex` with ①②③ marking the blanks and label the rows ①②③.
In `w`, explain row by row ("Row 1: …"). Matching: give all rows the same choice list.
**Order**: `"steps":["first","second",…]` in the right order (3–5) and optional `"extra":["distractor step"]`.

Case studies: one record per case in the same file's top-level `"cases":{"cs-d0-1":{"title":"…","tabs":[["Overview","md"],["Current environment","md"],["Requirements","md"],["Problem statements","md"]],"dia":{…}}}`.
The question stem does not repeat the case. 5–6 questions per case, realistic, 200–350 words of case text, multi-tab.

Quality rules the validator measures over each file:
- the right option is the single longest one in **at most 30%** of lettered single questions; the longest and shortest options of a question should be close in length;
- right-answer letters spread evenly (each of A–D 18–32%); no "all of the above";
- no two questions test the same fact in the same way, inside the file or against `exam/questions.json`.

## Edits to existing questions — `exam/bank/edit-d<domain>.json`
`{"edits":[{"id":"au-115","why":"what was wrong","q":…,"o":[["A","…"],…],"a":[…],"w":…,"x":…,"ref":…}]}` — only the changed fields; `o` keeps its letters.
Add `"newKey":1` when the right letter or the meaning changed.
`"refs":{"au-205":"https://learn…", …}` in the same file gives **every** existing question of the domain its page.

## Diagram `dia`
`{"alt":"one sentence","n":[{"id":"vm1","t":"VM1","s":"10.1.0.4","c":0,"r":0,"g":"VNet1"}],"l":[["vm1","vm2","TCP 443"]]}` — nodes on a grid
(column `c` 0–3, row `r` 0–4), `g` draws a labelled frame around the nodes that share it, links are arrows with an optional label.

## Labs — `exam/labs/lab-NN.json` (one object per file)
```
{"id":"lab-01","n":1,"title":"…","dom":0,"core":true,"objs":["1.3.6"],"goal":"…",
 "prereq":["…"],"perms":["Owner on a test subscription"],"lic":"…","min":25,"cost":"…","dia":{…},
 "start":"starting configuration, names included",
 "steps":[{"do":"one action, exact blade and button names","set":[["Name","rg-az104-lab01"]],"cli":"optional command","ps":"optional command","expect":"what you see"}],
 "check":[["what to verify","expected result"]],            // 3+; include one that must FAIL (denied, blocked)
 "trouble":[["symptom","cause","fix"]],                      // 3+
 "challenge":{"task":"same skill, new scenario, no instructions","done":["observable proof", "…"]},
 "clean":["…"],"cleanCheck":"how to prove nothing is left and nothing is billing","refs":["https://learn…"],"sim":"sim-01"}
```
Self-contained: a lab creates what it needs, or names the exact earlier lab in `prereq` and says how to build the missing part. Never open RDP/SSH to the internet: use Bastion or Run command. Never ask for real credentials or paste a key/SAS into the app.

## Simulated labs — `exam/sims/sim-NN.json`
A portal-like form that reacts the way Azure does. 3–5 stages; at least one stage is a **broken** configuration to diagnose and fix.
```
{"id":"sim-01","lab":"lab-01","title":"…","story":"…","dia":{…},
 "stages":[{"t":"Create the budget","task":"what to achieve (requirements, not clicks)",
   "tools":[{"label":"Effective routes","out":"markdown output"}],               // optional evidence buttons
   "fields":[{"id":"amount","label":"Amount","type":"num","def":""},
             {"id":"scope","label":"Scope","type":"select","opts":["…","…"],"def":"","help":"…"},
             {"id":"lock","label":"…","type":"check","def":false},{"id":"cidr","label":"…","type":"text","def":""}],
   "rules":[{"when":{"f":"cidr","op":"overlap","v":"10.0.0.0/16"},"msg":"Azure-style error or symptom, says what is wrong but not the exact fix"}],
   "ok":"what now works and why","answer":{"amount":"50"}}]}
```
A stage passes when **no** rule matches. `when`: `{"f","op","v"}` or `{"all":[…]}` `{"any":[…]}` `{"not":{…}}`; ops
`eq ne in nin re nre lt gt lte gte empty cidr ncidr inside outside overlap`; `v` may be `{"f":"otherField"}`; earlier stages' fields are readable. Field ids are unique in the sim.
Every rule must be reachable; the defaults must fail at least one rule; `answer` must pass all of them (the validator runs both).

## Exercises — `exam/exercises/<name>.json` = `{"items":[…]}`
Common: `id` (unique), `kind`, `ch` (chapter number 17–24), `obj`, `title`, `task`, `hint`, `why` (shown after), `trouble`:true when it is a troubleshooting task, `ref`.
- `cmd`: `"shell":"cli"|"ps"`, `"accept":[{"cmd":"az vm deallocate","req":{"--resource-group|-g":"rg-web","--name|-n":"vm1"},"opt":["--no-wait"]}]`, `"sol":"full command"`, `"out":"realistic output"`. Every value needed is in `task`. `"*"` accepts any value, `"/regex/"` a pattern. Optional `"start"`: a broken command to repair.
- `kql`: `"start"` (optional, broken or partial query), `"sol"`, `"ordered":true` if order matters. Runs on `exam/kql_data.json` (Heartbeat, Perf, AzureActivity, StorageBlobLogs; "now" is 2026-12-01T12:00Z). The interpreter supports where project project-away extend summarize count take distinct sort/order top join render, and the functions in `engine/src/kql.js`.
- `net`: `"topo":{…}` as read by `engine/src/net.js` (`vnets[{n,space,subnets[{n,p,nsg,rt,nat}],gw}]`, `nics[{vm,ip,nsg,asg,listens,fwd,pip,off}]`, `nsgs{name:[{p,n,dir:"in|out",act,proto,src,dst,port}]}`, `rts{name:[{p,hop,ip}]}`, `peerings[{from,to,fwd}]` (one entry per direction), `dns[{host,zone,ip,links}]`, `onprem[]`), `"flows":[{"from","to","port","proto","name"?,"at":"ok|nsg|route|peering|dns|app|egress|publicip"}]` (2–4; the validator recomputes `at`), `"dia"`. The learner predicts each flow's result.
- `rbac`: `"model":{scopes,groups,assign,deny,locks}` and `"asks":[{"who","act","at","ok":true}]` with roles and actions from `engine/src/rbac.js` (validator recomputes `ok`). 4–6 asks.
- `tpl`: `"lang":"arm"|"bicep"`, `"start"` (full file with the defect or the thing to change), `"checks":[{"re":"regex","not":false,"msg":"what is still wrong"}]` (case-insensitive, multiline), `"sol"` (full file). `start` must fail, `sol` must pass; ARM files must be valid JSON.
- `num`: `"q"`, `"ans"`, `"tol":0`, `"unit"`. - `mc`: `"o":[…]`, `"a":0`, optional `"code"`.

## Chapters — `exam/study/17-….md` onward: the Markdown of FORMATS.md
Extra front matter: `objs: 1.1.1, 1.1.2` and `labs: lab-02, lab-03`. End each `##` topic about a service with links: `Docs: [name](https://learn.microsoft.com/…)`.
A block may be marked `::cli` … `::ps` … `::end` to show Azure CLI and PowerShell side by side.
One line `exercise: <id>` places an interactive exercise in the text.
`Check yourself`: 12 questions, same length/letter rules.
