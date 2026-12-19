import json, pathlib
W = pathlib.Path(__file__).resolve().parents[1]
raw = json.load(open(W / 'wb_raw.json'))
def src(wid): return raw[wid - 1]
R = []
def add(wid, typ, s, obj, lvl, q, o, correct, w, x='', changes='', review=''):
    R.append(dict(wid=wid, type=typ, s=s, obj=obj, lvl=lvl, q=q, o=o, correct=correct, w=w, x=x, src_ok=True, review=review, changes=changes))
J = lambda xs: ' → '.join(xs)
def combo(names, vals): return '; '.join('%s: %s' % (n, v) for n, v in zip(names, vals))

S = ['Choose a policy definition with the Modify effect that copies the tag', 'Assign it on the subscription, with a managed identity that has permission to change tags',
     'Wait for the compliance evaluation to mark existing resources as non-compliant', 'Create a remediation task for the existing resources']
add(201, 'order', 2, '1.3.3', 2,
    'You want every resource in the subscription, including existing ones, to get the CostCenter tag from its resource group. Which sequence of steps is correct?',
    [J(S), J([S[0], S[3], S[1], S[2]]), J([S[0], S[2], S[1], S[3]]), J(['Choose a policy definition with the Append effect that copies the tag', S[1], S[2], S[3]])], [0],
    "Modify can add or replace a tag and, through a remediation task that runs with the assignment's managed identity, fix resources that already exist, so you pick the definition, assign it with an identity, let evaluation find the non-compliant resources, then remediate (#0). Sequence (#1) creates the remediation task before there is an assignment, and a remediation task always belongs to an assignment. Sequence (#2) waits for an evaluation before assigning, but nothing is evaluated until the policy is assigned. Sequence (#3) uses Append, which acts only when a resource is created or updated and cannot be remediated on existing resources.",
    'Existing resources are fixed only by a remediation task (Modify or DeployIfNotExists).', 'order converted to 4 full sequences')
S = ['Event table', 'where (error level, last 24 hours)', 'summarize count() by Computer', 'sort by count descending', 'take 5']
add(202, 'order', 19, '5.1.3', 2,
    'You want the five computers with the most error events in the last 24 hours. Which sequence of query stages is correct?',
    [J(S), J([S[0], S[2], S[1], S[3], S[4]]), J([S[0], S[1], S[2], S[4], S[3]]), J([S[0], S[1], S[3], S[2], S[4]])], [0],
    "A KQL query flows left to right: start from the table, filter with where, count per computer with summarize, sort from high to low and take the first five, and the last two stages together are what top does (#0). Sequence (#1) summarizes before filtering, so the error level and time columns no longer exist when where runs. Sequence (#2) takes five arbitrary rows before sorting, so they are not the top five. Sequence (#3) sorts before summarize, and summarize does not keep that order, so take would again return arbitrary rows.",
    'Filter early (where), aggregate (summarize), then sort + take, or top.', 'order converted to 4 full sequences; operator names moved into each step')
S = ['Enable replication to the secondary region', 'Run a test failover to an isolated network and clean it up', 'Fail over to the secondary region', 'Commit the failover', 'Re-protect (reverse replication)']
add(203, 'order', 23, '5.2.6', 2,
    'You set up disaster recovery for a VM, and at the end you move to the secondary region for good. Which sequence of steps is correct?',
    [J(S), J([S[0], S[2], S[1], S[3], S[4]]), J([S[0], S[1], S[2], S[4], S[3]]), J([S[1], S[0], S[2], S[3], S[4]])], [0],
    "Replication comes first, the test failover proves recovery without touching production, then you fail over, commit to the chosen recovery point and re-protect so the VM replicates back for a future failback (#0). Sequence (#1) runs the drill after the real failover, when it no longer protects you from surprises. Sequence (#2) re-protects before committing, but Site Recovery requires the failover to be committed before reverse replication can start. Sequence (#3) runs a test failover before replication exists, so there is no recovery point to fail over to.",
    'ASR order: replicate → test failover → failover → commit → re-protect.', 'order converted to 4 full sequences; step wording shortened')
add(204, 'order', 8, '3.1.1', 1,
    'A template has three resources with these dependencies (dependsOn): VM VM1 depends on network interface NIC1; NIC1 depends on network VNet1; VNet1 depends on nothing. In which order are the resources created?',
    ['VNet1 → NIC1 → VM1', 'VM1 → NIC1 → VNet1', 'NIC1 → VNet1 → VM1', 'All three at the same time, in parallel'], [0],
    "Resource Manager creates a resource only after every resource in its dependsOn is ready, so VNet1 comes first, then NIC1, then VM1 (#0). Order (#1) is the reverse, creating each resource before the one it depends on. Order (#2) creates NIC1 before the network it must attach to. Parallel creation (#3) is what happens only to resources with no dependency between them.",
    'dependsOn forces order; resources without dependencies deploy in parallel.', 'table as prose; order converted to 4 candidate sequences')
rows = ['Cheapest, one datacenter', 'Zone failure only', 'Other region + read the secondary', 'Zone and region failure, no read', 'Other region + archive tier']
add(205, 'match', 4, '2.2.2', 3,
    'Match the redundancy type to each requirement. Choose the cheapest option that meets the requirement. Requirements: cheapest, three copies in one datacenter; survives an availability zone failure, with no need for a copy in another region; a copy in another region, and reading from the secondary even without failover; survives a zone failure and also a whole region failure, without reading from the secondary; a copy in another region, and use of the archive tier. Which option matches every requirement correctly?',
    [combo(rows, ['LRS', 'ZRS', 'RA-GRS', 'GZRS', 'GRS']), combo(rows, ['LRS', 'ZRS', 'RA-GRS', 'GZRS', 'GZRS']),
     combo(rows, ['LRS', 'ZRS', 'GRS', 'GZRS', 'GRS']), combo(rows, ['LRS', 'ZRS', 'RA-GZRS', 'RA-GZRS', 'GRS'])], [0],
    "LRS keeps three copies in one datacenter, ZRS spreads them across zones, RA-GRS adds read access to the secondary region, GZRS covers zone and region failures, and GRS is the cheapest geo option that supports the archive tier (#0). Option (#1) uses GZRS with archive, but the archive tier is not supported with zone-redundant options (ZRS, GZRS, RA-GZRS). Option (#2) uses GRS where the secondary must be readable without failover, which needs the RA variant. Option (#3) uses RA-GZRS, which works but costs more than RA-GRS and GZRS, so it is not the cheapest for either requirement.",
    'Read the secondary → RA-*; archive tier → LRS, GRS or RA-GRS only.', 'match converted to 4 full pairings; values (LRS…RA-GZRS) were in the Hebrew data only')
rows = ['Allowed to port 3389, which rule', 'Where traffic is sent, which route', 'End-to-end test with latency', 'Record all flows', 'Record packets on a VM', 'Rules that apply to a NIC']
add(206, 'match', 21, '5.1.6', 2,
    "Match the Network Watcher tool to each question: will a packet from a given address to port 3389 be allowed, and which rule decides; where traffic from a VM to a destination is sent, and which route decides; an end-to-end connection test from a VM to an address and port, including latency; continuous recording of all flows in the network, for later analysis; recording the packets themselves on a VM, for deep analysis; the list of rules that actually apply to a network interface, from both NSGs together. Which option matches every question correctly?",
    [combo(rows, ['IP flow verify', 'Next hop', 'Connection troubleshoot', 'VNet flow logs', 'Packet capture', 'Effective security rules']),
     combo(rows, ['Effective security rules', 'Next hop', 'Connection troubleshoot', 'VNet flow logs', 'Packet capture', 'IP flow verify']),
     combo(rows, ['IP flow verify', 'Next hop', 'Connection troubleshoot', 'Packet capture', 'VNet flow logs', 'Effective security rules']),
     combo(rows, ['IP flow verify', 'Connection troubleshoot', 'Next hop', 'VNet flow logs', 'Packet capture', 'Effective security rules'])], [0],
    "IP flow verify tests one packet against the NSGs and names the deciding rule, next hop names the route and next hop type, connection troubleshoot tests a path end to end with latency, VNet flow logs record flows continuously, packet capture records the packets, and effective security rules list the combined NSG rules on a NIC (#0). Option (#1) swaps IP flow verify and effective security rules; the first answers about a single packet, the second lists all applied rules. Option (#2) swaps packet capture and flow logs; flow logs keep flow records (5-tuple and bytes), not packet contents. Option (#3) swaps next hop and connection troubleshoot; next hop does not test reachability and connection troubleshoot is not a routing lookup.",
    'One packet → IP flow verify; route → next hop; full path → connection troubleshoot.', 'match converted to 4 full pairings; values were in the Hebrew data only')
rows = ['Virtual machines', 'File shares', 'Blobs', 'Managed disks', 'Database server in a VM', 'Cross-region DR replication']
RSV, BV = 'Recovery Services vault', 'Backup vault'
add(207, 'match', 22, '5.2.2', 2,
    'Match each workload to the vault type that backs it up (or manages it): virtual machines; file shares; blobs; managed disks, backing up the disk itself; a database server running inside a VM; disaster recovery replication between regions. Which option matches every workload correctly?',
    [combo(rows, [RSV, RSV, BV, BV, RSV, RSV]), combo(rows, [RSV, BV, BV, BV, RSV, RSV]), combo(rows, [RSV, RSV, BV, RSV, RSV, RSV]), combo(rows, [RSV, RSV, BV, BV, RSV, BV])], [0],
    "The Recovery Services vault protects Azure VMs, Azure file shares and databases running inside VMs, and also manages Site Recovery, while the Backup vault protects blobs and managed disks (#0). Option (#1) sends file shares to the Backup vault, but Azure Files backup is configured in a Recovery Services vault. Option (#2) sends managed disks to the Recovery Services vault, but Azure Disk Backup of a single disk uses a Backup vault. Option (#3) puts Site Recovery in the Backup vault, which has no disaster recovery feature.",
    'RSV: VMs, Files, SQL/SAP in VM, MARS, Site Recovery. Backup vault: blobs, disks, PostgreSQL, AKS.', 'match converted to 4 full pairings')
rows = ['Nightly short container job', 'Microservices, scale to zero', 'Website with slots and custom domain', 'Dozens of identical VMs, scale by CPU', 'Legacy app needing the full OS']
add(208, 'match', 11, '3.3.3', 1,
    'Match the compute service to each need: a container that runs every night for a few minutes, with no servers and no scaling; containerized microservices, scaling by requests and down to zero; a website with deployment slots and a custom domain, without containers; dozens of identical VMs that scale by CPU load; legacy software that needs full access to the operating system. Which option matches every need correctly?',
    [combo(rows, ['Container Instances', 'Container Apps', 'App Service', 'VM Scale Sets', 'Virtual Machines']),
     combo(rows, ['Container Apps', 'Container Instances', 'App Service', 'VM Scale Sets', 'Virtual Machines']),
     combo(rows, ['Container Instances', 'Container Apps', 'App Service', 'Virtual Machines', 'VM Scale Sets']),
     combo(rows, ['Container Instances', 'App Service', 'Container Apps', 'VM Scale Sets', 'Virtual Machines'])], [0],
    "Container Instances runs a single container on demand with no servers to manage, Container Apps adds request- and event-driven scaling down to zero, App Service hosts websites with slots and custom domains, a scale set adds identical VMs by load, and a single VM gives full OS control (#0). Option (#1) swaps the two container services; Container Instances has no built-in autoscaling or scale to zero for microservices. Option (#2) swaps the VM services; a single VM does not scale out by CPU, and the legacy app needs one controllable OS, not a scale set. Option (#3) puts the microservices on App Service and the website on Container Apps, which misses the scale-to-zero need and the slot-based site.",
    'One short container → ACI; scale by events/HTTP to zero → Container Apps.', 'match converted to 4 full pairings; values were in the Hebrew data only')
rows = ['Block non-compliant create', 'Flag only', 'Add or update a tag, incl. existing', 'Deploy a missing diagnostic setting', 'Flag a VM missing an extension', 'Turn the rule off temporarily']
add(209, 'match', 2, '1.3.1', 2,
    'Match the policy effect to each requirement: block creation of a resource that does not meet the rule; only flag resources that do not meet the rule, without blocking; add or update a tag, including on existing resources with a remediation task; deploy a diagnostic setting to a resource that has none; flag a VM that lacks a certain extension, without deploying it; temporarily turn off the rule without deleting the assignment. Which option matches every requirement correctly?',
    [combo(rows, ['Deny', 'Audit', 'Modify', 'DeployIfNotExists', 'AuditIfNotExists', 'Disabled']),
     combo(rows, ['Deny', 'Audit', 'Append', 'DeployIfNotExists', 'AuditIfNotExists', 'Disabled']),
     combo(rows, ['Deny', 'AuditIfNotExists', 'Modify', 'DeployIfNotExists', 'Audit', 'Disabled']),
     combo(rows, ['Deny', 'Audit', 'Modify', 'Modify', 'AuditIfNotExists', 'Disabled'])], [0],
    "Deny blocks, Audit flags, Modify adds or updates tags and can remediate existing resources, DeployIfNotExists deploys a missing related resource, AuditIfNotExists flags a missing related resource, and Disabled switches the rule off (#0). Option (#1) uses Append for the tag, but Append works only on create or update and cannot remediate existing resources. Option (#2) swaps Audit and AuditIfNotExists; the IfNotExists effects check a related resource such as an extension, while Audit checks the resource itself. Option (#3) uses Modify to add a diagnostic setting, but a diagnostic setting is a separate related resource, which only DeployIfNotExists can create.",
    'Tags on existing resources → Modify + remediation; missing related resource → *IfNotExists.', 'match converted to 4 full pairings; values were in the Hebrew data only')
rows = ['Filter rows', 'Group and calculate', 'Choose columns', 'Add a calculated column', 'Show as a chart', 'Combine two tables']
add(210, 'match', 19, '5.1.3', 1,
    'Match the query language (KQL) operator to each action: filter rows by a condition; group and calculate, for example a count per computer; choose which columns are shown; add a calculated column; show the result as a chart; combine rows from two tables by a shared column. Which option matches every action correctly?',
    [combo(rows, ['where', 'summarize', 'project', 'extend', 'render', 'join']), combo(rows, ['where', 'summarize', 'extend', 'project', 'render', 'join']),
     combo(rows, ['where', 'project', 'summarize', 'extend', 'render', 'join']), combo(rows, ['take', 'summarize', 'project', 'extend', 'render', 'union'])], [0],
    "where filters, summarize groups and aggregates, project chooses columns, extend adds a calculated column, render draws a chart and join combines rows from two tables on a shared column (#0). Option (#1) swaps project and extend; extend keeps every column and adds one, project keeps only the columns you name. Option (#2) swaps summarize and project; project does not group or count. Option (#3) uses take to filter and union to combine, but take returns any N rows with no condition, and union stacks tables rather than matching rows on a column.",
    'where → filter; summarize → aggregate; project → pick columns; extend → add a column.', 'match converted to 4 full pairings; values were in the Hebrew data only')
r = src(211)
add(211, 'single', 8, '3.1.2', 1,
    'This is the storage account in a template: type Microsoft.Storage/storageAccounts; name from a parameter; location resourceGroup().location; sku.name Standard_LRS; kind StorageV2. The account must survive an availability zone failure. What do you change?',
    r['options'], [1],
    "Redundancy is part of the SKU name, so changing sku.name from Standard_LRS to Standard_ZRS (#1) makes the account zone-redundant. Changing kind to BlobStorage (#0) picks a legacy account type and does not change redundancy. Changing the location (#2) only puts the account in another region, still with LRS. A dependsOn on the network (#3) affects deployment order, not durability.",
    'In a template, storage redundancy lives in sku.name (Standard_LRS, Standard_ZRS…).', 'table as prose')
r = src(212)
add(212, 'single', 8, '3.1.1', 1,
    'In the template from the previous question, the location is resourceGroup().location. The resource group is in North Europe, and the deployment was run from a computer in Israel. Where is the account created?',
    r['options'], [1],
    "resourceGroup().location returns the region of the resource group the deployment targets, so the account is created in North Europe (#1). The computer that runs the deployment (#0) has no effect on resource locations. A subscription has no default region (#2). Nothing in Resource Manager picks the nearest region (#3); the location comes from the template.",
    'resourceGroup().location = the resource group\'s region.', 'stem refers to the previous workbook question; kept, because the needed facts are restated in it',
    review='Stem says "the template from the previous question"; the facts it needs are restated, so it stands alone, but in the app the previous question will differ.')
r = src(213)
add(213, 'single', 8, '3.1.1', 2,
    'This is the network interface in a template: type Microsoft.Network/networkInterfaces; name is the prefix nic- followed by the copy number copyIndex(); copy loop with count: 3. Which interfaces are created?',
    r['options'], [1],
    "copyIndex() starts at 0, so three copies are named nic-0, nic-1 and nic-2 (#1). nic-1 to nic-3 (#0) would need an offset, written as copyIndex(1). Only nic-3 (#2) ignores that the loop creates three resources. nic-0 to nic-3 (#3) is four interfaces, one more than count.",
    'copyIndex() is zero-based; copyIndex(1) starts at 1.', 'table as prose')
r = src(214)
add(214, 'single', 8, '3.1.1', 2,
    'The template has: parameter deployBastion of type bool with default false; the Bastion resource has a condition equal to the value of deployBastion; the other resources (a network and a VM) have no condition. You run the deployment without giving a value for the parameter. What happens?',
    r['options'], [2],
    "The parameter takes its default, false, so the Bastion resource is skipped and the network and VM are deployed (#2). A false condition (#0) is not a failure; the resource is simply not deployed. No prompt appears (#1) because the parameter has a default value. Bastion is not deployed (#3) because its condition evaluates to false.",
    'A false condition skips the resource; it does not fail the deployment.', 'table as prose')
r = src(215)
add(215, 'single', 8, '3.1.2', 1,
    'These are the parameters in a VM template: adminUsername, type string, default azureuser; adminPassword, type string, no default. What do you change so that the password does not appear in the deployment history?',
    r['options'], [2],
    "A secureString parameter (#2) is not logged or shown in the deployment history; in Bicep the same is done with the @secure() decorator, and a Key Vault reference is better still. A variable (#0) is part of the template and would expose the password in plain text. Allowed values (#1) restrict input but do not hide it. Outputs (#3) are saved in the deployment history, so putting the password there exposes it.",
    'Secrets in templates → secureString / @secure(), ideally a Key Vault reference.', 'table as prose')
rows = ['env = prod', 'env = dev', 'env = test']
add(216, 'match', 8, '3.1.1', 2,
    'The template has: parameter env with allowed values dev and prod; variable diskSku is Premium_LRS if env is prod, otherwise Standard_LRS; the disk takes its SKU from diskSku. For each value of env, what happens? Which option is correct for every value?',
    [combo(rows, ['Premium disk', 'Standard disk', 'Fails validation before any resource is created']),
     combo(rows, ['Premium disk', 'Standard disk', 'Standard disk']),
     combo(rows, ['Premium disk', 'Standard disk', 'Deploys other resources, then fails on the disk']),
     combo(rows, ['Standard disk', 'Premium disk', 'Fails validation before any resource is created'])], [0],
    "The variable gives prod a Premium disk and dev a Standard disk, and test is not in allowedValues, so the deployment is rejected at validation before anything is created (#0). Option (#1) treats test as the otherwise branch, but the parameter check runs before the variable is ever evaluated. Option (#2) starts deploying, but an invalid parameter value stops the deployment during validation. Option (#3) reverses the condition, which gives Premium to prod.",
    'allowedValues are checked at validation, before any resource is deployed.', 'match converted to 4 full pairings; table as prose')
r = src(217)
add(217, 'single', 9, '3.2.1', 1, r['q'], r['options'], [1],
    "az vm deallocate (#1) stops the VM and releases its compute, which stops compute billing. az vm stop (#0) only powers the VM off, so it stays allocated and billed. Adding --skip-shutdown (#2) only skips the graceful shutdown and still leaves the VM allocated. az vm delete (#3) removes the VM, which is more than stopping it.",
    'CLI: stop keeps billing, deallocate stops it. PowerShell Stop-AzVM deallocates by default.', '',
    review='out-of-outline: VM power states are not named in the outline; filed under 3.2.1.')
r = src(218)
add(218, 'single', 13, '4.1.1', 2, r['q'], r['options'], [2],
    "Add-AzVirtualNetworkSubnetConfig only changes the network object in your PowerShell session, and Set-AzVirtualNetwork (#2) writes that object back to Azure. New-AzVirtualNetwork (#0) creates a network and would fail or replace instead of updating the one you read. Update-AzVirtualNetwork (#1) is not the cmdlet that commits a changed network object. Add-AzVirtualNetwork (#3) is not the cmdlet that commits it either; the pattern is Get, change in memory, then Set.",
    'PowerShell networking pattern: Get-Az… → change the object → Set-Az….', '')
r = src(219)
add(219, 'single', 9, '3.2.4', 2, r['q'], r['options'], [3],
    "For a VM object you changed in memory, Update-AzVM (#3) sends the new configuration, such as the size, to Azure. Set-AzVM (#0) exists but is used for operations such as generalizing or redeploying a VM, not for saving a changed object. New-AzVM (#1) creates a VM and fails because this one already exists. Restart-AzVM (#2) restarts the VM without applying the changed object.",
    'VM object changes → Update-AzVM (network objects → Set-Az…).', '')
r = src(220)
add(220, 'single', 8, '3.1.4', 1, r['q'], r['options'], [1],
    "az deployment group create (#1) deploys a Bicep file or ARM template to an existing resource group, and the CLI compiles the Bicep for you. az deployment sub create (#0) deploys at subscription scope, used for example to create resource groups. az bicep build (#2) only converts Bicep to an ARM JSON template. az deployment group what-if (#3) previews the changes without deploying.",
    'Scope decides the command: group / sub / mg / tenant.', '')
json.dump(R, open(W / 'conv' / 'b11.json', 'w'), indent=1, ensure_ascii=False)
print(len(R))
