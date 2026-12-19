"""Generate exam/study/16-hands-on-labs.md from the workbook's 20 lab guides (English side)."""
import json, pathlib, re
W = pathlib.Path(__file__).resolve().parents[1]
d = json.load(open(W / 'workbook_data.json'))
L, G = d['LABS_EN'], d['LG']
def en(x):
    if isinstance(x, list): return x[1] if len(x) > 1 else x[0]
    return x
def cell(s):
    s = re.sub(r'<[^>]+>', '', str(s)).replace('|', '/').replace('→', '>').strip()
    return re.sub(r'\s+', ' ', s)
out = ["---", "title: Hands-on labs: what to click", "emoji: 🧪",
       "summary: The 20 labs from your workbook as portal walkthroughs — where each setting lives, what to enter and why. Read them before the exam even if you cannot do them all.",
       "sections: Entra ID, RBAC, Policy & locks, Subs & cost, Storage accounts, Storage access, Blob Storage, Azure Files, ARM & Bicep, VMs, Availability & VMSS, Containers, App Service, VNets & peering, NSG & Bastion, Endpoints, Azure DNS, Load Balancer, Metrics & logs, Alerts, Network Watcher, Backup, Site Recovery",
       "---", ""]
for i, (lab, g) in enumerate(zip(L, G)):
    out.append("## Lab %d: %s" % (i + 1, cell(lab['t'])))
    out.append("")
    out.append(cell(lab.get('g', '')) + (" " + cell(en(g['pre'])) if g.get('pre') else ''))
    out.append("")
    out.append("| Step | Where in the portal | What to set |")
    out.append("|---|---|---|")
    whys = []
    for st in g['st']:
        fields = '; '.join('%s: %s' % (cell(en(f[0])), cell(en(f[1]))) for f in st.get('f', []))
        if not fields:
            fields = ' '.join(cell(en(x)) for x in st.get('d', []))[:220]
        out.append("| %s | %s | %s |" % (cell(en(st['h'])), cell(st.get('p', '')), fields or '—'))
        if st.get('w'): whys.append(cell(en(st['w'])))
    out.append("")
    if whys:
        key = max(whys, key=len)
        out.append("> **Must know:** " + key)
        out.append("")
out += ["## Check yourself", "",
 "1. Where do you create a monthly budget with alert conditions for a subscription?",
 "   - [x] Cost Management > Budgets, with the scope set to the subscription",
 "   - [ ] Subscription > Usage + quotas",
 "   - [ ] Azure Advisor > Cost",
 "   - [ ] Monitor > Alerts > Action groups only",
 "2. In the lab that tests NSGs, which Network Watcher tool shows the rule that allows or denies one packet?",
 "   - [ ] Next hop",
 "   - [x] IP flow verify",
 "   - [ ] Topology",
 "   - [ ] Connection monitor",
 "3. Why do the labs start with a budget?",
 "   - [x] So every later lab runs under a spending alert",
 "   - [ ] Because resources cannot be created without a budget",
 "   - [ ] Because budgets stop resources automatically",
 "   - [ ] Because a budget is required for Owner rights",
 ""]
(W.parents[1] / 'exam' / 'study' / '16-hands-on-labs.md').write_text('\n'.join(out))
print('written', len(out), 'lines')
