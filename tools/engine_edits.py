"""The edits that take the exam out of Skyforge's code. Used by derive_from_skyforge.py.

Each is an exact replacement that must match the expected number of times, so a Skyforge that
has moved on stops the script at the edit that no longer fits.

What comes out reads everything exam-specific from two places the build fills in:
  * {{placeholders}} in the markup (title, logo, a few sentences) — build.py escapes them
  * the JSON in <script id="pack">, read once into PACK at the top of the main script
"""
import re

GENERIC_HEB = {
    # Skyforge's lines, with the ones that were about AWS or architects made general.
    # {pass} and {len} are filled from the exam when the page loads.
    "daily": [
        "כל שאלה שאתה פותר היום היא אחוז שלא תצטרך לנחש בבחינה.",
        "אתה לא צריך לדעת הכול. אתה צריך לדעת להחליט.",
        "{pass}% זה הרף. כל סשן מקרב אותך אליו.",
        "מי שפותר {len} שאלות באימון, לא נבהל מ-{len} במבחן.",
        "מקצוען טוב לא זוכר הכול — הוא יודע מה לבחור.",
        "התמדה קטנה כל יום מנצחת יום אחד של לחץ.",
        "היום עוד נושא אחד. זה הכול.",
        "הבחינה בודקת שיקול דעת, לא שינון.",
        "מי שמתאמן על הקשה, מקבל את הקלה במתנה.",
        "עוד סשן, עוד צעד. אתה בכיוון הנכון.",
    ],
    "right": ["יפה. עוד אחת בכיס.", "בדיוק. ככה זה ייראה בבחינה.", "מצוין — השיקול היה נכון.",
              "זהו. תמשיך ככה.", "תשובה של מקצוען.", "נכון, ובביטחון."],
    "wrong": ["בסדר גמור. עכשיו זה נשאר לך בראש.", "טעות כאן שווה נקודה במבחן.",
              "תקרא את ההסבר — את זו כבר לא תפספס.", "גם מומחים טועים. פשוט לא פעמיים.",
              "זו בדיוק הסיבה שאתה מתאמן."],
    "streak": ["רצף יפה. אל תעצור עכשיו.", "אתה בקצב. תשמור עליו.", "ככה נראה ביטחון ביום הבחינה."],
    "pass": ["עברת. בדיוק ההרגשה שאתה רוצה ביום הבחינה.", "מעל הרף. עכשיו תעשה את זה שוב, ושוב.",
             "זה לא מזל. זו עבודה."],
    "fail": ["עוד לא — אבל עכשיו אתה יודע בדיוק מה חסר.", "הציון הזה הוא מפה, לא גזר דין.",
             "תחזור לדומיין האדום. שם מחכים לך האחוזים."],
    "learn": ["נושא שלם מאחוריך. זה כבר נשאר איתך.", "עוד אבן בקיר. הקיר הזה הוא התעודה.",
              "למדת, נבחנת, עברת. זה כל הסיפור."],
}


def convert(page, BLOCKS, js_const, supa_url):
    s = page
    import json

    def sub(old, new, count=1):
        nonlocal s
        n = s.count(old)
        assert n == count, "expected %d of, found %d:\n%s" % (count, n, old[:300])
        s = s.replace(old, new)

    def table(name, new):
        sub(js_const(name), new)

    # ------------------------------------------------------------------ the content blocks
    for b in BLOCKS:
        s = re.sub(r'(<script id="%s" type="application/json">).*?(</script>)' % b,
                   lambda m: m.group(1) + "{}" + m.group(2), s, count=1, flags=re.S)
    sub('<script id="rationaledata" type="application/json">',
        '<!-- The exam this page is for. build.py writes all of these; the engine never names an exam. -->\n'
        '<script id="pack" type="application/json">{}</script>\n'
        '<script id="rationaledata" type="application/json">')

    # ------------------------------------------------------------------ markup
    sub("<title>Skyforge — AWS Solutions Architect prep</title>", "<title>{{title}}</title>")
    sub('<h1 class="logo" aria-label="Skyforge">SKY<span>FORGE</span></h1>',
        '<h1 class="logo" aria-label="{{brand}}">{{logoA}}<span>{{logoB}}</span></h1>')
    sub('<p class="tagline">AWS Solutions Architect training, wired into an arcade.</p>',
        '<p class="tagline">{{tagline}}</p>')
    sub('<h2 class="head">🎰 Skyforge Casino</h2>', '<h2 class="head">🎰 {{brand}} Casino</h2>')
    sub('<span id="flashCount">AWS terms</span>', '<span id="flashCount">{{termsLabel}}</span>')
    sub('<span>Answer AWS questions from 23 sectors.</span>', '<span>{{onboardLine}}</span>')
    sub('<p class="sub">SAA-C03 is scored across four domains. This is where you stand in each.</p>',
        '<p class="sub">{{readySub}}</p>')
    sub('<p class="sub">Seven stages from IAM to exam prep. Each unlocks the next.</p>',
        '<p class="sub">{{pathSub}}</p>')
    sub('placeholder="cloud_architect"', 'placeholder="{{namePlaceholder}}"')
    sub('<span class="rdpass">720 to pass</span>', '<span class="rdpass">{{scalePass}} to pass</span>')
    sub('<span id="simOpenSub">65 drawn fresh to the real domain weights</span>',
        '<span id="simOpenSub">{{paperLen}} drawn fresh to the real domain weights</span>')
    sub('<span id="paperOpenSub">The whole bank as numbered papers · 65 questions</span>',
        '<span id="paperOpenSub">The whole bank as numbered papers · {{paperLen}} questions</span>')
    sub("""        and everything stays on this device. To turn it on: create a free project, run
        <code>supabase_setup.sql</code> in its SQL editor, then put the project URL and anon key
        into the <code>SUPA</code> block at the top of the page source.</p>""",
        """        and everything stays on this device. To turn it on, follow <code>SETUP.md</code> in this
        app's repository: create a free Supabase project, run <code>supabase/setup.sql</code> in its
        SQL editor, put the project URL and <b>publishable</b> key into <code>exam/exam.json</code>,
        and build again.</p>""")

    # ------------------------------------------------------------------ the pack
    sub("const DATA=JSON.parse($('data').textContent);",
        """// ---------- the exam this build is for ----------
// Everything about one exam rather than about studying — its name, domains, timing, scoring,
// glossary and word lists — comes from the pack build.py writes into the page from the exam/
// folder. Nothing below names an exam.
const PACK=(()=>{ try{ return JSON.parse($('pack').textContent)||{}; }catch(e){ return {}; } })();
const PX=PACK.exam||{}, PW=PACK.words||{};
// Every localStorage key carries the exam's id. Two apps on one github.io site share one
// localStorage, and without it a second exam would open on the first one's progress.
const NS=(PACK.id||'exam')+'_';
const SLUG=PACK.slug||'exam';                 // downloaded files are named after the app
const SC=Object.assign({min:100,max:1000,pass:720},PX.scale||{});   // the score the exam reports
const TERM=PW.term||'term';                   // what one glossary entry is called: "service", "term"
const reI=src=>{ try{ return new RegExp(src,'i'); }catch(e){ return /(?!)/; } };
const fmtX=t=>String(t).replace(/\\{pass\\}/g,PX.passPct||72).replace(/\\{len\\}/g,PX.paperLen||65);
const DATA=JSON.parse($('data').textContent);""")
    sub("const BUILD='", "const BUILD=PACK.build||'")
    s = re.sub(r"const BUILD=PACK\.build\|\|'[^']*';", "const BUILD=PACK.build||'dev';", s, count=1)
    s = re.sub(r"const BANKV='[0-9a-f]+';", "const BANKV=PACK.bankVersion||'0';", s, count=1)
    # storage keys
    n = s.count("'academy_")
    assert n == 12, n
    s = s.replace("'academy_", "NS+'")
    # downloaded file names
    n = s.count("'skyforge-")
    assert n == 8, n
    s = s.replace("'skyforge-", "SLUG+'-")

    # ------------------------------------------------------------------ tables
    table("HEB", "const HEB=(()=>{\n  const d=" + json.dumps(GENERIC_HEB, ensure_ascii=False, indent=1)
          .replace("\n", "\n  ") + ";\n"
          "  const m=Object.assign({},d,PACK.motivation||{});\n"
          "  Object.keys(m).forEach(k=>{ m[k]=(m[k]||[]).map(fmtX); if(!m[k].length) m[k]=d[k]||d.daily; });\n"
          "  return m;\n})();")
    # Hebrew lines are the default, but a pack may bring its own in any language
    sub("""  return '<span class="heb'+(cls?' '+cls:'')+'" dir="rtl">'+esc(hebLine(kind,seed))+'</span>';""",
        """  return '<span class="heb'+(cls?' '+cls:'')+'" dir="auto">'+esc(hebLine(kind,seed))+'</span>';""")
    table("SEC_EM", "const SEC_EM=PACK.secEm||[];")
    table("DOMAIN_COL", "const DOMAIN_COL=(PACK.domains||[]).map(d=>d.col);")
    table("DOMAINS", "const DOMAINS=(PACK.domains||[]).map((d,i)=>({id:i, nm:d.nm, short:d.short, w:d.w, secs:d.secs||[]}));")
    sub("function domainOf(sec){ const d=DOMAINS.find(x=>x.secs.includes(sec)); return d?d.id:2; }",
        "function domainOf(sec){ const d=DOMAINS.find(x=>x.secs.includes(sec)); return d?d.id:0; }")
    table("DOM_CUE", "const DOM_CUE=(PACK.domainCues||[]).map(reI);   // one per domain, optional")
    sub("function examDomainOf(q){\n",
        "function examDomainOf(q){\n"
        "  if(Number.isInteger(q.d)&&DOMAINS[q.d]) return q.d;      // the bank can say it outright\n")
    sub("  const sc=[0,0,0,0];\n  DOM_CUE.forEach(", "  const sc=DOMAINS.map(()=>0);\n  DOM_CUE.forEach(")
    sub("  const n=[0,0,0,0], c=[0,0,0,0]; let N=0, C=0;",
        "  const n=DOMAINS.map(()=>0), c=DOMAINS.map(()=>0); let N=0, C=0;")
    sub("const SAA_PASS=720, SAA_SHRINK=6;", "const SAA_PASS=SC.pass, SAA_SHRINK=6;")
    sub("  return Math.round(f<=P ? 100+(f/P)*(SAA_PASS-100) : SAA_PASS+((f-P)/(1-P))*(1000-SAA_PASS));",
        "  return Math.round(f<=P ? SC.min+(f/P)*(SAA_PASS-SC.min) : SAA_PASS+((f-P)/(1-P))*(SC.max-SAA_PASS));")

    # the games that are built on the glossary and word lists only run when the exam has them
    sub("  {id:'sort',   em:'🗂', nm:'SERVICE SORT',   prompt:'Compute or Storage? Tap the right bin'},",
        "  {id:'sort',   em:'🗂', nm:(TERM+' sort').toUpperCase(),   prompt:SORT_BINS.map(x=>x[0].toUpperCase()+x.slice(1)).join(' or ')+'? Tap the right bin'},")
    sub("  {id:'match',  em:'🔗', nm:'SERVICE MATCH',   prompt:'Which AWS service does this? Tap it'},",
        "  {id:'match',  em:'🔗', nm:(TERM+' match').toUpperCase(),   prompt:'Which '+TERM+' does this? Tap it'},")
    sub("  {id:'scenario',em:'📐', nm:'SCENARIO RUSH',  prompt:'Read the requirement · pick the service'},",
        "  {id:'scenario',em:'📐', nm:'SCENARIO RUSH',  prompt:'Read the requirement · pick the '+TERM},")
    sub("  {id:'defend', em:'🧬', nm:'DEFINITION DEFENSE',prompt:'Tap the service matching the definition'}\n];",
        "  {id:'defend', em:'🧬', nm:'DEFINITION DEFENSE',prompt:'Tap the '+TERM+' matching the definition'}\n"
        "].filter(g=>{\n"
        "  // a game that quizzes the glossary needs enough of it to offer four choices\n"
        "  const terms=Object.keys(PACK.glossary||{}).filter(k=>k.length>2).length;\n"
        "  if(g.id==='sort') return SORT_BINS.length===2&&SORT_SET.length>=4;\n"
        "  if(g.id==='match'||g.id==='defend') return terms>=4;\n"
        "  if(g.id==='scenario') return terms>=4&&(PACK.scenarios||[]).length>0;\n"
        "  return true;\n"
        "});")
    sub("const GAMES=[", "// the word-list game's two bins, and what goes in each\n"
        "const SORT_BINS=((PACK.sort||{}).bins||[]).map(String);\n"
        "const SORT_SET=((PACK.sort||{}).items||[]).filter(x=>SORT_BINS.includes(x[1]));\n"
        "const GAMES=[")
    table("SORT_SET", "")
    sub("    const pick=x<W/2?'compute':'storage';", "    const pick=x<W/2?SORT_BINS[0]:SORT_BINS[1];")
    sub("    ctx.fillStyle='#93a0b0'; ctx.fillText('Tap the bin this service belongs to',W/2,TOP+8);",
        "    ctx.fillStyle='#93a0b0'; ctx.fillText('Tap the bin this '+TERM+' belongs to',W/2,TOP+8);")
    sub("    [['COMPUTE','#c79a68',0],['STORAGE','#9691cc',1]].forEach(([lbl,col,side])=>{",
        "    [[SORT_BINS[0].toUpperCase(),'#c79a68',0],[SORT_BINS[1].toUpperCase(),'#9691cc',1]].forEach(([lbl,col,side])=>{")
    sub("    ctx.fillText('Which service does this?',W/2,TOP+26);",
        "    ctx.fillText('Which '+TERM+' does this?',W/2,TOP+26);")
    sub("    ctx.fillText('The requirement — pick the service',W/2,TOP+26);",
        "    ctx.fillText('The requirement — pick the '+TERM,W/2,TOP+26);")
    sub("    ctx.fillText('Tap the service that matches this description',W/2,TOP+22);",
        "    ctx.fillText('Tap the '+TERM+' that matches this description',W/2,TOP+22);")

    table("CODEX", "const CODEX=PACK.glossary||{};   // term -> one-line definition; the study cards, flashcards and games")
    sub("// ================= AWS CODEX (concept glossary) =================",
        "// ================= GLOSSARY (the exam's own terms) =================")
    table("SCENARIOS", "const SCENARIOS=(PACK.scenarios||[]).filter(x=>CODEX[x[1]]);   // [requirement, glossary term]")
    table("STUDY_HINTS", "const STUDY_HINTS=(PACK.hints||[]).map(h=>[reI(h[0]),h[1]]);   // [pattern in the question, tip]")
    table("PATH", "const PATH=PACK.path||[];")
    table("EXAM_CHEER", "const EXAM_CHEER=PACK.cheer||[];   // one line per question number; the generic line after that")
    table("TRIGGERS", "const TRIGGERS=PACK.triggers||[];")
    table("PILLARS", "const PILLARS=(PACK.pillars||[]).map(p=>[reI(p[0]),p[1]]);")
    sub("""  out.push('<h3>Trigger words that decide the answer</h3>');
  out.push('<div class="mdxtable"><table><thead><tr><th>When the question says…</th><th>It is asking for</th></tr></thead><tbody>'+
    TRIGGERS.map(t=>'<tr><td><b>'+esc(t[0])+'</b></td><td>'+esc(t[1])+'</td></tr>').join('')+
    '</tbody></table></div>');""",
        """  if(TRIGGERS.length){
  out.push('<h3>Trigger words that decide the answer</h3>');
  out.push('<div class="mdxtable"><table><thead><tr><th>When the question says…</th><th>It is asking for</th></tr></thead><tbody>'+
    TRIGGERS.map(t=>'<tr><td><b>'+esc(t[0])+'</b></td><td>'+esc(t[1])+'</td></tr>').join('')+
    '</tbody></table></div>'); }""")
    table("STU_DOM", "const STU_DOM=STU_CH.map(c=>Number.isInteger(c.domain)?c.domain:domainOf((c.sections||[])[0]));")
    table("STU_SECS", "const STU_SECS=STU_CH.map(c=>c.sections||[]);")

    # ------------------------------------------------------------------ the numbers
    sub("const SIM_LEN=65, SIM_PASS=72;", "const SIM_LEN=PX.paperLen||65, SIM_PASS=PX.passPct||72;")
    sub("const SIM_QSEC=135;   // per exam question: 2:15 — the user's call (was 90, 105, 120, 150)",
        "const SIM_QSEC=PX.qsec||120;   // seconds per exam question")
    sub("const PAPER_LEN=65, PAPER_MIN=simBudget(PAPER_LEN);",
        "const PAPER_LEN=PX.paperLen||65, PAPER_MIN=simBudget(PAPER_LEN);")
    sub("  const passed=pct>=72;                                   // AWS scales to 720/1000",
        "  const passed=pct>=SIM_PASS;")
    sub("(p>=72?'var(--lime)':'var(--red)')", "(p>=SIM_PASS?'var(--lime)':'var(--red)')")
    sub("sc:m.sc!==undefined?Math.max(100,Math.min(1000,n0(m.sc))):undefined,",
        "sc:m.sc!==undefined?Math.max(SC.min,Math.min(SC.max,n0(m.sc))):undefined,")
    sub("  $('simLiveSub').textContent='/ 1000 \\u00b7 pass '+SAA_PASS+",
        "  $('simLiveSub').textContent='/ '+SC.max+' \\u00b7 pass '+SAA_PASS+")
    sub("+S.scaled+' / 1000, '+SAA_PASS+' needed';", "+S.scaled+' / '+SC.max+', '+SAA_PASS+' needed';")
    sub("saved \\u2014 '+e.sc+' / 1000 ('", "saved \\u2014 '+e.sc+' / '+SC.max+' ('")
    sub("Number(h[k].sc)||100", "Number(h[k].sc)||SC.min", 3)
    sub("Number(r.sc)||100", "Number(r.sc)||SC.min", 3)
    sub("    const y=v=>Math.max(4,Math.round((v-100)/900*100));",
        "    const y=v=>Math.max(4,Math.round((v-SC.min)/Math.max(1,SC.max-SC.min)*100));")
    sub("'<div class=\"rdscore\"><b></b><span>/ 1000</span></div>'", "'<div class=\"rdscore\"><b></b><span>/ '+SC.max+'</span></div>'")
    sub("+', '+v+' out of 1000');", "+', '+v+' out of '+SC.max);")
    sub(")+' / 1000 \\u00b7 '+(Number(r.c)|0)", ")+' / '+SC.max+' \\u00b7 '+(Number(r.c)|0)")
    sub("<span>Best / 1000</span>", "<span>Best / '+SC.max+'</span>")
    sub("(m.sc?num(m.sc)+' / 1000 ':num(m.p)+'% ')+(m.pass?'— pass':(m.sc?'— below 720':'— below 72%'))",
        "(m.sc?num(m.sc)+' / '+SC.max+' ':num(m.p)+'% ')+(m.pass?'— pass':(m.sc?'— below '+SC.pass:'— below '+SIM_PASS+'%'))")
    sub("(m.pass?'— passed':'— below 72%')", "(m.pass?'— passed':'— below '+SIM_PASS+'%')")
    sub("  $('modeAskSub').textContent=sub||('Same 65 questions and the same clock either way. What changes '+",
        "  $('modeAskSub').textContent=sub||('Same '+PAPER_LEN+' questions and the same clock either way. What changes '+")
    sub("""const VOICE_SAMPLE='Question 1 of 65. A company needs a storage solution that stays '+
  'available when one Availability Zone fails. Which service meets this requirement?';""",
        """const VOICE_SAMPLE=PW.voiceSample||('Question 1 of '+(PX.paperLen||65)+'. '+
  String((QS[0]&&QS[0].q)||'Which answer meets this requirement?').slice(0,160));""")
    sub("  const a=$('simOpenSub'); if(a) a.textContent='65 drawn fresh to the real domain weights \\u00b7 '+SIM_MIN+' minutes';",
        "  const a=$('simOpenSub'); if(a) a.textContent=SIM_LEN+' drawn fresh to the real domain weights \\u00b7 '+SIM_MIN+' minutes';")
    sub("'The whole bank as numbered papers \\u00b7 65 questions \\u00b7 '+per+' a question'",
        "'The whole bank as numbered papers \\u00b7 '+PAPER_LEN+' questions \\u00b7 '+per+' a question'")
    sub("  if(fc) fc.textContent=Object.keys(CODEX).length+' AWS terms'; })();",
        "  if(fc) fc.textContent=Object.keys(CODEX).length+' '+(PW.terms||'terms'); })();\n"
        "// what this exam's pack does not carry is not offered: no glossary, no flashcards;\n"
        "// no authored subjects, no Learn a Subject\n"
        "(()=>{ const hide=(id,yes)=>{ const e=$(id); if(e&&yes) e.classList.add('hidden'); };\n"
        "  hide('flashOpen',Object.keys(CODEX).length<4);\n"
        "  hide('courseOpen',!LEARN_SECS.length);\n"
        "  hide('pathOpen',!PATH.length); })();")
    sub("""    list.innerHTML='<div class="exempty">No subject has been authored yet. '+
      'Run <code>python3 build_learn.py</code> to inject them.</div>';""",
        """    list.innerHTML='<div class="exempty">No subject has been authored yet. '+
      'Add <code>learn.json</code> to the exam folder and build again.</div>';""")

    # a vendor's name in front of a product ("Amazon RDS", "Azure Monitor") is dropped when
    # the explanation matches options up by the product they name
    sub("""      const add=k=>{ k=String(k).replace(/^(?:Amazon|AWS)\\s+/,'').trim().toLowerCase();""",
        """      const add=k=>{ k=String(k).replace(VENDOR_LEAD,'').trim().toLowerCase();""")
    sub("""      (String(t).match(/\\b(?:Amazon|AWS)\\s+[A-Z][A-Za-z0-9]*(?:\\s+[A-Z][A-Za-z0-9]*)?|\\b[A-Z][A-Za-z0-9]{3,}(?:\\s+[A-Z][A-Za-z0-9]+)?/g)||[])""",
        """      (String(t).match(VENDOR_NAMES)||[])""")
    sub("const EX_STOP=new Set(['aws','the','and','for','with','that','this','from','all','use','using','data']);",
        """const EX_STOP=new Set(['the','and','for','with','that','this','from','all','use','using','data']
  .concat((PX.vendor||[]).map(v=>String(v).toLowerCase())));
const VENDOR_ALT=(PX.vendor||[]).map(v=>String(v).replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')).join('|')||'(?!)';
const VENDOR_LEAD=new RegExp('^(?:'+VENDOR_ALT+')\\\\s+');
const VENDOR_NAMES=new RegExp('\\\\b(?:'+VENDOR_ALT+')\\\\s+[A-Z][A-Za-z0-9]*(?:\\\\s+[A-Z][A-Za-z0-9]*)?|\\\\b[A-Z][A-Za-z0-9]{3,}(?:\\\\s+[A-Z][A-Za-z0-9]+)?','g');""")

    # ------------------------------------------------------------------ banks of any size
    # Both random draws picked distinct questions until they had enough. With a bank smaller
    # than the draw (a new exam starting with a dozen questions) that loop never ends and the
    # page freezes. They take what the bank has.
    sub("const MOCK_LEN=20, MOCK_MIN=40;", "const MOCK_LEN=Math.min(20,QS.length), MOCK_MIN=MOCK_LEN*2;")
    sub("const SIM_LEN=PX.paperLen||65, SIM_PASS=PX.passPct||72;",
        "const SIM_LEN=Math.min(PX.paperLen||65,QS.length), SIM_PASS=PX.passPct||72;")
    # and the per-domain tallies were written out for exactly four domains
    sub("byDom:{0:[0,0],1:[0,0],2:[0,0],3:[0,0]},", "byDom:Object.fromEntries(DOMAINS.map(d=>[d.id,[0,0]])),")
    sub("const byDom={0:[0,0],1:[0,0],2:[0,0],3:[0,0]};", "const byDom=Object.fromEntries(DOMAINS.map(d=>[d.id,[0,0]]));")
    sub("  const dom=[0,0,0,0], per={};\n  qs.forEach(qi=>{ dom[qDom(qi)]++;",
        "  const dom=DOMAINS.map(()=>0), per={};\n  qs.forEach(qi=>{ dom[qDom(qi)]++;")

    # ------------------------------------------------------------------ ranks and labels
    # the rank ladder was cloud-themed ("Cloud Initiate" ... "Principal Architect"); a pack may
    # bring its own names, and the thresholds stay the engine's
    sub("""const RANKS=[[0,'Cloud Initiate'],[150,'Console Cadet'],[400,'Solutions Apprentice'],[800,'Cloud Engineer'],
  [1400,'Systems Architect'],[2200,'Well-Architected'],[3200,'Grid Master'],[4600,'Neon Legend'],
  [6400,'Principal Architect'],[8800,'Distinguished Architect'],[12000,'Neon Ascendant']];""",
        """const RANK_NAMES=(PW.ranks&&PW.ranks.length===11)?PW.ranks:['Initiate','Cadet','Apprentice','Practitioner',
  'Specialist','Expert','Grid Master','Neon Legend','Principal','Distinguished','Neon Ascendant'];
const RANKS=[0,150,400,800,1400,2200,3200,4600,6400,8800,12000].map((xp,i)=>[xp,RANK_NAMES[i]]);""")
    sub('<div class="nm" id="rankName">Cloud Initiate</div>', '<div class="nm" id="rankName">{{rank0}}</div>')
    sub("{id:'rank5',  em:'⭐', nm:'Systems Architect',ds:'Reach rank 5',",
        "{id:'rank5',  em:'⭐', nm:RANKS[4][1],ds:'Reach rank 5',")
    sub("nm:'Cloud Tycoon',", "nm:'Coin Tycoon', ")
    sub("nm:'Frugal Architect',", "nm:'Frugal Saver',    ")
    sub("return s<4?'Foundations':s<7.2?'Practitioner':'Architect'; }",
        "return s<4?'Foundations':s<7.2?'Practitioner':(PW.skillTop||'Expert'); }")
    sub("card('general','This one is scenario reasoning rather than a single service. Read",
        "card('general','This one is scenario reasoning rather than a single '+TERM+'. Read")
    sub("card('scenario','No single service decides it. Read",
        "card('scenario','No single '+TERM+' decides it. Read")
    sub("'<th>Service</th><th>מה זה עושה</th>", "'<th>'+TERM[0].toUpperCase()+TERM.slice(1)+'</th><th>מה זה עושה</th>")

    # ------------------------------------------------------------------ accounts
    sub("""  url:'%s',""" % supa_url, """  url:(PACK.cloud||{}).url||'',""")
    s = re.sub(r"  anonKey:'sb_publishable_[A-Za-z0-9_-]+'   // publishable — safe in a browser, RLS verified",
               "  anonKey:(PACK.cloud||{}).key||''   // publishable only — build.py refuses a secret key", s, count=1)
    assert "sb_publishable_" not in s.split("const SUPA=")[1][:400]
    assert supa_url.split("//")[1].split(".")[0] not in s     # Skyforge's project is not the template's

    sub("// localStorage, so progress (academy_profile) saves to this browser on this machine.",
        "// localStorage, so progress (<id>_profile) saves to this browser on this machine.")

    # nothing of the old exam may survive in the code
    for bad in ["SKY<span>FORGE", "Skyforge", "'skyforge", "academy_", "1201"]:
        assert bad not in s, bad
    return s
