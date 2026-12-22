---
title: Azure RBAC & role assignments
emoji: 🛡️
summary: Who can do what, where. Built-in roles, scopes and inheritance, control plane versus data plane, and how to read effective access.
sections: RBAC
---

## What a role assignment is

Access to Azure resources is granted by a **role assignment**, which joins three things:

Security principal → Role definition → Scope

The **security principal** is a user, a group, a service principal (an app identity) or a managed identity. The **role definition** is a list of allowed operations. The **scope** is where the assignment applies: a management group, a subscription, a resource group or a single resource.

| Principal | Typical use |
|---|---|
| User | A person who signs in |
| Group | Many people at once; the cleanest way to manage access |
| Service principal | An application or automation tool registered in Entra ID |
| Managed identity | An Azure resource (VM, app, function) that needs access with no stored secret |

Assigning roles to groups instead of individual users keeps the number of assignments small and makes joiners and leavers a membership change.

> **Must know:** an assignment = principal + role + scope. Change any of the three and it is a different assignment.

> **Exam trap:** Microsoft Entra roles (Global Administrator, User Administrator) are a separate system. They are assigned in Entra ID and give no access to Azure resources.

## The built-in roles you must know

Four general roles cover most questions, and service-specific roles cover the "least privilege" ones.

| Role | Can do | Cannot do |
|---|---|---|
| Owner | Everything, including granting access | — |
| Contributor | Create and manage all resources | Grant access, manage locks or policy assignments |
| Reader | View resources and settings | Change anything; list storage keys; read data |
| User Access Administrator | Manage role assignments | Manage resources |
| Role Based Access Control Administrator | Manage role assignments, optionally limited by conditions | Manage resources |

| Need | Built-in role |
|---|---|
| Manage VMs but not their network | Virtual Machine Contributor |
| Manage VNets, NSGs, load balancers | Network Contributor |
| Manage a storage account's settings | Storage Account Contributor |
| Read / write / own blob data with Entra ID | Storage Blob Data Reader / Contributor / Owner |
| List and regenerate storage keys only | Storage Account Key Operator Service Role |
| Read Key Vault secrets (RBAC model) | Key Vault Secrets User |
| See costs only / manage budgets | Cost Management Reader / Cost Management Contributor |
| Edit tags only | Tag Contributor |
| Pull / push container images | AcrPull / AcrPush |

> **Must know:** Contributor can do almost everything except write to Microsoft.Authorization, which means no role assignments, no locks and no policy assignments.

> **Exam trap:** Owner is never the least-privilege answer when the requirement is only to manage access. That is User Access Administrator, or Role Based Access Control Administrator with conditions.

## Control plane and data plane

A role definition has four lists. **Actions** and **NotActions** cover the control plane: operations on resources through Azure Resource Manager, such as creating a VM or changing a storage account's firewall. **DataActions** and **NotDataActions** cover the data plane: reading a blob, reading a secret, sending a queue message.

| | Control plane | Data plane |
|---|---|---|
| Example operation | Change a storage account's redundancy | Read a blob |
| Role lists | Actions / NotActions | DataActions / NotDataActions |
| Typical roles | Owner, Contributor, Reader | Storage Blob Data Reader, Key Vault Secrets User |
| Blocked by resource locks | Yes | No |

Owner and Contributor have no DataActions. They can still reach blob data in the portal through the account keys (Contributor can list them), but once shared key access is disabled they need a data role.

> **Must know:** reading blobs or secrets with an Entra identity needs a data-plane role, even for an Owner.

> **Exam trap:** Reader cannot list storage account keys. "Reader and Data Access" can, which is why it is the wrong answer when keys must stay hidden.

## Scopes and inheritance

Assignments flow down the hierarchy:

Management group → Subscription → Resource group → Resource

An assignment at a management group applies to every subscription, resource group and resource beneath it, now and in the future. That is the "fewest assignments" answer. An assignment on a single resource is the "least privilege" answer.

If a subscription moves to another management group, it loses whatever it inherited from the old one and gains what the new one gives. The assignments themselves stay at the scope where they were made.

? View access to five subscriptions under one management group, fewest assignments → one assignment at the management group
? Manage one VM out of ten → Virtual Machine Contributor on that VM
? Manage everything in one project → Contributor on the project's resource group

> **Must know:** you can assign Azure roles at management group, subscription, resource group and resource scope, but not at an Entra administrative unit or a tag.

> **Exam trap:** a role assignment does not follow a resource or subscription that moves. Recheck access after moving.

## Reading effective access

Azure RBAC is **additive**. A user's access is the union of every assignment to them and to every group they belong to, at the scope and above. There is no "most restrictive wins".

Three things subtract:

| Mechanism | Effect |
|---|---|
| NotActions in a role | Removes operations from that role only; another role can still grant them |
| Deny assignment | Blocks operations even for Owners; created by Azure (deployment stacks, managed apps), not by you |
| Resource lock | Blocks delete or write on the control plane, even for Owners |

To see what someone can actually do, open **Access control (IAM)** and choose **Check access** at the scope. It lists their assignments, including inherited ones and those through groups.

A Global Administrator who needs to take over orphaned subscriptions can turn on **Access management for Azure resources** in Entra ID properties, which grants User Access Administrator at the root scope; they then assign themselves a role.

> **Must know:** NotActions is subtraction from one role, not a deny across roles.

> **Exam trap:** a user with Reader on a subscription and Contributor on a resource group is a Contributor in that resource group. The higher scope does not cap the lower one.

## Custom roles and managed identities

When no built-in role fits, a **custom role** lists exactly the Actions and DataActions needed, and its **AssignableScopes** say where it can be assigned: at those scopes and everything below. To make it assignable in another subscription, add that subscription to AssignableScopes.

A **managed identity** lets an Azure resource authenticate with no stored secret. You then give the identity a role.

| | System-assigned | User-assigned |
|---|---|---|
| Created with | The resource itself | As its own resource |
| Lifecycle | Deleted with the resource | Independent; survives resource deletion |
| Shared by many resources | No | Yes |
| Typical use | One VM reading one Key Vault | Twenty VMs sharing one identity |

> **Must know:** stopping a VM's compute billing in a custom role needs Microsoft.Compute/virtualMachines/deallocate/action, not powerOff.

> **Exam trap:** a system-assigned identity disappears with its VM. If the identity must outlive the resource or be shared, choose user-assigned.

## Check yourself

1. A user must grant other users access to resources in a resource group but must not manage the resources. Which role?
   - [ ] Owner
   - [ ] Contributor
   - [x] User Access Administrator
   - [ ] Security Administrator
2. A developer has Owner on a storage account whose shared key access is disabled, and cannot list blobs in the portal. What is missing?
   - [x] A data-plane role such as Storage Blob Data Reader
   - [ ] The Reader role on the subscription
   - [ ] A CanNotDelete lock that protects the storage account
   - [ ] A stored access policy
3. You need an auditors group to view five subscriptions under one management group with the fewest assignments. How many assignments?
   - [x] One, at the management group
   - [ ] Five, one per subscription
   - [ ] One per resource group
   - [ ] Ten, Reader and Billing Reader on each
4. Which built-in role can manage every resource but cannot assign roles to others?
   - [ ] Owner
   - [ ] Reader
   - [x] Contributor
   - [ ] User Access Administrator
5. A user has Reader on the subscription and Contributor on resource group RG1. What can they do to resources in RG1?
   - [ ] Only read, because the higher scope wins
   - [ ] Nothing, because the roles conflict
   - [ ] Only read, because the more restrictive role wins
   - [x] Manage them, because role assignments add up
6. What blocks an action even when a role assignment allows it?
   - [x] A deny assignment
   - [ ] A Reader assignment at a higher scope
   - [ ] A tag on the resource
   - [ ] A Reader assignment at a lower scope
7. Which property of a custom role lists where the role can be assigned?
   - [ ] Actions
   - [x] AssignableScopes
   - [ ] NotActions
   - [ ] DataActions
8. A custom role has all actions except delete in NotActions. The same user also has Contributor on that scope. Can they delete?
   - [ ] No, NotActions is a deny
   - [ ] No, a custom role always takes priority over any built-in role at that scope
   - [x] Yes, NotActions only trims that role and is not a deny
   - [ ] Only after an Owner approves it
9. Which managed identity is deleted automatically when its virtual machine is deleted?
   - [ ] User-assigned
   - [ ] Service principal with a secret
   - [ ] Workload identity federation
   - [x] System-assigned
10. Ten virtual machines must share one identity that survives when any VM is deleted. Which kind?
   - [x] User-assigned managed identity
   - [ ] System-assigned managed identity
   - [ ] A guest user
   - [ ] A storage access key
11. Where in the portal do you see every role a user has on a resource, including inherited ones?
   - [ ] Activity log
   - [x] Access control (IAM), then Check access
   - [ ] Azure Advisor
   - [ ] Azure Policy, then the compliance state of the resource
12. What is the narrowest scope at which you can assign an Azure role?
   - [ ] Management group
   - [ ] Subscription
   - [x] A single resource
   - [ ] Resource group
