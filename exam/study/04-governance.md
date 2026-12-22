---
title: Governance: Policy, locks, tags, subscriptions & cost
emoji: 📜
summary: Keep an Azure estate in line. Azure Policy and its effects, locks, tags, resource groups, subscriptions, management groups and cost controls.
sections: Policy & locks, Subs & cost
---

## Azure Policy: definitions, initiatives and assignments

Azure Policy evaluates resources against rules. A **policy definition** is one rule (for example "allowed locations"). An **initiative** groups many definitions so you assign them together and see one compliance score. An **assignment** applies a definition or initiative to a scope, with parameter values, and can exclude child scopes.

| Term | Meaning |
|---|---|
| Definition | One rule with an effect |
| Initiative | A set of definitions, assigned and reported as one |
| Assignment | A definition or initiative applied at a scope |
| Exclusion | A child scope left out of an assignment |
| Exemption | A scope or resource excused from an assignment, with a reason and optional expiry |
| Enforcement mode Disabled | Evaluate and report, but never block (a safe preview) |

A new or changed assignment takes a few minutes to start applying (Microsoft documents about five minutes), and a full compliance scan runs every 24 hours. Existing resources that break a rule are reported **non-compliant**; nothing is deleted or moved.

Policy is not RBAC. RBAC decides **who** can act; Policy decides **what** may exist, whoever creates it. Policy applies to Owners too.

> **Must know:** assign at the highest scope that fits. One assignment at a management group covers every subscription under it, including future ones.

> **Exam trap:** a Deny policy does nothing to resources that already exist except mark them non-compliant.

## Policy effects and remediation

| Effect | What it does | Fixes existing resources? |
|---|---|---|
| Deny | Blocks a non-compliant create or update | No |
| Audit | Lets the request through and reports it | No |
| Append | Adds fields during create or update | No |
| Modify | Adds, replaces or removes tags and some properties | Yes, with a remediation task |
| DeployIfNotExists | Deploys a missing related resource (diagnostic setting, extension) | Yes, with a remediation task |
| AuditIfNotExists | Reports when a related resource is missing | No |
| Disabled | Turns the rule off without deleting the assignment | — |

A **remediation task** fixes existing resources for Modify and DeployIfNotExists. It runs as the assignment's **managed identity**, so that identity needs the roles the definition lists, at the assignment scope.

Choose Modify policy → Assign with a managed identity → Evaluation marks existing resources → Remediation task fixes them

? Block resources in other regions → Allowed locations with Deny
? Copy the resource group's tag to every resource, including existing → Modify + remediation task
? Add a diagnostic setting where missing → DeployIfNotExists + remediation task
? Report VMs missing an extension, change nothing → AuditIfNotExists

> **Must know:** Append works only on create or update. For tags on existing resources, the answer is Modify plus remediation.

> **Exam trap:** a remediation task that fails with an authorization error is fixed by giving the assignment's managed identity a role, not by giving yourself Owner.

## Resource locks

Locks protect resources from changes on the control plane, whatever the user's role. They are inherited by everything under the locked scope, and only roles with Microsoft.Authorization lock permissions (Owner, User Access Administrator) can add or remove them.

| Lock | Delete | Update | Read |
|---|---|---|---|
| CanNotDelete | Blocked | Allowed | Allowed |
| ReadOnly | Blocked | Blocked | Allowed |

Locks act only on management operations. Data operations, such as uploading a blob with a SAS or a data role, are not affected. ReadOnly has side effects: listing storage keys is a POST, so it is blocked, and the portal may fail to show blobs when it tries to use the keys.

> **Must know:** to stop deletion but allow changes, use CanNotDelete. It binds Owners too.

> **Exam trap:** a CanNotDelete lock on a subscription or resource group blocks deleting an empty resource group inside it, because locks are inherited.

## Tags

Tags are name–value pairs on resources, resource groups and subscriptions, used for cost reports and automation. A resource can have up to **50** tags. They are **not inherited**: a resource created in a tagged resource group gets no tags.

| Requirement | Answer |
|---|---|
| New resource groups must have an Owner tag, or fail | Policy "require a tag on resource groups" with Deny |
| Every resource, including existing ones, gets the group's tag | Policy "inherit a tag from the resource group" with Modify + remediation |
| Someone may edit tags but nothing else | Tag Contributor role |
| Add a tag without removing others in PowerShell | Update-AzTag with the Merge operation |
| Costs per department | Cost analysis grouped by tag |

> **Must know:** tags do not flow down; Azure Policy with Modify copies them.

> **Exam trap:** tagging the resource group does not tag its resources.

## Resource groups and subscriptions

A **resource group** holds resources with a shared lifecycle. Its region stores only its metadata; resources inside can be in any region. Its region cannot be changed. Deleting it deletes everything inside.

Resources can move between resource groups and subscriptions in the same tenant. During a move both resource groups are locked for writes and deletes; the resources keep running but their resource IDs change. The target subscription must have the needed resource providers registered.

A **subscription** is a billing, quota and access boundary that trusts one tenant. Quotas such as vCPUs are per subscription, per region and per VM family, and you raise them with a quota request. A subscription can hold up to 980 resource groups. Transferring a subscription to another tenant deletes all its role assignments, and key vaults and managed identities must be fixed afterwards.

| Need | Use |
|---|---|
| Separate invoice and quotas, same identities | New subscription in the same tenant |
| Separate lifecycle and access for one project | New resource group |
| Resource group metadata in another region | New resource group there, move the resources |
| More vCPUs for a VM family | Quota increase request |

> **Must know:** a resource group's location is metadata only and cannot be changed.

> **Exam trap:** moving resources to another resource group does not change their region.

## Management groups

Management groups organize subscriptions for policy and access. Every tenant has a **root management group**; you can build up to **six levels** below it, and a subscription sits in exactly one management group. Management groups cannot contain resource groups directly, and locks cannot be applied to them.

Hierarchy settings let you choose a **default management group** where new subscriptions land (instead of the root) and require authorization before users can create management groups. Moving a subscription between management groups needs Owner-level rights on the subscription and write permission on the management groups.

> **Must know:** assign tenant-wide policy at the root management group.

> **Exam trap:** by default any user can create management groups; turn on the authorization requirement in hierarchy settings to stop it.

## Cost management

| Tool | What it does |
|---|---|
| Cost analysis | Explore spending, grouped by service, resource group or tag |
| Budgets | Track spending against an amount, with alert thresholds on actual or forecast cost |
| Action groups on budgets | Email, SMS or automation (runbook, function) when a threshold is reached |
| Cost alerts | Budget, credit and anomaly alerts |
| Azure Advisor (Cost) | Recommendations such as resizing or shutting down idle VMs, reservations |

A budget **never stops resources** by itself. To act, link its threshold to an action group that runs automation. Use Cost Management Reader for read-only cost access and Cost Management Contributor to manage budgets.

> **Must know:** budget + action group = notify and automate; Advisor = recommendations.

> **Exam trap:** "stop all resources when the budget is reached" is not a budget feature.

## Check yourself

1. Existing resources must get the resource group's CostCenter tag. Which combination works?
   - [ ] A Deny policy that requires the tag
   - [x] A Modify policy that inherits the tag, plus a remediation task
   - [ ] An Audit policy that records resources without the tag and sends a weekly compliance report
   - [ ] An Audit policy with a weekly report
2. Nobody, including Owners, may delete a storage account, but its settings must stay editable. What do you apply?
   - [x] A CanNotDelete lock
   - [ ] A ReadOnly lock
   - [ ] A Deny policy
   - [ ] Contributor instead of Owner for everyone
3. A monthly budget is exceeded. What happens to running resources?
   - [ ] They stop until the next month
   - [x] Nothing, unless an action group linked to the budget runs automation
   - [ ] New deployments are blocked
   - [ ] The subscription is disabled until an administrator raises the budget amount and reactivates it
4. Which Azure Policy effect stops a non-compliant resource from being created?
   - [ ] Audit
   - [ ] AuditIfNotExists
   - [ ] Append
   - [x] Deny
5. You assign a DeployIfNotExists policy. What happens to resources that already existed and are non-compliant?
   - [x] Nothing until you run a remediation task
   - [ ] They are corrected automatically as soon as the assignment is saved
   - [ ] They are deleted
   - [ ] They are locked
6. What does a policy assignment need before a remediation task can change resources?
   - [ ] A resource lock
   - [x] A managed identity with the right role
   - [ ] A budget on the scope with an action group attached to it
   - [ ] A tag on the subscription
7. What is a policy initiative?
   - [ ] A policy that runs once
   - [ ] A remediation task that runs one policy on existing resources
   - [x] A group of policy definitions assigned as one
   - [ ] A policy effect
8. A storage account has a ReadOnly lock. A Contributor tries a task in the portal. Which one fails?
   - [ ] Reading the account's properties
   - [ ] Viewing its metrics
   - [ ] Opening its overview page
   - [x] Listing the access keys
9. Which built-in role can delete a resource lock?
   - [x] Owner
   - [ ] Contributor
   - [ ] Reader
   - [ ] Storage Account Contributor
10. A resource group has the tag Dept=Sales. Do new resources inside it get the tag?
   - [ ] Yes, tags always inherit
   - [x] No, unless a policy such as inherit a tag from the resource group adds it
   - [ ] Only for virtual machines
   - [ ] Only if the resource group has a CanNotDelete lock, which copies its tags to every new resource
11. How many levels of management groups can sit under the root management group?
   - [ ] Two
   - [ ] Four
   - [x] Six
   - [ ] Ten
12. A subscription budget reaches 100%. What happens by default?
   - [ ] All resources stop
   - [ ] The subscription is disabled
   - [ ] New deployments are blocked until the next billing period
   - [x] Alerts are sent; resources keep running
