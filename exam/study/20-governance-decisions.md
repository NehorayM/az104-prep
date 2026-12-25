---
title: Identity and governance decisions
emoji: ⚖️
summary: Which role, scope, policy, lock or tag solves the task, and how the answers differ.
objs: 1.1.1, 1.1.5, 1.2.1, 1.2.2, 1.2.3, 1.3.1, 1.3.2, 1.3.3, 1.3.6, 1.3.7
minutes: 13
---

## Which tool does the task ask for?

? Who may do something? → Azure RBAC
? What may be created, and how? → Azure Policy
? Protect from deletion or change by accident? → A resource lock
? Report costs by department? → Tags and Cost analysis
? Warn about spending? → A budget
? Reset passwords or manage users? → A Microsoft Entra role

> **Must know:** Entra roles manage the directory. Azure roles manage resources. A Global Administrator has no access to subscriptions until they elevate their access.

> **AWS bridge:** Azure Policy is close to an SCP together with AWS Config rules. RBAC is close to IAM policies, but there is a scope and inheritance.

## Find the effective access

Collect every role from every scope above the resource, also through groups. Add them up. Then check whether a lock blocks the operation.

Management group → Subscription → Resource group → Resource

| Fact | Result |
|---|---|
| Two roles for the same person | The rights add up |
| NotActions in one role | It trims only that role |
| A deny assignment | It wins over every role |
| ReadOnly lock | It blocks changes, also for Owners |
| CanNotDelete lock | It blocks deletion only |
| A lock and a data operation | Blobs can still be deleted, because locks work on the management plane |

exercise: ex-id-01

exercise: ex-g-06

Docs: [Azure RBAC overview](https://learn.microsoft.com/en-us/azure/role-based-access-control/overview)

## The least privilege answer

Exam answers often include Owner and Contributor next to a narrow role. If the narrow role is enough, it is the answer.

| Task | Role |
|---|---|
| Give access to others, manage nothing else | User Access Administrator, or Role Based Access Control Administrator |
| Manage VMs without their network | Virtual Machine Contributor |
| Read blobs with an Entra account | Storage Blob Data Reader |
| Sign in to a VM as administrator with Entra ID | Virtual Machine Administrator Login |
| Run backups without deleting the vault | Backup Operator |
| See everything, change nothing | Reader |

The narrowest scope is part of the answer too. "Only the VMs in RG1" means an assignment on RG1 and not on the subscription.

## Policy effects

| Effect | New resources | Existing resources |
|---|---|---|
| Deny | Blocked | Marked as non-compliant |
| Audit | Created and reported | Reported |
| Modify | Changed at creation | Fixed by a remediation task |
| DeployIfNotExists | The missing part is deployed | Fixed by a remediation task |

- Modify and DeployIfNotExists need a managed identity with the right roles.
- An exclusion removes a scope from an assignment. An exemption keeps the scope visible, gives a reason and can expire.
- Two Deny policies must both be satisfied. They are not merged.

exercise: ex-g-08

Docs: [Policy effects](https://learn.microsoft.com/en-us/azure/governance/policy/concepts/effect-basics)

## Tags and costs

Tags are not inherited from the resource group. Use a policy to copy them. Not every resource type supports tags, and management groups have no tags. A tag on a resource shows in the costs only from the moment it was added.

exercise: ex-g-09

A budget never stops resources. To stop them, connect its alert to an action group that starts automation.

> **Exam trap:** "prevent" means Policy with Deny or a lock. "Notify" means a budget or an alert. "Report" means Audit, tags or Cost analysis.

## Password reset

Three things must be true: SSPR is on for the user or their group, the user registered enough methods, and the license fits. To write a new password back to AD DS you also need password writeback.

exercise: ex-g-05

> **Must know:** administrators always have their own stronger SSPR rules, with two methods.

Docs: [How SSPR works](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sspr-howitworks)

## Check yourself

1. Nobody may create resources outside West Europe. What do you use?
   - [ ] A ReadOnly lock on the subscription
   - [x] Azure Policy with Deny
   - [ ] A budget with a low limit
   - [ ] The Reader role for everyone
2. An Owner cannot delete a VM. What is the most likely reason?
   - [ ] A missing Entra license for the Owner
   - [ ] A tag with the value Protected
   - [ ] An Audit policy on the group
   - [x] A CanNotDelete lock
3. User1 has Reader on the subscription and Contributor on RG1. What can User1 do in RG1?
   - [ ] Nothing, because the roles conflict
   - [ ] Only view resources, because Reader is higher
   - [x] Create and change resources
   - [ ] Assign roles to other users
4. Which part of a policy assignment fixes resources that already exist?
   - [ ] A non-compliance message
   - [ ] An excluded scope
   - [ ] An exemption with a reason
   - [x] A remediation task
5. A role has an action in NotActions. Another role of the same user allows this action. What is the result?
   - [ ] Denied until the next sign-in
   - [ ] Denied, because NotActions always wins
   - [ ] Allowed only for reading
   - [x] Allowed
6. Who can add a lock to a resource group?
   - [ ] Every Contributor of the group
   - [ ] Only the Global Administrator
   - [x] Owner or User Access Administrator
   - [ ] Tag Contributor
7. A team wants the tag of the resource group on every resource in it. What do you assign?
   - [ ] An Audit policy
   - [x] A Modify policy
   - [ ] A role on the tag
   - [ ] A second resource group
8. A budget reaches 100 percent. What happens to the VMs?
   - [x] They keep running
   - [ ] They move to a cheaper size
   - [ ] They are stopped and deallocated
   - [ ] They are deleted after a day
9. You need one policy for all subscriptions of a department. Where do you assign it?
   - [ ] At each of the resource groups
   - [ ] In the Entra admin center
   - [x] At their management group
   - [ ] On the dynamic group of the department
10. A resource group must be free of a policy for one month, with a reason. What do you create?
   - [x] An exemption
   - [ ] A custom role
   - [ ] A new subscription
   - [ ] A lock
11. What does a Global Administrator need before they can manage subscriptions?
   - [x] Elevated access
   - [ ] A resource lock
   - [ ] A P2 license
   - [ ] A new tenant
12. Helpdesk must reset the passwords of one branch only. What do you use?
   - [ ] A management group for the branch
   - [x] An administrative unit
   - [ ] A resource group for the branch
   - [ ] A budget for the branch
