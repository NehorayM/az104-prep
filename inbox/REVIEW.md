# Things to check yourself

Each item says why it is here. The bank's answers were verified against Microsoft's
documentation; these are the places where that verification left a doubt, or where I made a
choice you may want to change.

## Exam facts
- **Number of questions per paper (50).** Microsoft does not publish AZ-104's question count;
  its exam-duration page says most exams have 40–60. 50 is the most widely reported figure,
  and 100 minutes / 50 = 120 seconds per question.
- **Domain weights.** Microsoft gives ranges (20–25, 15–20, 20–25, 15–20, 10–15). The app needs
  one number each, so it uses the midpoints rounded to a total of 100: 24, 19, 24, 19, 14.
- **Score scale 1–1000.** The study guide says 700 is the pass mark but does not print the
  scale on that page; Microsoft's scoring documentation reports scores from 1 to 1000.
- **Exam time.** The AZ-104 page says 100 minutes. Microsoft's duration page says exams that
  may contain labs get 120 minutes, and the AZ-104 page says it "may have interactive
  components". The app uses 100 minutes.
- **Your workbook's "update reported on November 24, 2026".** Microsoft's study guide (page
  updated 2026-11-30, read 2026-12-19) shows only the April 17, 2026 outline and announces no
  newer one. I followed Microsoft's page.

## Questions from your workbook (bank ids wb-001 … wb-278)
All 278 were converted from the English side (QS_EN) and every answer key was checked against
Microsoft's documentation. **No key was found wrong.** What changed, and why:

- **Format conversions (app shows single and multiple choice only):** the 13 matching and 5
  ordering questions each became one question with four full candidate pairings or sequences,
  one of them right (wb-193 … wb-210, wb-216, wb-235). Tables inside stems became plain prose.
  Case-study questions carry the full case text in each stem. "(Choose two)" became
  "(Select TWO.)". The options were re-ordered for letter balance; their wording is unchanged.
- **Small wording fixes (please glance at them):**
  - wb-058 — option "A new assignment takes effect after about 30 minutes" now reads "takes a
    few minutes to take effect". Microsoft's documentation now says about five minutes. The
    same 30-minute figure is in your workbook's numbers table (Azure Policy).
  - wb-024 — "What is required?" → "What should you deploy?" (Bastion's Developer SKU needs no
    dedicated subnet, so "required" was not strictly true).
  - wb-079 — "overwrote a file" → "overwrote a blob" (every option is a Blob Storage feature).
  - wb-081 — "Which authentication method?" → "Which identity-based authentication method?"
    (the storage account key would technically also mount the share).
  - wb-212 — "In the template from the previous question" → "In a template, the storage
    account's location is …" (in the app the previous question is a different one).
- **Kept, with a note on screen:** wb-145 (VM insights Map / Dependency agent) — the feature is
  deprecated: no new onboarding since 2025-09-30, retirement 2028-06-30. The exam may still ask.
- **Topics outside the April 2026 outline, kept and filed under the nearest objective:**
  administrative units (wb-033), custom roles (wb-040, wb-195, wb-196), managed identities and
  Key Vault roles (wb-042, wb-043), blob immutability and point-in-time restore (wb-066,
  wb-067), Azure File Sync (wb-071 … wb-073, wb-188), Azure Disk Encryption (wb-097, which
  retires 2028-09-15), VM extensions and power states (wb-016, wb-101, wb-217, wb-222), NAT
  gateway (wb-136), site-to-site VPN (wb-272).
- **Nuances the explanations mention but that do not change the key:** Complete deployment mode
  is now "not recommended" in favour of deployment stacks (wb-014, wb-266); cloud-only SSPR
  needs Entra ID P1 or Microsoft 365 Business Standard (wb-254); the asuid TXT record is
  recommended rather than strictly required for a CNAME mapping (wb-019).

## Questions I wrote (bank ids au-101 … au-1224, 222 questions)
Written to fill every objective in inbox/objectives.md to its domain weight, in the exam's
style. They are original, not taken from any exam dump. Each answer was checked against my
knowledge of current Microsoft documentation; I left out any number I could not stand behind.
Facts worth a second look, because Azure changes them:
- au-1223/au-1224 — Backup center is now Azure Business Continuity Center; built-in backup
  alerts need an alert processing rule to notify anyone.
- au-1212 — platform metrics are kept 93 days.
- au-908 … au-910 (App Service TLS) — managed certificates: no wildcard, not exportable; IP based SSL for clients without SNI.
- au-1004 / au-1014 — Basic public IPs are retired; "private subnets" (no default outbound access).
- au-703 … au-707 (Bicep) — written by name only, no code, per your workbook rule.

## Near-duplicates (kept on purpose)
- wb-024 and wb-186 both test Bastion for admin access without public IPs (one standalone, one
  inside case study 2).
- au-1103 and wb-124 both test NSG rules that block load balancer health probes, from opposite
  angles (the fix versus the cause).

## How the bank is ordered
exam/questions.json is generated by `python3 inbox/work/bank_tools.py build` from the records in
inbox/work/conv (workbook) and inbox/work/auth (mine). Every paper of 50 follows the domain
weights (12 / 9–10 / 12 / 10–9 / 7), has one Yes/No series of three, 4–6 multiple-response
questions, and right answers spread over A–D (no letter above 27%). Each case study stays
together, at the end of its paper; its stem starts "Case study N, question k of n".

## One change to the engine
`engine/app.html`, function qStory: when a multiple-response stem is a single sentence, the
"What happened in this question" box showed "(Select TWO." as "The situation". I added one
condition so the Select marker is never used as the situation. The template asks for Skyforge's
regression suite after engine changes; I did not run it, because it needs files from your
Skyforge checkout, which you asked me not to touch. The smoke test (286 checks) passes.

## QA research pass (2026-12-20)
What I checked, against Microsoft Learn and recent (2026) study guides:
- **Outline coverage.** Every objective in inbox/objectives.md has at least 3 questions and is taught
  in a chapter. Microsoft's April 17, 2026 outline is still current.
- **Topics guides still report outside the outline** — VPN Gateway (site-to-site, point-to-site,
  GatewaySubnet, local network gateway), ExpressRoute, Azure Firewall/NVA/WAF. Added as study
  topics in chapters 11 and 12. The bank has only one VPN question (wb-272), on purpose, because the
  outline dropped it; tell me if you want more.
- **Hands-on.** Guides stress hands-on practice, and some candidates still report interactive
  tasks. Added chapter 16 "Hands-on labs: what to click", generated from your workbook's 20 lab
  guides (portal path and the value of every field).
- **Exam formats.** Drag-and-drop and hot-area items cannot be shown in this app; they are
  converted to four full candidate answers (as with your matching/ordering questions).
Facts corrected or made more precise after checking Microsoft's pages:
- Default outbound access: retired March 31, 2026 for new networks (portal and newer API versions
  create private subnets); chapter 11 updated.
- App Service backups: supported on Basic and up (Basic: production slot only); linked-database
  backup ends March 31, 2028 (chapter 10 and au-914 note).
- Enhanced backup policy: every 4/6/8/12/24 hours, required for Trusted Launch, no way back to
  Standard; retention changes apply to existing points for VM policies (chapter 15).
- NSG flow logs: none can be created since June 30, 2025; retirement September 30, 2027 (chapter 14).
Confirmed unchanged: Bastion SKUs (shareable links Standard/Premium; Developer has no peering),
managed certificates (Basic+, no wildcard, not exportable), encryption at host (subscription feature
+ deallocated VM), Backup center → Azure Business Continuity Center.

## Live site (2026-12-20)
- Open https://nehoraym.github.io/az104-prep/ → Account → create an account with your own email
  and password, then click the link in the confirmation email. It should open the Pages address
  (not localhost) and sign you in. Claude did not do this step: it needs a password typed on a
  public site.
- Supabase project az104-prep (ref powzazhltwuadlejayen). The free plan pauses a project after
  about a week without use: open the dashboard and press Restore if sign-in stops working.
- Each time the question bank changes: rebuild, push, and run supabase/setup.sql again in the
  SQL Editor.
- GitHub: the SSH key "NEHORAY-LAP (az104-prep)" was added to your account. The old HTTPS token
  saved in git's credential store has expired; you may want to remove it.

## Exam roadmap (2026-12-20)
- New: exam/roadmap.json, 10 levels of tasks (chapters, "Check yourself" scores, domain
  drills, flashcards, review, full exams, readiness, 3 exams in a row at 700+). The home screen
  has a roadmap card; the Learning Path screen now shows the roadmap.
- Engine: profile fields `sitLog` (every full sitting: time, scaled score, practice or exam mode,
  paper number) and `road` (day each task and level was done), with normalising and two-device
  merge. A task met once stays met. Levels close in order, with a toast, XP and coins.
- Check: do the thresholds feel right? Level 10 asks for 3 exam-mode sittings in a row at 700+,
  readiness 80%+, every domain at 75%+ accuracy (80+ answers each) and every chapter quiz at 75%+.
- "Read" counts once a chapter is opened (the engine marks it read on open); the quiz task is
  what proves it was read.
- Update (same day): at the user's request the levels use only Study (chapters, "Check yourself")
  and Exam (the 10 numbered papers). Level 10: all 10 papers at 700+ in exam mode, 3 different
  papers in a row at 700+, every chapter quiz at 100%. Task ids carry their definition, so marks
  saved under the earlier layout do not tick the new tasks.
