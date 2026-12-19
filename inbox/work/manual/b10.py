import json, pathlib
W = pathlib.Path(__file__).resolve().parents[1]
raw = json.load(open(W / 'wb_raw.json'))
def case(wid, q):
    r = raw[wid - 1]
    return 'Case study — ' + r['case_text'] + ' Question: ' + q
def src(wid): return raw[wid - 1]
R = []
def add(wid, typ, s, obj, lvl, q, o, correct, w, x='', changes=''):
    R.append(dict(wid=wid, type=typ, s=s, obj=obj, lvl=lvl, q=q, o=o, correct=correct, w=w, x=x, src_ok=True, review='', changes=changes))

r = src(181); add(181, 'single', 0, '1.1.4', 2, case(181, r['q']), r['options'], [0],
 "The external collaboration settings in Microsoft Entra ID hold the collaboration restrictions, where an allow list limits B2B invitations to the partner's domain only (#0). Creating internal member accounts for contractors (#1) ignores the requirement that they join as guests and adds accounts you must manage yourself. Conditional Access (#2) controls how users sign in, not which domains can be invited. An administrative unit (#3) only scopes which objects an admin manages and does not restrict invitation domains.",
 'Limit which domains can be invited → collaboration restrictions in External collaboration settings.', 'case prefix')
r = src(182); add(182, 'single', 12, '3.4.2', 2, case(182, r['q']), r['options'], [0],
 "Standard (#0) is the cheapest tier that has both deployment slots and autoscale, and it scales out to 10 instances, which covers the 8 needed. Basic (#1) can add instances manually but has no autoscale and no slots. Free (#2) has neither slots nor scale-out. Isolated (#3) would work but costs far more than Standard, which breaks the minimal-cost requirement.",
 'Slots + autoscale start at the Standard App Service tier.', 'case prefix')
r = src(183); add(183, 'single', 12, '3.4.7', 2, case(183, r['q']), r['options'], [0],
 "VNet integration (#0) carries the app's outbound traffic into the virtual network, so it can reach the database VM on its private IP. A private endpoint for the app (#1) gives the app a private inbound address and does nothing for the app's outbound calls. A public IP on the database (#2) breaks the requirement of a private address. Access restrictions (#3) filter inbound traffic to the app and do not connect it to the network.",
 'App Service: VNet integration = outbound; private endpoint = inbound.', 'case prefix')
r = src(184); add(184, 'single', 4, '2.2.2', 1, case(184, r['q']), r['options'], [0],
 "ZRS (#0) keeps three copies across availability zones in one region, so the images survive a zone outage at the lowest cost that meets the requirement. LRS (#1) keeps all copies in one datacenter, which a zone outage can take down. GRS (#2) protects against a regional outage, but its primary region copies are LRS, so a zone outage still makes the primary unavailable until failover. GZRS (#3) also survives a zone outage but costs more and adds a secondary region the requirement does not ask for.",
 'Zone outage at minimal cost → ZRS.', 'case prefix')
r = src(185); add(185, 'single', 6, '2.3.6', 2, case(185, r['q']), r['options'], [0],
 "A lifecycle rule can use days since last access only after last access time tracking is enabled on the account (#0), and the requirement is about images not read for 180 days. A rule on creation date (#1) would move images that are still read often. Azure Policy with Modify (#2) changes resource properties, not the access tier of individual blobs. Object replication (#3) copies blobs to another account and does not move or tier them by last read.",
 '"Not read for N days" → enable last access tracking + lifecycle rule.', 'case prefix')
r = src(186); add(186, 'single', 15, '4.2.3', 2, case(186, r['q']), r['options'], [0],
 "Azure Bastion (#0) gives RDP or SSH to the VM over TLS from the portal, reaching the VM on its private IP; the Basic and higher SKUs need a subnet named AzureBastionSubnet of at least /26. A public IP on the VM (#1) breaks the requirement even with a restrictive NSG. An inbound NAT rule on a public load balancer (#2) publishes the VM's management port to the internet. A service endpoint (#3) connects a subnet to Azure PaaS services and gives no admin access to a VM.",
 'Admin access with no public IP on the VM → Azure Bastion.', 'case prefix')
r = src(187); add(187, 'single', 20, '5.1.4', 2, case(187, r['q']), r['options'], [0],
 "App Service emits an HTTP server errors (Http5xx) platform metric, so a metric alert with a threshold above 50 over a five-minute window, plus an action group that notifies the on-call engineer, meets the requirement (#0). The activity log (#1) records control-plane operations such as restarts and configuration changes, not HTTP errors. A diagnostic setting alone (#2) only sends data to a workspace and never notifies anyone. A budget (#3) alerts on spending, not on application errors.",
 'Threshold on a platform metric in a time window → metric alert + action group.', 'case prefix')
r = src(188); add(188, 'single', 7, '2.3.1', 2, case(188, r['q']), r['options'], [0],
 "Azure File Sync with a Windows Server at each branch (#0) caches the frequently used files locally and tiers the rest to the Azure file share, which keeps branch access fast. Connecting every employee straight to the cloud share (#1) sends all traffic over the WAN, and SAS tokens do not apply to SMB access. A premium share (#2) lowers latency inside Azure, not across the branch network link. A nightly AzCopy download (#3) creates stale copies and no two-way sync.",
 'Local cache of a cloud file share at branches → Azure File Sync with cloud tiering.', 'case prefix; out-of-outline: Azure File Sync')
R[-1]['review'] = 'out-of-outline: Azure File Sync is not named in the April 17, 2026 outline; filed under 2.3.1.'
r = src(189); add(189, 'single', 7, '2.1.5', 2, case(189, r['q']), r['options'], [0],
 "Identity-based access with existing AD identities takes three steps: enable on-premises AD DS authentication on the storage account, grant a share-level RBAC role, and keep the directory and file (NTFS) permissions, which move with the files (#0). Handing out the account key (#1) gives every holder full superuser access and ignores identities. A SAS per department (#2) is not supported for SMB access and does not use the employees' identities. Inviting employees as guests (#3) is wrong because they are already synced members, and guests cannot use AD DS Kerberos access to the share.",
 'Azure Files identity access = identity source + share-level role + NTFS permissions.', 'case prefix')
r = src(190); add(190, 'single', 22, '5.2.3', 3, case(190, r['q']), r['options'], [0],
 "A VM is backed up to a Recovery Services vault in its own region, West Europe; with GRS and Cross Region Restore enabled you can restore in the paired region, North Europe, at any time, and a daily policy with 30-day retention meets the schedule (#0). A vault in North Europe (#1) cannot protect a VM in West Europe, and LRS gives no copy in another region. A Backup vault (#2) does not protect Azure VMs, which need a Recovery Services vault. Disk snapshots copied by hand (#3) are not an Azure Backup policy and add the work of managing copies.",
 'VM backup vault = same region as the VM; restore in the paired region → GRS + Cross Region Restore.', 'case prefix')
r = src(191); add(191, 'single', 23, '5.2.5', 2, case(191, r['q']), r['options'], [0],
 "Site Recovery replicates the VM continuously, so data loss is measured in minutes, and for Azure-to-Azure replication the Recovery Services vault is created in the target region, North Europe (#0). Daily backup with Cross Region Restore (#1) can lose up to a day of data. Site Recovery with the vault in West Europe (#2) is wrong because the vault must not be in the source region; if West Europe fails, the vault fails with it. An availability set (#3) works inside one datacenter and cannot span two regions.",
 'ASR for Azure VMs: the vault lives in the target (DR) region.', 'case prefix')
r = src(192); add(192, 'single', 23, '5.2.6', 1, case(192, r['q']), r['options'], [0],
 "A test failover (#0) creates the VM from a recovery point in an isolated network while replication keeps running, and the cleanup removes it, so production is not affected. A planned failover (#1) moves production to the other region, which is the opposite of not affecting it. An unplanned failover (#2) also brings up the VM as the active copy and stops replication from the source, even before you commit. Restoring from backup in place of the VM (#3) overwrites the production VM.",
 'DR drill without impact → test failover to an isolated network, then clean up.', 'case prefix')

# 193 match
r = src(193)
q = ("These are the assignments and locks in subscription Sub1. VM VM1 is in resource group RG1. "
     "Configuration: Subscription Sub1 — User1 has the Reader role; resource group RG1 — User1 has the Contributor role; "
     "VM VM1 — User1 has the Virtual Machine Contributor role; resource group RG1 — a CanNotDelete lock. "
     "For each action by User1, does it succeed? Which option gives the correct result for every action?")
rows = ['Restart VM1', 'Create a storage account in RG1', 'Delete VM1', 'Create a resource group in Sub1', 'Grant Reader on RG1', 'Remove the RG1 lock']
def combo(vals, names=rows, V=('Succeeds', 'Fails')): return '; '.join('%s: %s' % (n, V[v]) for n, v in zip(names, vals))
o = [combo([0,0,1,1,1,1]), combo([0,0,0,1,1,1]), combo([0,0,1,0,1,1]), combo([0,0,1,1,0,0])]
add(193, 'match', 1, '1.2.3', 3, q, o, [0],
 "Role assignments add up, so in RG1 User1 is a Contributor: the restart and the new storage account succeed, the CanNotDelete lock blocks deleting VM1 for everyone, Reader at the subscription cannot create a resource group, and Contributor cannot grant roles or remove locks because both need Microsoft.Authorization write or delete permissions (#0). Option (#1) lets the delete succeed, but a CanNotDelete lock on the resource group is inherited by every resource in it, whatever the user's role. Option (#2) lets User1 create a resource group, but creating one is a subscription-level write and User1 is only a Reader there. Option (#3) lets a Contributor grant roles and remove locks, which only Owner, User Access Administrator or another role with Microsoft.Authorization permissions can do.",
 'Contributor can do everything except Microsoft.Authorization: no role assignments, no locks.', 'match converted to 4 full pairings; table as prose')
# 194 match
q = ("User2 is a member of GroupA and GroupB. Storage account storage1 is in resource group RG1. These are the assignments: "
     "GroupA — Reader on subscription Sub1; GroupB — Storage Blob Data Reader on storage1; User2 directly — Contributor on resource group RG2. "
     "For each action by User2, does it succeed? Which option gives the correct result for every action?")
rows2 = ['Read blobs in storage1 with their own identity', 'Create a container in storage1', 'Create a VM in RG2', 'Show the storage1 access keys', 'View all resources in Sub1']
o = [combo([0,1,0,1,0], rows2), combo([0,0,0,1,0], rows2), combo([0,1,0,0,0], rows2), combo([1,1,0,1,0], rows2)]
add(194, 'match', 1, '1.2.3', 3, q, o, [0],
 "The user's own roles and their groups' roles add up: Storage Blob Data Reader lets User2 read blob data with Entra ID, Contributor on RG2 lets them create a VM there, and Reader on Sub1 lets them view every resource, while creating a container and listing keys both fail (#0). Option (#1) lets User2 create a container, but Storage Blob Data Reader is read-only and Reader is a read-only management role. Option (#2) lets User2 show the keys, but listing keys is the listKeys action on the management plane, which Reader does not include. Option (#3) blocks reading blobs, but a data role such as Storage Blob Data Reader grants exactly that, with no key needed.",
 'Reader (management plane) ≠ data access; Storage Blob Data roles grant data access with Entra ID.', 'match converted to 4 full pairings; table as prose')
r = src(195)
q195 = ("You created a custom role with these allowed actions and assigned it to User3 on resource group RG1: "
        "Microsoft.Compute/virtualMachines/read; Microsoft.Compute/virtualMachines/start/action; Microsoft.Compute/virtualMachines/restart/action. "
        "User3 must also stop VMs so that compute billing stops. Which action do you add?")
add(195, 'single', 1, '1.2.2', 2, q195, r['options'], [1],
 "Deallocate (#1) stops the VM and releases its compute resources, which is what stops compute billing. powerOff (#0) only shuts down the operating system; the VM stays allocated and compute is still billed. extensions/write (#2) lets the user install and change VM extensions, which is unrelated and more than needed. Microsoft.Compute/*/read (#3) only grants read access and cannot stop anything.",
 'Stopped (allocated) is still billed; Stopped (deallocated) is not.', 'table as prose')
R[-1]['review'] = 'out-of-outline: custom roles are not named in the outline; filed under 1.2.2.'
r = src(196); add(196, 'single', 1, '1.2.2', 2, r['q'], r['options'], [2],
 "AssignableScopes sets where the role can be assigned: at that scope and at every scope below it, so with Sub1 the role can be assigned to Sub1 and to its resource groups and resources (#2). It is not limited to the subscription itself (#0), because scopes below an assignable scope are included. A custom role is stored in the tenant but is assignable only where AssignableScopes allows (#1). A management group above Sub1 (#3) is outside the assignable scope, so the role cannot be assigned there.",
 'AssignableScopes = that scope and everything under it.', '')
R[-1]['review'] = 'out-of-outline: custom roles are not named in the outline; filed under 1.2.2.'
# 197 match
q = ("Management group MG1 contains Sub1. Sub1 has two resource groups: RG-Prod, which has an Env tag, and RG-Lab. These are the settings: "
     "Allowed locations (West Europe and North Europe), assigned to MG1, effect Deny; Require an Env tag on resource groups, assigned to Sub1, effect Deny; "
     "an exemption from the locations policy on RG-Lab. For each action, does it succeed? Which option gives the correct result for every action?")
rows3 = ['Storage account in East US, in RG-Prod', 'VM in West Europe, in RG-Prod', 'Resource group with no tags, in North Europe', 'Storage account in East US, in RG-Lab']
o = [combo([1,0,1,0], rows3), combo([1,0,0,0], rows3), combo([1,0,1,1], rows3), combo([0,0,1,0], rows3)]
add(197, 'match', 2, '1.3.1', 3, q, o, [0],
 "A policy assigned to a management group applies to every subscription and resource group under it, so East US is denied in RG-Prod, West Europe is allowed, the untagged resource group is denied by the tag policy, and RG-Lab's exemption lets the East US storage account through (#0). Option (#1) lets the untagged resource group through, but the tag policy targets resource groups and denies one without Env, whatever its location. Option (#2) ignores the exemption, which removes RG-Lab from the locations assignment. Option (#3) lets East US through in RG-Prod, but the MG1 assignment is inherited by Sub1 and RG-Prod.",
 'Policy assignments inherit down; an exemption removes one scope from one assignment.', 'match converted to 4 full pairings; table as prose')
# 198 match
q = "Storage account storage1 has a ReadOnly lock. For each action, does it succeed? Which option gives the correct result for every action?"
rows4 = ['Read a blob with a SAS created before the lock', 'Show the access keys in the portal', 'Change the account redundancy', 'Upload a blob as a user with Storage Blob Data Contributor']
o = [combo([0,1,1,0], rows4), combo([0,0,1,0], rows4), combo([0,1,1,1], rows4), combo([1,1,1,1], rows4)]
add(198, 'match', 2, '1.3.2', 3, q, o, [0],
 "A lock applies only to management-plane operations, so data operations with a SAS or a data role still work, while listing keys (a POST that counts as a write) and changing redundancy are blocked (#0). Option (#1) lets the portal show the keys, but listKeys is a write-type action that a ReadOnly lock blocks. Option (#2) blocks the upload, but a data-plane write with Storage Blob Data Contributor is not governed by the lock. Option (#3) blocks every action, but reading through a SAS is a data operation that the lock does not touch.",
 'Locks protect the management plane only; data reads and writes still work.', 'match converted to 4 full pairings')
# 199 match
q = ("Management group MG1 contains Sub1 and Sub2. These are the assignments: UserA — Owner on MG1; UserB — Reader on MG1; UserB — Contributor on Sub1. "
     "For each action, does it succeed? Which option gives the correct result for every action?")
rows5 = ['UserB creates a VM in Sub2', 'UserB creates a VM in Sub1', 'UserA grants UserB Contributor in Sub2', 'UserB moves Sub1 to another management group']
o = [combo([1,0,0,1], rows5), combo([0,0,0,1], rows5), combo([1,0,1,1], rows5), combo([1,0,0,0], rows5)]
add(199, 'match', 3, '1.3.7', 3, q, o, [0],
 "In Sub2 UserB has only the inherited Reader role, in Sub1 UserB is a Contributor, UserA's Owner role on MG1 is inherited by both subscriptions, and moving a subscription needs role-assignment write permission on it (for example Owner) plus write permission on the management groups, which Contributor lacks (#0). Option (#1) lets UserB create a VM in Sub2, but the Contributor assignment is on Sub1 only. Option (#2) blocks UserA, but an Owner assignment on a management group flows down to every subscription in it. Option (#3) lets UserB move Sub1, but Contributor cannot write role assignments, which the move requires.",
 'Roles inherit from management groups; moving a subscription needs Owner-level rights.', 'match converted to 4 full pairings; table as prose')
# 200 order
q = "A web app runs on a Basic plan. You want to deploy a new version with no downtime, with a fast way back. Which sequence of steps is correct?"
S = ['Scale the plan up to Standard', 'Create a deployment slot named staging', 'Deploy the new version to the slot and test it', 'Swap with production', 'If there is a problem, swap again']
o = [' → '.join(S), ' → '.join([S[1], S[0], S[2], S[3], S[4]]), ' → '.join([S[0], S[1], S[3], S[2], S[4]]), ' → '.join([S[0], 'Deploy the new version to production', S[1], S[3], S[4]])]
add(200, 'order', 12, '3.4.8', 2, q, o, [0],
 "Basic has no deployment slots, so you scale up to Standard first, then create the staging slot, deploy and test there, swap, and swap back if needed, because the previous version stays in the staging slot after the swap (#0). Sequence (#1) creates the slot before scaling up, which the Basic tier does not allow. Sequence (#2) swaps before the new version is deployed and tested, so the swap would move nothing new into production. Sequence (#3) deploys straight to production, which causes the downtime the slot was meant to avoid.",
 'Slots need Standard or higher; after a swap the old version waits in the other slot.', 'order converted to 4 full sequences; "Put the steps in order." → "Which sequence of steps is correct?"; last step shortened')
json.dump(R, open(W / 'conv' / 'b10.json', 'w'), indent=1, ensure_ascii=False)
print(len(R))
